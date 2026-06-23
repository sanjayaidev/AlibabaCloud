import express from "express";
import cors from "cors";
import { MODELS, getModelById } from "./models.js";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const ALIBABA_API_KEY = process.env.ALIBABA_API_KEY;
const ALIBABA_BASE_URL =
  process.env.ALIBABA_BASE_URL ||
  "https://dashscope.aliyuncs.com/compatible-mode/v1";

// ── In-memory usage tracking (per model) ─────────────────────────────────────
// In production, replace this with a database (Redis, PostgreSQL, etc.)
const usageTracker = new Map();

/**
 * Get or create usage record for a model
 */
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

/**
 * Update usage record after a successful API call
 */
function updateUsage(modelId, inputTokens, outputTokens) {
  const record = getUsageRecord(modelId);
  record.totalRequests += 1;
  record.totalInputTokens += inputTokens || 0;
  record.totalOutputTokens += outputTokens || 0;
  record.totalTokens += (inputTokens || 0) + (outputTokens || 0);
  record.lastUsedAt = new Date().toISOString();
  return record;
}

/**
 * Increment error count for a model
 */
function recordError(modelId) {
  const record = getUsageRecord(modelId);
  record.errors += 1;
  return record;
}

/**
 * Get all usage records
 */
function getAllUsage() {
  const result = [];
  for (const [modelId, record] of usageTracker) {
    const model = getModelById(modelId);
    result.push({
      ...record,
      modelName: model?.name || modelId,
      category: model?.category || "unknown",
      freeQuota: model?.freeQuota || false,
      freeQuotaDetail: model?.freeQuotaDetail || null,
    });
  }
  return result;
}

/**
 * Get usage for a specific model
 */
function getModelUsage(modelId) {
  const record = getUsageRecord(modelId);
  const model = getModelById(modelId);
  return {
    ...record,
    modelName: model?.name || modelId,
    category: model?.category || "unknown",
    freeQuota: model?.freeQuota || false,
    freeQuotaDetail: model?.freeQuotaDetail || null,
  };
}

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(",")
      : "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "10mb" }));

// ── Serve static files from public directory ──────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ── Health / info ─────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  // Check if the request wants HTML (browser) or JSON (API)
  const acceptHeader = req.headers.accept || "";
  if (acceptHeader.includes("text/html")) {
    // Serve the HTML file
    res.sendFile(path.join(__dirname, "public", "index.html"));
  } else {
    // Serve JSON for API clients
    res.json({
      name: "Alibaba Cloud Model Studio Proxy",
      version: "1.0.0",
      region: "ap-southeast-1 (Singapore)",
      endpoints: {
        health: "GET /health",
        models: "GET /models",
        modelDetail: "GET /models/:id",
        chat: "POST /v1/chat/completions",
        embeddings: "POST /v1/embeddings",
      },
      docs: "https://www.alibabacloud.com/help/en/model-studio/",
    });
  }
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    apiKeyConfigured: !!ALIBABA_API_KEY,
  });
});

// ── Model catalogue ───────────────────────────────────────────────────────────
app.get("/models", (req, res) => {
  const { category, hasFreeQuota } = req.query;
  let list = MODELS;

  if (category) {
    list = list.filter(
      (m) => m.category.toLowerCase() === category.toLowerCase()
    );
  }
  if (hasFreeQuota === "true") {
    list = list.filter((m) => m.freeQuota);
  }

  res.json({
    total: list.length,
    models: list,
  });
});

app.get("/models/:id", (req, res) => {
  const model = getModelById(req.params.id);
  if (!model) {
    return res.status(404).json({ error: `Model '${req.params.id}' not found` });
  }
  res.json(model);
});

// ── Usage tracking endpoints ──────────────────────────────────────────────────
app.get("/usage", (req, res) => {
  const { modelId } = req.query;
  if (modelId) {
    res.json(getModelUsage(modelId));
  } else {
    res.json({
      totalModels: usageTracker.size,
      usage: getAllUsage(),
    });
  }
});

app.get("/usage/:modelId", (req, res) => {
  res.json(getModelUsage(req.params.modelId));
});

// ── Auth guard ────────────────────────────────────────────────────────────────
app.use((req, res, next) => {
  // Skip auth check for static files and health endpoints
  if (req.path === '/' || req.path === '/health' || req.path.startsWith('/models')) {
    return next();
  }
  
  if (!ALIBABA_API_KEY) {
    return res.status(500).json({
      error:
        "ALIBABA_API_KEY environment variable is not configured on this server.",
    });
  }
  next();
});

// ── Direct API handler for chat completions ───────────────────────────────────
app.post("/v1/chat/completions", async (req, res) => {
  const { model, messages, ...options } = req.body;

  if (!model) {
    return res.status(400).json({ error: "Model is required" });
  }

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array is required" });
  }

  const modelInfo = getModelById(model);
  if (!modelInfo) {
    console.warn(`⚠  Unknown model requested: ${model}`);
  } else {
    console.log(`✓ Model: ${modelInfo.id} (${modelInfo.category})`);
  }

  try {
    console.log(`➜ Calling Alibaba API for ${model}...`);

    const response = await fetch(`${ALIBABA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ALIBABA_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages,
        ...options,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      recordError(model);
      console.error(`❌ Alibaba API error: ${response.status}`, data);
      return res.status(response.status).json(data);
    }

    // Extract token usage from response
    const usage = data.usage || {};
    const inputTokens = usage.prompt_tokens || 0;
    const outputTokens = usage.completion_tokens || 0;

    // Update usage tracking
    updateUsage(model, inputTokens, outputTokens);

    console.log(
      `✓ Success: ${inputTokens + outputTokens} tokens (${inputTokens} in, ${outputTokens} out)`
    );

    res.json(data);
  } catch (error) {
    recordError(model);
    console.error("❌ Request error:", error.message);
    res.status(502).json({
      error: "Bad gateway",
      detail: error.message,
      message: "Failed to connect to Alibaba Cloud. Check your API key and network.",
    });
  }
});

// ── Direct API handler for embeddings ─────────────────────────────────────────
app.post("/v1/embeddings", async (req, res) => {
  const { model, input, ...options } = req.body;

  if (!model) {
    return res.status(400).json({ error: "Model is required" });
  }

  if (!input) {
    return res.status(400).json({ error: "Input is required" });
  }

  const modelInfo = getModelById(model);
  if (!modelInfo) {
    console.warn(`⚠  Unknown model requested: ${model}`);
  } else {
    console.log(`✓ Model: ${modelInfo.id} (${modelInfo.category})`);
  }

  try {
    console.log(`➜ Calling Alibaba API for embeddings (${model})...`);

    const response = await fetch(`${ALIBABA_BASE_URL}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ALIBABA_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        input,
        ...options,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      recordError(model);
      console.error(`❌ Alibaba API error: ${response.status}`, data);
      return res.status(response.status).json(data);
    }

    // Extract token usage from response
    const usage = data.usage || {};
    const inputTokens = usage.prompt_tokens || 0;

    // Update usage tracking
    updateUsage(model, inputTokens, 0);

    console.log(`✓ Success: ${inputTokens} tokens`);

    res.json(data);
  } catch (error) {
    recordError(model);
    console.error("❌ Request error:", error.message);
    res.status(502).json({
      error: "Bad gateway",
      detail: error.message,
      message: "Failed to connect to Alibaba Cloud. Check your API key and network.",
    });
  }
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀  Alibaba Cloud Model Studio Proxy`);
  console.log(`   Port     : ${PORT}`);
  console.log(`   Region   : US/China (dashscope.aliyuncs.com)`);
  console.log(`   Base URL : ${ALIBABA_BASE_URL}`);
  console.log(`   API key  : ${ALIBABA_API_KEY ? "✓ configured" : "✗ MISSING"}`);
  console.log(`\n   GET  /models              — full model catalogue`);
  console.log(`   GET  /models?hasFreeQuota=true — free-trial models only`);
  console.log(`   GET  /usage               — usage statistics for all models`);
  console.log(`   GET  /usage/:modelId      — usage for a specific model`);
  console.log(`   POST /v1/chat/completions  — direct API call with usage tracking`);
  console.log(`   POST /v1/embeddings        — direct API call with usage tracking`);
  console.log(`\n   🌐 UI available at http://localhost:${PORT}/\n`);
});

// Handle uncaught errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
