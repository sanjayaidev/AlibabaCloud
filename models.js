// models.js
// Catalogue of Alibaba Cloud Model Studio (DashScope) models available in the
// Singapore / International region — the only region that grants new-user
// free trial quota. Source: https://modelstudio.console.alibabacloud.com/ap-southeast-1
// and https://www.alibabacloud.com/help/en/model-studio/models (checked 2026-06-23).
//
// NOTE: Free quota is per-account, shared across all models that have it,
// valid for 90 days after first activating Model Studio in Singapore.
// Always double-check current quota status in the console — Alibaba updates
// model line-ups and quota terms periodically.

export const MODELS = [
  // ── General-purpose chat models (Qwen-Max family) ────────────────────────
  {
    id: "qwen3-max",
    name: "Qwen3-Max",
    category: "chat",
    apiType: "chat",
    description:
      "Flagship Qwen3 model for complex, multi-step tasks. Supports thinking and non-thinking modes, tool calling, and native search agents.",
    contextWindow: 262144,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen3-max-preview",
    name: "Qwen3-Max Preview",
    category: "chat",
    apiType: "chat",
    description: "Preview snapshot of Qwen3-Max with thinking mode.",
    contextWindow: 131072,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen3-Max free quota pool",
  },
  {
    id: "qwen-max",
    name: "Qwen-Max",
    category: "chat",
    apiType: "chat",
    description:
      "Highest-performing model in the original Qwen-Max line, excels at complex multi-step tasks.",
    contextWindow: 32768,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen-max-latest",
    name: "Qwen-Max (latest)",
    category: "chat",
    apiType: "chat",
    description: "Always points at the latest Qwen-Max snapshot.",
    contextWindow: 32768,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen-Max free quota pool",
  },

  // ── Balanced models (Qwen-Plus / Qwen3.5-Plus) ───────────────────────────
  {
    id: "qwen3.5-plus",
    name: "Qwen3.5-Plus",
    category: "chat",
    apiType: "chat",
    description:
      "Balances performance, speed, and cost. Text performance comparable to Qwen3-Max; also accepts image and video input.",
    contextWindow: 1000000,
    maxOutput: 65536,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen-plus",
    name: "Qwen-Plus",
    category: "chat",
    apiType: "chat",
    description:
      "Balanced inference quality, cost, and speed between Qwen-Max and Qwen-Flash. Supports thinking/non-thinking modes.",
    contextWindow: 1000000,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen-plus-latest",
    name: "Qwen-Plus (latest)",
    category: "chat",
    apiType: "chat",
    description: "Always points at the latest Qwen-Plus snapshot.",
    contextWindow: 1000000,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen-Plus free quota pool",
  },

  // ── Fast / cheap models (Qwen-Flash, Qwen-Turbo) ─────────────────────────
  {
    id: "qwen3.5-flash",
    name: "Qwen3.5-Flash",
    category: "chat",
    apiType: "chat",
    description:
      "Fastest, most cost-effective model in the Qwen3.5 series. Best for simple, high-volume tasks.",
    contextWindow: 1000000,
    maxOutput: 65536,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen-flash",
    name: "Qwen-Flash",
    category: "chat",
    apiType: "chat",
    description: "Fast, cost-effective general purpose Qwen3 model.",
    contextWindow: 1000000,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen3.5-Flash free quota pool",
  },
  {
    id: "qwen-turbo",
    name: "Qwen-Turbo",
    category: "chat",
    apiType: "chat",
    description:
      "No longer updated by Alibaba; kept for backward compatibility. Prefer Qwen-Flash for new projects.",
    contextWindow: 1000000,
    maxOutput: 16384,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen-turbo-latest",
    name: "Qwen-Turbo (latest)",
    category: "chat",
    apiType: "chat",
    description: "Always points at the latest Qwen-Turbo snapshot.",
    contextWindow: 1000000,
    maxOutput: 16384,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen-Turbo free quota pool",
  },

  // ── Reasoning model ───────────────────────────────────────────────────────
  {
    id: "qwq-plus",
    name: "QwQ-Plus",
    category: "reasoning",
    apiType: "chat",
    description:
      "Reasoning model trained with reinforcement learning on top of Qwen2.5. Strong on math, code, and general reasoning benchmarks.",
    contextWindow: 131072,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },

  // ── Vision-language (Qwen-VL) ─────────────────────────────────────────────
  {
    id: "qwen3-vl-plus",
    name: "Qwen3-VL-Plus",
    category: "vision",
    apiType: "chat",
    description:
      "Visual understanding model: OCR, image/video reasoning, GUI agent interaction, design-to-code.",
    contextWindow: 262144,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen3-vl-flash",
    name: "Qwen3-VL-Flash",
    category: "vision",
    apiType: "chat",
    description: "Faster, cheaper visual understanding model.",
    contextWindow: 262144,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen3-VL-Plus free quota pool",
  },
  {
    id: "qwen-vl-max",
    name: "Qwen-VL-Max",
    category: "vision",
    apiType: "chat",
    description:
      "Qwen2.5-VL series. Strong visual reasoning and instruction-following for complex tasks.",
    contextWindow: 131072,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen-vl-max-latest",
    name: "Qwen-VL-Max (latest)",
    category: "vision",
    apiType: "chat",
    description: "Always points at the latest Qwen-VL-Max snapshot.",
    contextWindow: 131072,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen-VL-Max free quota pool",
  },
  {
    id: "qwen-vl-plus",
    name: "Qwen-VL-Plus",
    category: "vision",
    apiType: "chat",
    description: "Lighter-weight Qwen2.5-VL visual understanding model.",
    contextWindow: 131072,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qvq-max",
    name: "QVQ-Max",
    category: "vision",
    apiType: "chat",
    description:
      "Visual reasoning model with chain-of-thought output. Strong on math, programming, and visual analysis tasks.",
    contextWindow: 131072,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qvq-max-latest",
    name: "QVQ-Max (latest)",
    category: "vision",
    apiType: "chat",
    description: "Always points at the latest QVQ-Max snapshot.",
    contextWindow: 131072,
    maxOutput: 8192,
    freeQuota: true,
    freeQuotaDetail: "Shares QVQ-Max free quota pool",
  },

  // ── Omni (text + image + audio + video) ──────────────────────────────────
  {
    id: "qwen3.5-omni-plus",
    name: "Qwen3.5-Omni-Plus",
    category: "omni",
    apiType: "chat",
    description:
      "Multimodal in (text/image/audio/video), text or speech out. Currently in preview — invocation itself is temporarily free.",
    contextWindow: 262144,
    maxOutput: 65536,
    freeQuota: true,
    freeQuotaDetail:
      "Preview: model invocation temporarily free (excl. tool calls); 1,000,000 tokens free quota across all modalities, 90 days",
  },
  {
    id: "qwen3.5-omni-flash",
    name: "Qwen3.5-Omni-Flash",
    category: "omni",
    apiType: "chat",
    description: "Faster, cheaper omni-modal model.",
    contextWindow: 262144,
    maxOutput: 65536,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen3.5-Omni-Plus free quota pool",
  },
  {
    id: "qwen3-omni-flash",
    name: "Qwen3-Omni-Flash",
    category: "omni",
    apiType: "chat",
    description: "Previous-generation omni-modal model, thinking + non-thinking modes.",
    contextWindow: 65536,
    maxOutput: 32768,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen3.5-Omni free quota pool",
  },
  {
    id: "qwen-omni-turbo",
    name: "Qwen-Omni-Turbo",
    category: "omni",
    apiType: "chat",
    description: "Original Qwen-Omni model: text, image, audio, video in; text or speech out.",
    contextWindow: 32768,
    maxOutput: 2048,
    freeQuota: true,
    freeQuotaDetail:
      "1,000,000 tokens (all modalities), valid 90 days after activation",
  },
  {
    id: "qwen-omni-turbo-latest",
    name: "Qwen-Omni-Turbo (latest)",
    category: "omni",
    apiType: "chat",
    description: "Always points at the latest Qwen-Omni-Turbo snapshot.",
    contextWindow: 32768,
    maxOutput: 2048,
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen-Omni-Turbo free quota pool",
  },

  // ── Realtime (streaming audio, used over websocket — not via this proxy's
  //     plain chat/completions route, listed here for catalogue completeness) ─
  {
    id: "qwen3-omni-flash-realtime",
    name: "Qwen3-Omni-Flash-Realtime",
    category: "realtime",
    apiType: "realtime-ws",
    description:
      "Streaming audio in/out with built-in voice-activity detection. Requires a realtime/websocket client, not plain chat/completions.",
    contextWindow: 65536,
    maxOutput: 16384,
    freeQuota: true,
    freeQuotaDetail:
      "1,000,000 tokens (any modality), valid 90 days after activation",
  },
  {
    id: "qwen-omni-turbo-realtime",
    name: "Qwen-Omni-Turbo-Realtime",
    category: "realtime",
    apiType: "realtime-ws",
    description:
      "Earlier-generation realtime omni model. Requires a realtime/websocket client.",
    contextWindow: 32768,
    maxOutput: 2048,
    freeQuota: true,
    freeQuotaDetail:
      "1,000,000 tokens (any modality), valid 90 days after activation",
  },

  // ── Code generation (Qwen-Coder) ─────────────────────────────────────────
  {
    id: "qwen3-coder-plus",
    name: "Qwen3-Coder-Plus",
    category: "coder",
    apiType: "chat",
    description:
      "Specialized for code generation, repo-level understanding, and tool calling. Best quality for highly complex coding tasks.",
    contextWindow: 1000000,
    maxOutput: 65536,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen3-coder-flash",
    name: "Qwen3-Coder-Flash",
    category: "coder",
    apiType: "chat",
    description: "Faster, cheaper coding model with context cache support.",
    contextWindow: 1000000,
    maxOutput: 65536,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },
  {
    id: "qwen3-coder-next",
    name: "Qwen3-Coder-Next",
    category: "coder",
    apiType: "chat",
    description:
      "Balances code quality, speed, and cost. Multi-turn tool calling, repo-level understanding. Recommended default for most coding tasks.",
    contextWindow: 1000000,
    maxOutput: 65536,
    freeQuota: true,
    freeQuotaDetail: "1,000,000 tokens, valid 90 days after activation",
  },

  // ── Image generation & editing (Qwen-Image / Wan / Z-Image) ───────────────
  // NOTE: these are NOT served via /compatible-mode/v1 chat/completions. They
  // use DashScope's native task API:
  //   POST https://dashscope-intl.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis   (text-to-image)
  //   POST https://dashscope-intl.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation (image editing / qwen-image-2.0 family)
  // Your proxy's current "^/v1" -> "/compatible-mode/v1" rewrite will NOT
  // reach these — they need a separate route added to index.js.
  {
    id: "qwen-image-2.0-pro",
    name: "Qwen-Image-2.0-Pro",
    category: "image",
    apiType: "dashscope-task",
    description:
      "Best-in-class Chinese/English text rendering in images, fine realistic textures, supports both generation and editing.",
    freeQuota: true,
    freeQuotaDetail:
      "New-user free quota applies (Singapore) — exact image count not published; check console Free Quota tab",
  },
  {
    id: "qwen-image-2.0",
    name: "Qwen-Image-2.0",
    category: "image",
    apiType: "dashscope-task",
    description: "Standard tier of the Qwen-Image-2.0 family; supports custom width/height.",
    freeQuota: true,
    freeQuotaDetail:
      "New-user free quota applies (Singapore) — exact image count not published; check console Free Quota tab",
  },
  {
    id: "qwen-image-plus",
    name: "Qwen-Image-Plus",
    category: "image",
    apiType: "dashscope-task",
    description: "Original Qwen-Image tier; supports synchronous and asynchronous calls.",
    freeQuota: true,
    freeQuotaDetail:
      "New-user free quota applies (Singapore) — exact image count not published; check console Free Quota tab",
  },
  {
    id: "qwen-image",
    name: "Qwen-Image",
    category: "image",
    apiType: "dashscope-task",
    description: "Base Qwen-Image text-to-image / editing model.",
    freeQuota: true,
    freeQuotaDetail:
      "New-user free quota applies (Singapore) — exact image count not published; check console Free Quota tab",
  },
  {
    id: "qwen-image-edit-plus",
    name: "Qwen-Image-Edit-Plus",
    category: "image",
    apiType: "dashscope-task",
    description:
      "Multi-image-in, multi-image-out editing: style transfer, text edits, object add/remove, multi-image fusion.",
    freeQuota: true,
    freeQuotaDetail:
      "New-user free quota applies (Singapore) — exact image count not published; check console Free Quota tab",
  },
  {
    id: "z-image",
    name: "Z-Image",
    category: "image",
    apiType: "dashscope-task",
    description:
      "Lightweight, fast text-to-image model. Bilingual (Chinese/English) text rendering, broad style range.",
    freeQuota: true,
    freeQuotaDetail:
      "New-user free quota applies (Singapore) — exact image count not published; check console Free Quota tab",
  },
  {
    id: "wan2.6-t2i",
    name: "Wan2.6 Text-to-Image",
    category: "image",
    apiType: "dashscope-task",
    description: "Wan series: realistic, photography-grade text-to-image generation.",
    freeQuota: true,
    freeQuotaDetail:
      "New-user free quota applies (Singapore) — exact image count not published; check console Free Quota tab",
  },

  // ── Speech synthesis / TTS (Qwen-TTS family) ─────────────────────────────
  // NOTE: served over DashScope's audio TTS endpoint (or websocket for the
  // realtime variants), not /compatible-mode/v1 — needs its own proxy route.
  {
    id: "qwen-tts",
    name: "Qwen-TTS",
    category: "audio-tts",
    apiType: "dashscope-task",
    description:
      "Text-to-speech with multiple expressive, human-like voices. Real-time and non-real-time modes.",
    freeQuota: true,
    freeQuotaDetail: "Free quota available in Singapore region for new users (check console)",
  },
  {
    id: "qwen3-tts",
    name: "Qwen3-TTS",
    category: "audio-tts",
    apiType: "dashscope-task",
    description:
      "Newer TTS generation: voice design from a text description, 3-second voice cloning, 9 premium timbres, 10 languages.",
    freeQuota: true,
    freeQuotaDetail:
      "Voice cloning: 1,000 free creations in first 90 days. Voice design: 10 free designs in first 90 days.",
  },
  {
    id: "qwen3-tts-realtime",
    name: "Qwen3-TTS-Realtime",
    category: "audio-tts",
    apiType: "realtime-ws",
    description: "Streaming speech synthesis over WebSocket.",
    freeQuota: true,
    freeQuotaDetail: "Shares Qwen3-TTS free quota pool",
  },

  // ── Speech recognition / ASR ──────────────────────────────────────────────
  {
    id: "qwen3-asr-flash",
    name: "Qwen3-ASR-Flash",
    category: "audio-asr",
    apiType: "dashscope-task",
    description:
      "Speech-to-text for short audio (up to ~5 min). Multilingual recognition with language identification.",
    freeQuota: true,
    freeQuotaDetail: "Free quota available in Singapore region for new users (check console)",
  },
  {
    id: "qwen3-asr-flash-filetrans",
    name: "Qwen3-ASR-Flash-Filetrans",
    category: "audio-asr",
    apiType: "dashscope-task",
    description:
      "File-transcription variant for long audio (up to 12 hours / 2GB). Async submit + poll workflow.",
    freeQuota: true,
    freeQuotaDetail: "Free quota available in Singapore region for new users (check console)",
  },
  {
    id: "qwen3-asr-flash-realtime",
    name: "Qwen3-ASR-Flash-Realtime",
    category: "audio-asr",
    apiType: "realtime-ws",
    description:
      "Streaming speech-to-text over WebSocket. Ideal for live captioning, voice assistants, meeting transcription.",
    freeQuota: true,
    freeQuotaDetail: "Free quota available in Singapore region for new users (check console)",
  },
  {
    id: "fun-asr",
    name: "Fun-ASR",
    category: "audio-asr",
    apiType: "dashscope-task",
    description: "Enterprise-grade speech recognition model from Tongyi FunAudio.",
    freeQuota: true,
    freeQuotaDetail: "Free quota available in Singapore region for new users (check console)",
  },

  // ── Embeddings ────────────────────────────────────────────────────────────
  {
    id: "text-embedding-v4",
    name: "Text-Embedding-V4",
    category: "embedding",
    apiType: "embedding",
    description:
      "Highest-performing text embedding model; supports task instructions, sparse vectors, and configurable output dimensions.",
    contextWindow: 8192,
    maxOutput: null,
    freeQuota: false,
    freeQuotaDetail:
      "No confirmed new-user free quota as of last check — verify in console under Free Quota page",
  },
  {
    id: "text-embedding-v3",
    name: "Text-Embedding-V3",
    category: "embedding",
    apiType: "embedding",
    description: "Previous-generation general-purpose text embedding model.",
    contextWindow: 8192,
    maxOutput: null,
    freeQuota: false,
    freeQuotaDetail:
      "No confirmed new-user free quota as of last check — verify in console under Free Quota page",
  },
];

/**
 * Look up a model by id (case-insensitive). Returns undefined if not found.
 */
export function getModelById(id) {
  if (!id) return undefined;
  const needle = String(id).toLowerCase();
  return MODELS.find((m) => m.id.toLowerCase() === needle);
}
