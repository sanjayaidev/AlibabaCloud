// index.js
import express from "express";
import cors from "cors";
import { getAllModels, getModelById, getBaseUrl, getWorkspaceId } from "./models.js";
import { isCloudflareConfigured, getCloudflareBaseUrl, getCloudflareHeaders, getAllCloudflareModels, getCloudflareModelById } from "./cloudflare.js";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";
import multer from "multer";
import FormData from "form-data";
import cookieParser from 'cookie-parser';
import {
  initDatabase, registerUser, loginUser, getUserCredentials, saveUserCredentials,
  getUserById, authenticateToken, optionalAuth
} from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

initDatabase().catch(err => { console.error('Failed to initialize database:', err.message); process.exit(1); });

// ── Multer Setup ──────────────────────────────────────────────────────────────
const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
const ALLOWED_AUDIO_EXTENSIONS = ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'];
const ALLOWED_VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov', 'avi', 'mkv'];

function fileFilter(req, file, cb) {
  const ext = file.originalname.split('.').pop().toLowerCase();
  let allowedExtensions = [...ALLOWED_IMAGE_EXTENSIONS, ...ALLOWED_AUDIO_EXTENSIONS, ...ALLOWED_VIDEO_EXTENSIONS];
  if (req.path.includes('/upload/image') || req.path.includes('/chat/completions')) allowedExtensions = ALLOWED_IMAGE_EXTENSIONS;
  else if (req.path.includes('/upload/audio') || req.path.includes('/cloudflare/stt')) allowedExtensions = ALLOWED_AUDIO_EXTENSIONS;
  else if (req.path.includes('/upload/video')) allowedExtensions = ALLOWED_VIDEO_EXTENSIONS;
  
  cb(null, allowedExtensions.includes(ext));
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 }, fileFilter });

// ── Usage Tracker ─────────────────────────────────────────────────────────────
const usageTracker = new Map();
function getUsageRecord(modelId) {
  if (!usageTracker.has(modelId)) usageTracker.set(modelId, { modelId, totalRequests: 0, totalInputTokens: 0, totalOutputTokens: 0, totalTokens: 0, lastUsedAt: null, errors: 0 });
  return usageTracker.get(modelId);
}
function updateUsage(modelId, inputTokens = 0, outputTokens = 0) {
  const r = getUsageRecord(modelId);
  r.totalRequests += 1; r.totalInputTokens += inputTokens; r.totalOutputTokens += outputTokens; 
  r.totalTokens += inputTokens + outputTokens; r.lastUsedAt = new Date().toISOString();
}
function recordError(modelId) { getUsageRecord(modelId).errors += 1; }

// ── Dynamic Credential Fetcher ────────────────────────────────────────────────
async function getApiCredentials(req) {
  if (!req.user || !req.user.userId) throw new Error('User not authenticated');
  const creds = await getUserCredentials(req.user.userId, 'singapore');
  
  return {
    dashscope: (creds && creds.api_key && creds.workspace_id) ? {
      apiKey: creds.api_key,
      workspaceId: creds.workspace_id,
      baseUrl: `https://${creds.workspace_id}.ap-southeast-1.maas.aliyuncs.com`
    } : null,
    cloudflare: (creds && creds.cloudflare_account_id && creds.cloudflare_api_token) ? {
      accountId: creds.cloudflare_account_id,
      apiToken: creds.cloudflare_api_token
    } : null
  };
}

function aliHeaders(apiKey, extra = {}) {
  return { Authorization: `Bearer ${apiKey}`, ...extra };
}

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors({ origin: "*", methods: ["GET", "POST", "OPTIONS"], allowedHeaders: ["Content-Type", "Authorization"] }));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// ── Routes ────────────────────────────────────────────────────────────────────
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.get("/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

app.get("/models", (req, res) => {
  let models = getAllModels();
  if (req.query.category) models = models.filter((m) => m.category === req.query.category);
  res.json({ region: "Singapore", total: models.length, models });
});

app.get("/cloudflare/models", optionalAuth, async (req, res) => {
  let models = getAllCloudflareModels();
  if (req.query.category) models = models.filter((m) => m.category === req.query.category);
  
  let configured = false;
  if (req.user && req.user.userId) {
    const creds = await getUserCredentials(req.user.userId, 'singapore');
    configured = !!(creds && creds.cloudflare_account_id && creds.cloudflare_api_token);
  }
  res.json({ provider: "Cloudflare", configured, total: models.length, models });
});

app.get("/usage", (req, res) => res.json({ totalModels: usageTracker.size, usage: [...usageTracker.values()] }));

// ── AI Endpoints (Enforced Auth & User Credentials) ───────────────────────────
app.post("/v1/chat/completions", authenticateToken, async (req, res) => {
  let creds;
  try { creds = await getApiCredentials(req); } catch (err) { return res.status(401).json({ error: err.message }); }
  if (!creds.dashscope) return res.status(400).json({ error: "DashScope credentials not configured in your profile." });

  const { model, messages, stream = false, ...options } = req.body;
  if (!model || !messages) return res.status(400).json({ error: "model and messages are required" });
  
  const url = `${creds.dashscope.baseUrl}/compatible-mode/v1/chat/completions`;
  let payload = { model, messages, stream, ...options };
  if (model === 'qwen3-14b') payload.enable_thinking = false;

  try {
    const upstreamRes = await fetch(url, {
      method: "POST", headers: aliHeaders(creds.dashscope.apiKey, { "Content-Type": "application/json" }), body: JSON.stringify(payload)
    });
    if (stream) {
      res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      upstreamRes.body.on("data", (chunk) => res.write(chunk));
      upstreamRes.body.on("end", () => res.end());
      return;
    }
    const data = await upstreamRes.json();
    if (!upstreamRes.ok) { recordError(model); return res.status(upstreamRes.status).json(data); }
    
    if (data.choices?.[0]?.message?.content === null) data.choices[0].message.content = "(Empty response)";
    updateUsage(model, data.usage?.prompt_tokens || 0, data.usage?.completion_tokens || 0);
    res.json(data);
  } catch (err) {
    recordError(model); res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

app.post("/v1/embeddings", authenticateToken, async (req, res) => {
  let creds;
  try { creds = await getApiCredentials(req); } catch (err) { return res.status(401).json({ error: err.message }); }
  if (!creds.dashscope) return res.status(400).json({ error: "DashScope credentials not configured." });

  const { model, input } = req.body;
  if (!model || !input) return res.status(400).json({ error: "model and input are required" });

  const url = `${creds.dashscope.baseUrl}/compatible-mode/v1/embeddings`;
  try {
    const upstreamRes = await fetch(url, {
      method: "POST", headers: aliHeaders(creds.dashscope.apiKey, { "Content-Type": "application/json" }), body: JSON.stringify({ model, input })
    });
    const data = await upstreamRes.json();
    if (!upstreamRes.ok) { recordError(model); return res.status(upstreamRes.status).json(data); }
    updateUsage(model, data.usage?.total_tokens || 0, 0);
    res.json(data);
  } catch (err) {
    recordError(model); res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

app.post("/v1/images/generations", authenticateToken, async (req, res) => {
  let creds;
  try { creds = await getApiCredentials(req); } catch (err) { return res.status(401).json({ error: err.message }); }
  if (!creds.dashscope) return res.status(400).json({ error: "DashScope credentials not configured." });

  const { model, prompt, n = 1, size, image } = req.body;
  if (!prompt && !image) return res.status(400).json({ error: "prompt or image is required" });

  const url = `${creds.dashscope.baseUrl}/api/v1/services/aigc/multimodal-generation/generation`;
  const payload = {
    model,
    input: { messages: [{ role: 'user', content: image ? [{ image }, { text: prompt }] : [{ text: prompt }] }] },
    parameters: { size: size || '1024*1024', n: parseInt(n) || 1, prompt_extend: true, watermark: false }
  };

  try {
    const response = await fetch(url, {
      method: 'POST', headers: aliHeaders(creds.dashscope.apiKey, { 'Content-Type': 'application/json' }), body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) { recordError(model); return res.status(response.status).json(data); }
    updateUsage(model, 0, 0);
    res.json(data);
  } catch (err) {
    recordError(model); res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

app.post("/v1/videos/generations", authenticateToken, async (req, res) => {
  let creds;
  try { creds = await getApiCredentials(req); } catch (err) { return res.status(401).json({ error: err.message }); }
  if (!creds.dashscope) return res.status(400).json({ error: "DashScope credentials not configured." });

  const { model, prompt, image, img_url } = req.body;
  if (!model || !prompt) return res.status(400).json({ error: "model and prompt are required" });

  const url = `${creds.dashscope.baseUrl}/api/v1/services/aigc/video-generation/video-synthesis`;
  const input = { prompt };
  if (image || img_url) input.img_url = image || img_url;

  try {
    const response = await fetch(url, {
      method: 'POST', 
      headers: aliHeaders(creds.dashscope.apiKey, { 'Content-Type': 'application/json', 'X-DashScope-Async': 'enable' }), 
      body: JSON.stringify({ model, input, parameters: {} })
    });
    const data = await response.json();
    if (!response.ok) { recordError(model); return res.status(response.status).json(data); }
    res.json(data);
  } catch (err) {
    recordError(model); res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

app.post("/cloudflare/stt", authenticateToken, upload.single("file"), async (req, res) => {
  let creds;
  try { creds = await getApiCredentials(req); } catch (err) { return res.status(401).json({ error: err.message }); }
  if (!isCloudflareConfigured(creds.cloudflare)) return res.status(400).json({ error: "Cloudflare credentials not configured in your profile." });

  const file = req.file;
  if (!file) return res.status(400).json({ error: "Audio file is required" });
  const modelId = req.body.model || '@cf/openai/whisper';
  const endpoint = `${getCloudflareBaseUrl(creds.cloudflare.accountId)}/run/${modelId}`;

  try {
    const formData = new FormData();
    formData.append('file', file.buffer, { filename: file.originalname, contentType: file.mimetype });
    const response = await fetch(endpoint, { method: 'POST', headers: getCloudflareHeaders(creds.cloudflare.apiToken), body: formData });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);
    res.json({ success: true, text: data.result?.text || data.result });
  } catch (err) {
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

app.post("/cloudflare/tts", authenticateToken, async (req, res) => {
  let creds;
  try { creds = await getApiCredentials(req); } catch (err) { return res.status(401).json({ error: err.message }); }
  if (!isCloudflareConfigured(creds.cloudflare)) return res.status(400).json({ error: "Cloudflare credentials not configured in your profile." });

  const { text, voice, speed } = req.body;
  if (!text) return res.status(400).json({ error: "Text is required" });
  const modelId = req.body.model || '@cf/deepgram/aura-1';
  const endpoint = `${getCloudflareBaseUrl(creds.cloudflare.accountId)}/run/${modelId}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST', headers: { ...getCloudflareHeaders(creds.cloudflare.apiToken), 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice, speed: speed ? parseFloat(speed) : undefined })
    });
    if (!response.ok) return res.status(response.status).json({ error: await response.text() });
    res.set('Content-Type', 'audio/mpeg');
    res.send(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── Auth & Profile Routes ─────────────────────────────────────────────────────
app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 6) return res.status(400).json({ error: "Valid email and password (6+ chars) required" });
  
  const result = await registerUser(email, password);
  if (result.success) {
    res.cookie('token', result.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ success: true, user: result.user, token: result.token });
  } else {
    res.status(400).json({ success: false, error: result.error });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
  
  const result = await loginUser(email, password);
  if (result.success) {
    res.cookie('token', result.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ success: true, user: result.user, token: result.token });
  } else {
    res.status(401).json({ success: false, error: result.error });
  }
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

app.get("/api/auth/me", authenticateToken, async (req, res) => {
  const user = await getUserById(req.user.userId);
  const credentials = await getUserCredentials(req.user.userId, 'singapore');
  res.json({
    authenticated: true,
    user: { id: user.id, email: user.email, createdAt: user.created_at },
    credentials: credentials ? {
      workspaceId: credentials.workspace_id,
      apiKeySet: !!credentials.api_key,
      cloudflareAccountIdSet: !!credentials.cloudflare_account_id,
      cloudflareApiTokenSet: !!credentials.cloudflare_api_token,
      region: credentials.region
    } : null
  });
});

app.post("/api/auth/credentials", authenticateToken, async (req, res) => {
  const { workspaceId, apiKey, cloudflareAccountId, cloudflareApiToken } = req.body;
  if (!workspaceId || !apiKey) return res.status(400).json({ error: "DashScope Workspace ID and API key are required" });
  
  const result = await saveUserCredentials(
    req.user.userId, workspaceId, apiKey, cloudflareAccountId || null, cloudflareApiToken || null, 'singapore'
  );
  
  if (result.success) res.json({ success: true, credentials: result.credentials });
  else res.status(400).json({ success: false, error: result.error });
});

app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` }));

app.listen(PORT, "0.0.0.0", () => console.log(`\n🚀 Sanjay AI Hub running on port ${PORT}\n`));
process.on("uncaughtException", (err) => console.error("Uncaught Exception:", err));
process.on("unhandledRejection", (reason) => console.error("Unhandled Rejection:", reason));