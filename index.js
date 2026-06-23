import express from "express";
import cors from "cors";
import { MODELS, getModelById } from "./models.js";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";
import multer from "multer";
import FormData from "form-data";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const ALIBABA_API_KEY = process.env.ALIBABA_API_KEY;

// ── Base URLs ─────────────────────────────────────────────────────────────────
// Compatible-mode (OpenAI-compatible): chat, embeddings
const ALIBABA_COMPAT_URL =
  process.env.ALIBABA_BASE_URL ||
  "https://dashscope-us.aliyuncs.com/compatible-mode/v1";

// Native DashScope task API: image gen, ASR file-trans, TTS, video
const DASHSCOPE_NATIVE_URL =
  process.env.DASHSCOPE_NATIVE_URL ||
  "https://dashscope-intl.aliyuncs.com/api/v1";

// ── Multer (in-memory file uploads for ASR) ───────────────────────────────────
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } });

// ── In-memory usage tracking ──────────────────────────────────────────────────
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
  return [...usageTracker.values()].map((record) => {
    const model = getModelById(record.modelId);
    return { ...record, modelName: model?.name || record.modelId, category: model?.category || "unknown" };
  });
}

// ── Auth helper ───────────────────────────────────────────────────────────────
function requireApiKey(req, res) {
  if (!ALIBABA_API_KEY) {
    res.status(500).json({ error: "ALIBABA_API_KEY is not configured on this server." });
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

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : "*",
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ── Root ──────────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  const accept = req.headers.accept || "";
  if (accept.includes("text/html")) {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
  }
  res.json({
    name: "Sanjay AI Hub — Alibaba Cloud Model Studio Proxy",
    version: "2.0.0",
    region: "us-east-1 (Virginia)",
    compatUrl: ALIBABA_COMPAT_URL,
    endpoints: {
      health:      "GET  /health",
      models:      "GET  /models",
      usage:       "GET  /usage",
      chat:        "POST /v1/chat/completions   (streaming ✓)",
      embeddings:  "POST /v1/embeddings",
      asrFile:     "POST /v1/audio/transcriptions  (multipart/form-data)",
      tts:         "POST /v1/audio/speech",
      imageGen:    "POST /v1/images/generations",
      videoGen:    "POST /v1/videos/generations",
      videoPoll:   "GET  /v1/videos/task/:taskId",
    },
  });
});

// ── Health ────────────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    apiKeyConfigured: !!ALIBABA_API_KEY,
    region: "us-east-1 (Virginia)",
    compatUrl: ALIBABA_COMPAT_URL,
  });
});

// ── Model catalogue ───────────────────────────────────────────────────────────
app.get("/models", (req, res) => {
  const { category, hasFreeQuota } = req.query;
  let list = MODELS;
  if (category)              list = list.filter((m) => m.category.toLowerCase() === category.toLowerCase());
  if (hasFreeQuota === "true") list = list.filter((m) => m.freeQuota);
  res.json({ total: list.length, models: list });
});

app.get("/models/:id", (req, res) => {
  const model = getModelById(req.params.id);
  if (!model) return res.status(404).json({ error: `Model '${req.params.id}' not found` });
  res.json(model);
});

// ── Usage ─────────────────────────────────────────────────────────────────────
app.get("/usage", (req, res) => {
  const { modelId } = req.query;
  if (modelId) {
    const record = getUsageRecord(modelId);
    const model  = getModelById(modelId);
    return res.json({ ...record, modelName: model?.name || modelId, category: model?.category || "unknown" });
  }
  res.json({ totalModels: usageTracker.size, usage: getAllUsage() });
});

app.get("/usage/:modelId", (req, res) => {
  const record = getUsageRecord(req.params.modelId);
  const model  = getModelById(req.params.modelId);
  res.json({ ...record, modelName: model?.name || req.params.modelId, category: model?.category || "unknown" });
});

// ─────────────────────────────────────────────────────────────────────────────
// ── /v1/chat/completions  (OpenAI-compatible, supports streaming) ─────────────
// ─────────────────────────────────────────────────────────────────────────────
app.post("/v1/chat/completions", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model, messages, stream = false, ...options } = req.body;
  if (!model)    return res.status(400).json({ error: "model is required" });
  if (!messages) return res.status(400).json({ error: "messages is required" });

  const modelInfo = getModelById(model);
  console.log(`➜ chat/completions  model=${model}  stream=${stream}  category=${modelInfo?.category || "unknown"}`);

  try {
    const upstreamRes = await fetch(`${ALIBABA_COMPAT_URL}/chat/completions`, {
      method: "POST",
      headers: aliHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ model, messages, stream, ...options }),
    });

    // ── Streaming path ────────────────────────────────────────────────────
    if (stream) {
      if (!upstreamRes.ok) {
        // Try to forward the error body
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
        "X-Accel-Buffering": "no", // disable nginx buffering on Railway
      });
      res.flushHeaders();

      // Pipe SSE chunks straight through to the client
      upstreamRes.body.on("data", (chunk) => res.write(chunk));
      upstreamRes.body.on("end",  () => res.end());
      upstreamRes.body.on("error", (err) => {
        console.error("❌ stream error:", err.message);
        recordError(model);
        res.end();
      });
      return;
    }

    // ── Non-streaming path ────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
// ── /v1/embeddings ────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
app.post("/v1/embeddings", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model, input, ...options } = req.body;
  if (!model) return res.status(400).json({ error: "model is required" });
  if (!input) return res.status(400).json({ error: "input is required" });

  console.log(`➜ embeddings  model=${model}`);

  try {
    const upstreamRes = await fetch(`${ALIBABA_COMPAT_URL}/embeddings`, {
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

// ─────────────────────────────────────────────────────────────────────────────
// ── /v1/audio/transcriptions  (ASR — file upload) ────────────────────────────
// Docs: https://www.alibabacloud.com/help/en/model-studio/qwen-asr-api
// DashScope native endpoint, not compatible-mode.
// ─────────────────────────────────────────────────────────────────────────────
app.post("/v1/audio/transcriptions", upload.single("file"), async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const model    = req.body.model || "qwen3-asr-flash";
  const language = req.body.language || "auto";

  if (!req.file) return res.status(400).json({ error: "file is required (multipart/form-data)" });

  console.log(`➜ ASR  model=${model}  file=${req.file.originalname}  size=${req.file.size}`);

  try {
    // DashScope ASR accepts multipart upload directly
    const form = new FormData();
    form.append("model", model);
    form.append("file", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    if (language && language !== "auto") form.append("language", language);

    const upstreamRes = await fetch(
      `${DASHSCOPE_NATIVE_URL}/services/audio/asr/transcription`,
      {
        method: "POST",
        headers: { ...aliHeaders(), ...form.getHeaders() },
        body: form,
      }
    );

    const data = await upstreamRes.json();
    if (!upstreamRes.ok) {
      recordError(model);
      console.error(`❌ ASR upstream ${upstreamRes.status}:`, data);
      return res.status(upstreamRes.status).json(data);
    }

    // Normalize to OpenAI-compatible shape: { text: "..." }
    const text =
      data.output?.results?.[0]?.transcription ||
      data.output?.text ||
      data.text ||
      "";

    updateUsage(model, 0, 0); // tokens not reported for ASR
    console.log(`✓ ASR ok  chars=${text.length}`);
    res.json({ text, raw: data });
  } catch (err) {
    recordError(model);
    console.error("❌ ASR error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ── /v1/audio/speech  (TTS) ───────────────────────────────────────────────────
// Docs: https://www.alibabacloud.com/help/en/model-studio/qwen-tts-api
// DashScope native, returns audio bytes.
// ─────────────────────────────────────────────────────────────────────────────
app.post("/v1/audio/speech", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model = "qwen3-tts", input, voice = "longhua", speed = 1.0, format = "mp3" } = req.body;
  if (!input) return res.status(400).json({ error: "input (text) is required" });

  console.log(`➜ TTS  model=${model}  voice=${voice}  chars=${input.length}`);

  try {
    const upstreamRes = await fetch(
      `${DASHSCOPE_NATIVE_URL}/services/audio/tts/call`,
      {
        method: "POST",
        headers: aliHeaders({ "Content-Type": "application/json", "X-DashScope-DataInspection": "enable" }),
        body: JSON.stringify({
          model,
          input: { text: input },
          parameters: { voice, speed, format },
        }),
      }
    );

    if (!upstreamRes.ok) {
      const errData = await upstreamRes.json().catch(() => ({}));
      recordError(model);
      console.error(`❌ TTS upstream ${upstreamRes.status}:`, errData);
      return res.status(upstreamRes.status).json(errData);
    }

    // DashScope TTS returns audio bytes directly
    const contentType = upstreamRes.headers.get("content-type") || "audio/mpeg";
    res.set("Content-Type", contentType);

    upstreamRes.body.on("data",  (chunk) => res.write(chunk));
    upstreamRes.body.on("end",   () => { updateUsage(model, 0, 0); res.end(); });
    upstreamRes.body.on("error", (err) => {
      recordError(model);
      console.error("❌ TTS stream error:", err.message);
      res.end();
    });
  } catch (err) {
    recordError(model);
    console.error("❌ TTS error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ── /v1/images/generations  (text-to-image) ──────────────────────────────────
// Docs: https://www.alibabacloud.com/help/en/model-studio/text-to-image
// Async task: submit → poll for result.
// ─────────────────────────────────────────────────────────────────────────────
app.post("/v1/images/generations", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model = "qwen-image-2.0", prompt, n = 1, size = "1024*1024" } = req.body;
  if (!prompt) return res.status(400).json({ error: "prompt is required" });

  // DashScope uses "1024*1024" format instead of "1024x1024"
  const dashSize = size.replace("x", "*");

  console.log(`➜ image gen  model=${model}  size=${dashSize}  n=${n}`);

  try {
    // 1. Submit the task
    const submitRes = await fetch(
      `${DASHSCOPE_NATIVE_URL}/services/aigc/text2image/image-synthesis`,
      {
        method: "POST",
        headers: aliHeaders({
          "Content-Type": "application/json",
          "X-DashScope-Async": "enable",
        }),
        body: JSON.stringify({
          model,
          input: { prompt },
          parameters: { size: dashSize, n },
        }),
      }
    );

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

    console.log(`  task_id=${taskId}  polling…`);

    // 2. Poll until done (max 60 s)
    const result = await pollTask(taskId, "image");
    if (result.error) {
      recordError(model);
      return res.status(500).json(result);
    }

    // 3. Normalise to OpenAI shape: { data: [{ url }] }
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

// ─────────────────────────────────────────────────────────────────────────────
// ── /v1/videos/generations  (text-to-video) ──────────────────────────────────
// Docs: https://www.alibabacloud.com/help/en/model-studio/wan-api
// ─────────────────────────────────────────────────────────────────────────────
app.post("/v1/videos/generations", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { model = "wan2.6-t2v", prompt, duration = 5, resolution = "720p" } = req.body;
  if (!prompt) return res.status(400).json({ error: "prompt is required" });

  console.log(`➜ video gen  model=${model}  duration=${duration}s  res=${resolution}`);

  try {
    const submitRes = await fetch(
      `${DASHSCOPE_NATIVE_URL}/services/aigc/video-generation/video-synthesis`,
      {
        method: "POST",
        headers: aliHeaders({
          "Content-Type": "application/json",
          "X-DashScope-Async": "enable",
        }),
        body: JSON.stringify({
          model,
          input: { text: prompt },
          parameters: { duration, resolution },
        }),
      }
    );

    const submitData = await submitRes.json();
    if (!submitRes.ok) {
      recordError(model);
      console.error(`❌ video submit ${submitRes.status}:`, submitData);
      return res.status(submitRes.status).json(submitData);
    }

    const taskId = submitData.output?.task_id;
    if (!taskId) {
      recordError(model);
      return res.status(502).json({ error: "No task_id in response", raw: submitData });
    }

    console.log(`  task_id=${taskId}  returning to client for polling`);
    // Return immediately so the frontend can poll — video tasks take minutes
    res.json({ task_id: taskId, status: "PENDING", output: { task_id: taskId, task_status: "PENDING" } });
  } catch (err) {
    recordError(model);
    console.error("❌ video gen error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ── /v1/videos/task/:taskId  (poll video task) ───────────────────────────────
app.get("/v1/videos/task/:taskId", async (req, res) => {
  if (!requireApiKey(req, res)) return;

  const { taskId } = req.params;
  console.log(`➜ poll video task  task_id=${taskId}`);

  try {
    const pollRes = await fetch(
      `${DASHSCOPE_NATIVE_URL}/tasks/${taskId}`,
      { headers: aliHeaders() }
    );

    const data = await pollRes.json();
    if (!pollRes.ok) {
      console.error(`❌ poll ${pollRes.status}:`, data);
      return res.status(pollRes.status).json(data);
    }

    // Normalize: extract video_url if succeeded
    const status    = data.output?.task_status;
    const videoUrl  = data.output?.video_url || data.output?.results?.[0]?.url;
    console.log(`  task_status=${status}  url=${videoUrl || "(none)"}`);

    res.json({
      task_id:    taskId,
      status,
      video_url:  videoUrl || null,
      output:     data.output,
      raw:        data,
    });
  } catch (err) {
    console.error("❌ poll error:", err.message);
    res.status(502).json({ error: "Bad gateway", detail: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ── Shared task-poller for synchronous wait (used by image gen) ───────────────
// ─────────────────────────────────────────────────────────────────────────────
async function pollTask(taskId, type = "image", maxAttempts = 24, intervalMs = 2500) {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    try {
      const pollRes  = await fetch(`${DASHSCOPE_NATIVE_URL}/tasks/${taskId}`, { headers: aliHeaders() });
      const pollData = await pollRes.json();
      const status   = pollData.output?.task_status;

      console.log(`  poll[${i + 1}]  status=${status}`);

      if (status === "SUCCEEDED") return pollData;
      if (status === "FAILED")    return { error: pollData.output?.message || "Task failed", raw: pollData };
    } catch (err) {
      console.error(`  poll[${i + 1}] error:`, err.message);
    }
  }
  return { error: `Timed out after ${maxAttempts} polls`, task_id: taskId };
}

// ── 404 catch-all ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🚀  Sanjay AI Hub — Alibaba Cloud Model Studio Proxy`);
  console.log(`   Port        : ${PORT}`);
  console.log(`   Compat URL  : ${ALIBABA_COMPAT_URL}`);
  console.log(`   Native URL  : ${DASHSCOPE_NATIVE_URL}`);
  console.log(`   API key     : ${ALIBABA_API_KEY ? "✓ configured" : "✗ MISSING — set ALIBABA_API_KEY"}`);
  console.log(`\n   GET  /health`);
  console.log(`   GET  /models`);
  console.log(`   GET  /usage`);
  console.log(`   POST /v1/chat/completions   (streaming ✓)`);
  console.log(`   POST /v1/embeddings`);
  console.log(`   POST /v1/audio/transcriptions`);
  console.log(`   POST /v1/audio/speech`);
  console.log(`   POST /v1/images/generations`);
  console.log(`   POST /v1/videos/generations`);
  console.log(`   GET  /v1/videos/task/:id\n`);
});

process.on("uncaughtException",    (err) => console.error("Uncaught Exception:", err));
process.on("unhandledRejection",   (reason) => console.error("Unhandled Rejection:", reason));
