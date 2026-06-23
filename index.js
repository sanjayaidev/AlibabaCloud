import express from "express";
import cors from "cors";
import { createProxyMiddleware } from "http-proxy-middleware";
import { MODELS, getModelById } from "./models.js";

const app = express();
const PORT = process.env.PORT || 3000;
const ALIBABA_API_KEY = process.env.ALIBABA_API_KEY;
const ALIBABA_BASE_URL =
  process.env.ALIBABA_BASE_URL ||
  "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
app.use(express.static("public"));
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

// ── Health / info ─────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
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

// ── Auth guard ────────────────────────────────────────────────────────────────
app.use((req, res, next) => {
  if (!ALIBABA_API_KEY) {
    return res.status(500).json({
      error:
        "ALIBABA_API_KEY environment variable is not configured on this server.",
    });
  }
  next();
});

// ── Proxy to Alibaba Cloud ────────────────────────────────────────────────────
const proxyOptions = {
  target: ALIBABA_BASE_URL.replace(/\/compatible-mode\/v1\/?$/, ""),
  changeOrigin: true,
  pathRewrite: {
    "^/v1": "/compatible-mode/v1",
  },
  on: {
    proxyReq: (proxyReq, req) => {
      // Inject the server-side API key so clients never need to send their own
      proxyReq.setHeader("Authorization", `Bearer ${ALIBABA_API_KEY}`);

      // Validate the model if it's a chat/completions request
      if (req.body?.model) {
        const model = getModelById(req.body.model);
        if (!model) {
          console.warn(`⚠  Unknown model requested: ${req.body.model}`);
        }
      }
    },
    error: (err, req, res) => {
      console.error("Proxy error:", err.message);
      res.status(502).json({ error: "Bad gateway", detail: err.message });
    },
  },
};

app.use("/v1", createProxyMiddleware(proxyOptions));

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀  Alibaba Cloud Model Studio Proxy`);
  console.log(`   Port     : ${PORT}`);
  console.log(`   Region   : ap-southeast-1 (Singapore)`);
  console.log(`   Base URL : ${ALIBABA_BASE_URL}`);
  console.log(`   API key  : ${ALIBABA_API_KEY ? "✓ configured" : "✗ MISSING"}`);
  console.log(`\n   GET  /models              — full model catalogue`);
  console.log(`   GET  /models?hasFreeQuota=true — free-trial models only`);
  console.log(`   POST /v1/chat/completions  — proxied to Alibaba Cloud`);
  console.log(`   POST /v1/embeddings        — proxied to Alibaba Cloud\n`);
});
