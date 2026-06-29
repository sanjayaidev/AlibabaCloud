import express from "express";
import cors from "cors";
import { getAllModels, getModelById, getBaseUrl, getWorkspaceId, getModelFileSupport } from "./models.js";
import { 
  isCloudflareConfigured, 
  getCloudflareBaseUrl, 
  getCloudflareHeaders,
  CLOUDFLARE_ACCOUNT_ID,
  CLOUDFLARE_API_TOKEN,
  getAllCloudflareModels,
  getCloudflareModelById
} from "./cloudflare.js";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";
import multer from "multer";
import FormData from "form-data";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// ── API Key for Singapore ──────────────────────────────────────────────────
const ALIBABA_API_KEY = process.env.ALIBABA_API_KEY_SINGAPORE || process.env.ALIBABA_API_KEY;

// ── Base URL for Singapore ────────────────────────────────────────────────
const BASE_URL = getBaseUrl();
const WORKSPACE_ID = getWorkspaceId();

// ── Multer ──────────────────────────────────────────────────────────────────
const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
const ALLOWED_AUDIO_EXTENSIONS = ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'];
const ALLOWED_VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov', 'avi', 'mkv'];

function fileFilter(req, file, cb) {
  const ext = file.originalname.split('.').pop().toLowerCase();
  const allowedExtensions = [];
  
  // Determine allowed extensions based on route
  if (req.path.includes('/upload/image') || req.path.includes('/chat/completions')) {
    allowedExtensions.push(...ALLOWED_IMAGE_EXTENSIONS);
  } else if (req.path.includes('/upload/audio') || req.path.includes('/cloudflare/stt')) {
    allowedExtensions.push(...ALLOWED_AUDIO_EXTENSIONS);
  } else if (req.path.includes('/upload/video')) {
    allowedExtensions.push(...ALLOWED_VIDEO_EXTENSIONS);
  } else {
    allowedExtensions.push(...ALLOWED_IMAGE_EXTENSIONS, ...ALLOWED_AUDIO_EXTENSIONS, ...ALLOWED_VIDEO_EXTENSIONS);
  }
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed: ${allowedExtensions.join(', ')}`), false);
  }
}

const upload = multer({ 
  storage: multer.memoryStorage(), 
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: fileFilter
});

// ── In-memory usage tracking ──────────────────────────────────────────────
const usageTracker = new Map();

function getUsageRecord(modelId) {
  if (!usageTracker.has(modelId)) {
    usageTracker.set(modelId, {
      modelId,
      totalRequests: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalTokens: 0,
      lastUsedAt: null,
      errors: 0,
    });
  }
  return usageTracker.get(modelId);
}

function updateUsage(modelId, inputTokens = 0, outputTokens = 0) {
  const r = getUsageRecord(modelId);
  r.totalRequests += 1;
  r.totalInputTokens += inputTokens;
  r.totalOutputTokens += outputTokens;
  r.totalTokens += inputTokens + outputTokens;
  r.lastUsedAt = new Date().toISOString();
  return r;
}

function recordError(modelId) {
  const r = getUsageRecord(modelId);
  r.errors += 1;
  return r;
}

function getAllUsage() {
  return [...usageTracker.values()];
}

// ── Auth helper ─────────────────────────────────────────────────────────────
function requireApiKey(req, res) {
  if (!ALIBABA_API_KEY) {
    res.status(500).json({ 
      error: "ALIBABA_API_KEY_SINGAPORE is not configured on this server.",
      workspace: WORKSPACE_ID,
    });
    return false;
  }
  return true;
}

function aliHeaders(extra = {}) {
  return {
    Authorization: `Bearer ${ALIBABA_API_KEY}`,
    ...extra,
  };
}

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : "*",
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ── Root ────────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  const accept = req.headers.accept || "";
  if (accept.includes("text/html")) {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
  }
  res.json({
    name: "Sanjay AI Hub — Alibaba Cloud Model Studio Proxy",
    version: "2.0.0",
    region: "Singapore",
    workspace: WORKSPACE_ID,
    baseUrl: BASE_URL,
    apiKeyConfigured: !!ALIBABA_API_KEY,
    totalModels: getAllModels().length,
  });
});

// ── Health ──────────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    region: "Singapore",
    workspace: WORKSPACE_ID,
    baseUrl: BASE_URL,
    apiKeyConfigured: !!ALIBABA_API_KEY,
  });
});

// ── Model catalogue ─────────────────────────────────────────────────────────
app.get("/models", (req, res) => {
  const { category } = req.query;
  let models = getAllModels();
  if (category) {
    models = models.filter((m) => m.category === category);
  }
  res.json({
    region: "Singapore",
    workspace: WORKSPACE_ID,
    total: models.length,
    models,
  });
});

app.get("/models/:id", (req, res) => {
  const model = getModelById(req.params.id);
  if (!model) {
    return res.status(404).json({ 
      error: `Model '${req.params.id}' not found in Singapore region` 
    });
  }
  res.json({ region: "Singapore", ...model });
});

// ── Cloudflare Models ───────────────────────────────────────────────────────
app.get("/cloudflare/models", (req, res) => {
  const { category } = req.query;
  let models = getAllCloudflareModels();
  if (category) {
    models = models.filter((m) => m.category === category);
  }
  res.json({
    provider: "Cloudflare",
    configured: isCloudflareConfigured(),
    total: models.length,
    models,
  });
});

app.get("/cloudflare/models/:id", (req, res) => {
  const model = getCloudflareModelById(req.params.id);
  if (!model) {
    return res.status(404).json({ 
      error: `Cloudflare model '${req.params.id}' not found` 
    });
  }
  res.json({ provider: "Cloudflare", configured: isCloudflareConfigured(), ...model });
});

// ── Usage ───────────────────────────────────────────────────────────────────
app.get("/usage", (req, res) => {
  const { modelId } = req.query;
  if (modelId) {
    const record = getUsageRecord(modelId);
    return res.json(record);
  }
  res.json({ totalModels: usageTracker.size, usage: getAllUsage() });
});

// ── /v1/chat/completions ────────────────────────────────────────────────────
app.post("/v1/chat/completions", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model, messages, stream = false, ...options } = req.body;
  if (!model)    return res.status(400).json({ error: "model is required" });
  if (!messages) return res.status(400).json({ error: "messages is required" });

  const modelInfo = getModelById(model);
  if (!modelInfo) {
    return res.status(404).json({ 
      error: `Model '${model}' not found in Singapore region`,
      availableModels: getAllModels().map(m => m.id),
    });
  }

  const url = `${BASE_URL}/compatible-mode/v1/chat/completions`;
  console.log(`➜ chat  model=${model}  stream=${stream}`);

  // Special handling for qwen3-14b
  let payload = { model, messages, stream, ...options };
  if (model === 'qwen3-14b') {
    payload.enable_thinking = false;
  }

  try {
    const upstreamRes = await fetch(url, {
      method: "POST",
      headers: aliHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(payload),
    });

    if (stream) {
      if (!upstreamRes.ok) {
        const errText = await upstreamRes.text();
        console.error(`❌ upstream ${upstreamRes.status}:`, errText);
        recordError(model);
        res.status(upstreamRes.status).set("Content-Type", "application/json").send(errText);
        return;
      }

      res.set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      res.flushHeaders();

      upstreamRes.body.on("data", (chunk) => res.write(chunk));
      upstreamRes.body.on("end",  () => res.end());
      upstreamRes.body.on("error", (err) => {
        console.error("❌ stream error:", err.message);
        recordError(model);
        res.end();
      });
      return;
    }

    const data = await upstreamRes.json();
    
    // ── FIX: Handle non-200 responses ──
    if (!upstreamRes.ok) {
      recordError(model);
      console.error(`❌ upstream ${upstreamRes.status}:`, data);
      return res.status(upstreamRes.status).json(data);
    }

    // ── FIX: Handle empty response content ──
    if (data.choices && data.choices.length > 0) {
      const choice = data.choices[0];
      const message = choice.message || {};
      
      // If content is null, undefined, or empty string, provide a fallback
      if (message.content === null || message.content === undefined || message.content === '') {
        message.content = "(Model returned empty response)";
        choice.message = message;
        data.choices[0] = choice;
      }
    } else if (data.choices && data.choices.length === 0) {
      // If choices array is empty, add a fallback
      data.choices = [{
        message: {
          role: 'assistant',
          content: '(Model returned empty response - no choices)'
        },
        finish_reason: 'stop',
        index: 0
      }];
    } else if (data.finish_reason && data.text) {
      // Handle non-standard response format (e.g., qwen-plus-2025-07-14)
      data.choices = [{
        message: {
          role: 'assistant',
          content: data.text || '(Model returned empty response)'
        },
        finish_reason: data.finish_reason || 'stop',
        index: 0
      }];
    } else {
      // Generic fallback for any other unexpected response
      data.choices = [{
        message: {
          role: 'assistant',
          content: '(Model returned response in unexpected format)'
        },
        finish_reason: 'stop',
        index: 0
      }];
    }

    const usage = data.usage || {};
    updateUsage(model, usage.prompt_tokens || 0, usage.completion_tokens || 0);
    console.log(`✓ chat ok  tokens=${usage.total_tokens || 0}`);
    res.json(data);
  } catch (err) {
    recordError(model);
    console.error("❌ chat error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── /v1/embeddings ──────────────────────────────────────────────────────────
app.post("/v1/embeddings", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model, input, ...options } = req.body;
  if (!model) return res.status(400).json({ error: "model is required" });
  if (!input) return res.status(400).json({ error: "input is required" });

  const modelInfo = getModelById(model);
  if (!modelInfo) {
    return res.status(404).json({ 
      error: `Model '${model}' not found in Singapore region` 
    });
  }

  // Handle qwen3-rerank separately (native endpoint)
  if (model === 'qwen3-rerank') {
    const url = `${BASE_URL}/api/v1/services/rerank/text-rerank/text-rerank`;
    const payload = {
      model: model,
      input: {
        query: typeof input === 'string' ? input : input.query || '',
        documents: typeof input === 'string' ? [] : input.documents || [],
      },
      parameters: { return_documents: false, top_n: 10 },
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: aliHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        recordError(model);
        return res.status(response.status).json(data);
      }
      updateUsage(model, 0, 0);
      return res.json(data);
    } catch (err) {
      recordError(model);
      console.error("❌ rerank error:", err.message);
      return res.status(502).json({ error: "Bad gateway", detail: err.message });
    }
  }

  const url = `${BASE_URL}/compatible-mode/v1/embeddings`;
  console.log(`➜ embeddings  model=${model}`);

  try {
    const upstreamRes = await fetch(url, {
      method: "POST",
      headers: aliHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ model, input, ...options }),
    });

    const data = await upstreamRes.json();
    if (!upstreamRes.ok) {
      recordError(model);
      console.error(`❌ upstream ${upstreamRes.status}:`, data);
      return res.status(upstreamRes.status).json(data);
    }

    const tokens = data.usage?.total_tokens || 0;
    updateUsage(model, tokens, 0);
    console.log(`✓ embeddings ok  tokens=${tokens}`);
    res.json(data);
  } catch (err) {
    recordError(model);
    console.error("❌ embeddings error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── /v1/images/generations ──────────────────────────────────────────────────
app.post("/v1/images/generations", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model, prompt, n = 1, size, image, video, ...options } = req.body;
  if (!prompt && !image) return res.status(400).json({ error: "prompt or image is required" });

  const modelInfo = getModelById(model);
  if (!modelInfo) {
    return res.status(404).json({ 
      error: `Model '${model}' not found in Singapore region` 
    });
  }

  // Determine if it's a video model (T2V, I2V, R2V)
  const isVideoModel = model.includes('-t2v') || model.includes('-i2v') || model.includes('-r2v');
  // Determine if it's an image edit model
  const isEditModel = model.includes('image-edit');
  
  // Determine the correct endpoint and payload
  const isAsyncT2I = ['wan2.5-t2i-preview', 'wan2.1-t2i-turbo', 'wan2.2-t2i-flash', 
                       'wan2.2-t2i-plus', 'wan2.1-t2i-plus'].includes(model);

  let url, payload;

  if (isVideoModel) {
    // Video generation endpoint
    url = `${BASE_URL}/api/v1/services/aigc/video-generation/generation`;
    
    let content = [];
    
    // Add prompt
    if (prompt) {
      content.push({ text: prompt });
    }
    
    // Add image for I2V models
    if (model.includes('-i2v') && image) {
      content.push({ image: image });
    }
    
    // Add reference image for R2V models
    if (model.includes('-r2v')) {
      if (image) {
        content.push({ image: image });
      }
    }

    payload = {
      model,
      input: { messages: [{ role: 'user', content }] },
      parameters: {
        prompt_extend: true,
        watermark: false,
        n: parseInt(n) || 1,
      }
    };
    
    // Add size if provided
    if (size) {
      payload.parameters.size = size;
    }
    
    // Special handling for R2V models with reference_images
    if (model.includes('-r2v') && image && !video) {
      payload.input.reference_images = [image];
    }
    
    // Special handling for R2V models with reference_video_urls
    if (model.includes('-r2v') && video) {
      payload.input.reference_video_urls = [video];
    }
    
  } else if (isAsyncT2I) {
    // Async endpoint for older Wan T2I models
    url = `${BASE_URL}/api/v1/services/aigc/text2image/image-synthesis`;
    payload = {
      model,
      input: { prompt },
      parameters: {
        size: size || '1280*1280',
        n: parseInt(n) || 1,
        prompt_extend: true,
        watermark: false,
      }
    };
  } else {
    // Sync endpoint for Qwen-Image and Wan2.6
    url = `${BASE_URL}/api/v1/services/aigc/multimodal-generation/generation`;
    
    let content;
    if (isEditModel && image) {
      // Image edit model with input image
      content = [
        { image: image },
        { text: prompt || 'Enhance this image' }
      ];
    } else if (isEditModel && !image) {
      return res.status(400).json({ error: "image is required for image-edit models" });
    } else {
      content = [{ text: prompt }];
    }

    // Determine size based on model
    let imageSize = size || '1024*1024';
    if (model === 'qwen-image' || model === 'qwen-image-plus' || model === 'qwen-image-plus-2026-01-09') {
      imageSize = size || '1328*1328';
    }
    if (model.includes('qwen-image-max')) {
      imageSize = size || '1664*928';
    }
    if (model.includes('qwen-image-2.0')) {
      imageSize = size || '2048*2048';
    }
    if (model === 'wan2.6-t2i' || model === 'wan2.7-image-pro' || model === 'wan2.7-image') {
      imageSize = size || '1280*1280';
    }

    payload = {
      model,
      input: { messages: [{ role: 'user', content }] },
      parameters: {
        negative_prompt: 'Low resolution, low quality, distorted, blurry',
        prompt_extend: true,
        watermark: false,
        size: imageSize,
        n: parseInt(n) || 1,
      }
    };

    // Wan2.6 uses different parameter names
    if (model === 'wan2.6-t2i' || model === 'wan2.7-image-pro' || model === 'wan2.7-image') {
      payload.parameters = {
        prompt_extend: true,
        watermark: false,
        n: parseInt(n) || 1,
        size: imageSize,
      };
    }
  }

  console.log(`➜ image gen  model=${model}  url=${url}`);

  try {
    const headers = aliHeaders({ 'Content-Type': 'application/json' });
    if (isAsyncT2I) {
      headers['X-DashScope-Async'] = 'enable';
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      recordError(model);
      console.error(`❌ image submit ${response.status}:`, data);
      return res.status(response.status).json(data);
    }

    // Handle async response (task_id for long-running jobs)
    if (data.output && data.output.task_id) {
      return res.json({ 
        task_id: data.output.task_id, 
        status: 'PENDING',
        ...data 
      });
    }

    // Handle video generation response
    if (isVideoModel && data.output && data.output.choices) {
      const videos = data.output.choices.map((choice) => ({
        url: choice.message?.content?.[0]?.video || null,
      })).filter(vid => vid.url);
      
      updateUsage(model, 0, 0);
      console.log(`✓ video gen ok  count=${videos.length}`);
      return res.json({ 
        created: Math.floor(Date.now() / 1000), 
        data: videos 
      });
    }

    // Handle sync response for images
    if (data.output && data.output.choices) {
      const images = data.output.choices.map((choice) => ({
        url: choice.message?.content?.[0]?.image || null,
      })).filter(img => img.url);
      
      updateUsage(model, 0, 0);
      console.log(`✓ image gen ok  count=${images.length}`);
      return res.json({ 
        created: Math.floor(Date.now() / 1000), 
        data: images 
      });
    }

    recordError(model);
    return res.status(502).json({ error: 'Unexpected response format', raw: data });
  } catch (err) {
    recordError(model);
    console.error("❌ image gen error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── Poll task ────────────────────────────────────────────────────────────────
app.get("/v1/images/task/:taskId", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { taskId } = req.params;

  try {
    const response = await fetch(`${BASE_URL}/api/v1/tasks/${taskId}`, {
      headers: aliHeaders()
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    const status = data.output?.task_status;
    const results = data.output?.results || [];

    if (status === 'SUCCEEDED' && results.length > 0) {
      const images = results.map((r) => ({ url: r.url }));
      return res.json({ 
        status: 'SUCCEEDED', 
        data: images,
        ...data 
      });
    }

    res.json({ status: status || 'PENDING', ...data });
  } catch (err) {
    console.error("❌ poll error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── Cloudflare STT / TTS ────────────────────────────────────────────────────
app.post("/cloudflare/stt", upload.single("file"), async (req, res) => {
  if (!isCloudflareConfigured()) {
    return res.status(500).json({ error: "Cloudflare credentials not configured" });
  }

  const { model } = req.body;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "Audio file is required" });
  }

  const modelId = model || '@cf/openai/whisper';
  const endpoint = `${getCloudflareBaseUrl()}/run/${modelId}`;

  try {
    const formData = new FormData();
    formData.append('file', file.buffer, {
      filename: file.originalname || 'audio.mp3',
      contentType: file.mimetype || 'audio/mpeg',
    });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: getCloudflareHeaders(),
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`❌ Cloudflare STT ${response.status}:`, data);
      return res.status(response.status).json(data);
    }

    const transcription = data.result?.text || data.result?.transcript || data.result;
    res.json({ 
      success: true,
      text: typeof transcription === 'string' ? transcription : JSON.stringify(transcription),
      model: modelId,
    });
  } catch (err) {
    console.error("❌ Cloudflare STT error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

app.post("/cloudflare/tts", async (req, res) => {
  if (!isCloudflareConfigured()) {
    return res.status(500).json({ error: "Cloudflare credentials not configured" });
  }

  const { model, text, voice, speed } = req.body;

  if (!text) {
    return res.status(400).json({ error: "Text is required" });
  }

  const modelId = model || '@cf/deepgram/aura-1';
  const endpoint = `${getCloudflareBaseUrl()}/run/${modelId}`;

  try {
    const payload = { text };
    if (voice) payload.voice = voice;
    if (speed) payload.speed = parseFloat(speed);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        ...getCloudflareHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Cloudflare TTS ${response.status}:`, errorText);
      return res.status(response.status).json({ error: errorText });
    }

    const audioBuffer = await response.arrayBuffer();
    
    if (audioBuffer.byteLength === 0) {
      return res.status(502).json({ error: "Received empty audio data" });
    }

    res.set('Content-Type', 'audio/mpeg');
    res.send(Buffer.from(audioBuffer));
  } catch (err) {
    console.error("❌ Cloudflare TTS error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── 404 catch-all ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// ── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", () => {
  const totalModels = getAllModels().length;
  console.log(`\n🚀  Sanjay AI Hub — Alibaba Cloud Model Studio Proxy`);
  console.log(`   Port        : ${PORT}`);
  console.log(`   Region      : Singapore`);
  console.log(`   Workspace   : ${WORKSPACE_ID}`);
  console.log(`   Base URL    : ${BASE_URL}`);
  console.log(`   API key     : ${ALIBABA_API_KEY ? "✓ configured" : "✗ MISSING"}`);
  console.log(`\n   Models loaded: ${totalModels}`);
  console.log(`   Categories:`);
  const categories = {};
  for (const m of getAllModels()) {
    if (!categories[m.category]) categories[m.category] = 0;
    categories[m.category]++;
  }
  for (const [cat, count] of Object.entries(categories)) {
    console.log(`     ${cat}: ${count} models`);
  }
  console.log(`\n   Endpoints:`);
  console.log(`   GET  /health`);
  console.log(`   GET  /models`);
  console.log(`   GET  /usage`);
  console.log(`   POST /v1/chat/completions   (streaming ✓)`);
  console.log(`   POST /v1/embeddings`);
  console.log(`   POST /v1/images/generations`);
  console.log(`   GET  /v1/images/task/:taskId`);
  console.log(`\n   ${totalModels} verified working models loaded\n`);
});

process.on("uncaughtException",    (err) => console.error("Uncaught Exception:", err));
process.on("unhandledRejection",   (reason) => console.error("Unhandled Rejection:", reason));
