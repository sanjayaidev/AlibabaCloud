import express from "express";
import cors from "cors";
import { getAllModels, getModelById, getBaseUrl, getWorkspaceId, CATEGORY_META } from "./models.js";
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
const upload = multer({ 
  storage: multer.memoryStorage(), 
  limits: { fileSize: 200 * 1024 * 1024 } 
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

  try {
    const upstreamRes = await fetch(url, {
      method: "POST",
      headers: aliHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ model, messages, stream, ...options }),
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
    if (!upstreamRes.ok) {
      recordError(model);
      console.error(`❌ upstream ${upstreamRes.status}:`, data);
      return res.status(upstreamRes.status).json(data);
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

  const { model = "wan2.5-t2i-preview", prompt, n = 1, size = "1024*1024" } = req.body;
  if (!prompt) return res.status(400).json({ error: "prompt is required" });

  const modelInfo = getModelById(model);
  if (!modelInfo) {
    return res.status(404).json({ 
      error: `Model '${model}' not found in Singapore region` 
    });
  }

  const url = `${BASE_URL}/api/v1/services/aigc/text2image/image-synthesis`;
  console.log(`➜ image gen  model=${model}  size=${size}`);

  try {
    const submitRes = await fetch(url, {
      method: "POST",
      headers: aliHeaders({
        "Content-Type": "application/json",
        "X-DashScope-Async": "enable",
      }),
      body: JSON.stringify({
        model,
        input: { prompt },
        parameters: { size, n },
      }),
    });

    const submitData = await submitRes.json();
    if (!submitRes.ok) {
      recordError(model);
      console.error(`❌ image submit ${submitRes.status}:`, submitData);
      return res.status(submitRes.status).json(submitData);
    }

    const taskId = submitData.output?.task_id;
    if (!taskId) {
      recordError(model);
      return res.status(502).json({ error: "No task_id in response", raw: submitData });
    }

    // Poll for result (max 60 seconds)
    const result = await pollTask(taskId);
    if (result.error) {
      recordError(model);
      return res.status(500).json(result);
    }

    const images = (result.output?.results || []).map((r) => ({ url: r.url }));
    updateUsage(model, 0, 0);
    console.log(`✓ image gen ok  count=${images.length}`);
    res.json({ created: Math.floor(Date.now() / 1000), data: images });
  } catch (err) {
    recordError(model);
    console.error("❌ image gen error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── Poll task ────────────────────────────────────────────────────────────────
async function pollTask(taskId, maxAttempts = 30, intervalMs = 2000) {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    try {
      const pollRes = await fetch(`${BASE_URL}/api/v1/tasks/${taskId}`, { 
        headers: aliHeaders() 
      });
      const pollData = await pollRes.json();
      const status = pollData.output?.task_status;

      console.log(`  poll[${i + 1}]  status=${status}`);

      if (status === "SUCCEEDED") return pollData;
      if (status === "FAILED") return { error: pollData.output?.message || "Task failed", raw: pollData };
    } catch (err) {
      console.error(`poll[${i + 1}] error:`, err.message);
    }
  }
  return { error: `Timed out after ${maxAttempts} polls`, task_id: taskId };
}

// ── 404 catch-all ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// ── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🚀  Sanjay AI Hub — Alibaba Cloud Model Studio Proxy`);
  console.log(`   Port        : ${PORT}`);
  console.log(`   Region      : Singapore`);
  console.log(`   Workspace   : ${WORKSPACE_ID}`);
  console.log(`   Base URL    : ${BASE_URL}`);
  console.log(`   API key     : ${ALIBABA_API_KEY ? "✓ configured" : "✗ MISSING"}`);
  console.log(`\n   Models loaded: ${getAllModels().length}`);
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
  console.log(`\n   ${getAllModels().length} verified working models loaded\n`);
});

process.on("uncaughtException",    (err) => console.error("Uncaught Exception:", err));
process.on("unhandledRejection",   (reason) => console.error("Unhandled Rejection:", reason));
