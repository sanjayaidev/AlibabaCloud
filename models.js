// models.js
// Verified models available in US (Virginia) region as of 2026-06-23
// Source: https://modelstudio.console.alibabacloud.com/us-east-1

export const MODELS = [
  // ── Chat Models (Compatible Mode) ──────────────────────────────────
  {
    id: "qwen3-max",
    name: "Qwen3-Max",
    category: "chat",
    description: "Flagship Qwen3 model for complex multi-step tasks",
    contextWindow: 262144,
    maxOutput: 32768,
  },
  {
    id: "qwen3-plus",
    name: "Qwen3-Plus",
    category: "chat",
    description: "Balanced performance, speed, and cost",
    contextWindow: 1000000,
    maxOutput: 65536,
  },
  {
    id: "qwen3-flash",
    name: "Qwen3-Flash",
    category: "chat",
    description: "Fastest, most cost-effective for simple tasks",
    contextWindow: 1000000,
    maxOutput: 65536,
  },
  {
    id: "qwen-max",
    name: "Qwen-Max",
    category: "chat",
    description: "High-performing original Qwen-Max model",
    contextWindow: 32768,
    maxOutput: 8192,
  },
  
  // ── Vision Models ──────────────────────────────────────────────────
  {
    id: "qwen3-vl-plus",
    name: "Qwen3-VL-Plus",
    category: "vision",
    description: "Visual understanding with OCR and image/video reasoning",
    contextWindow: 262144,
    maxOutput: 32768,
  },
  {
    id: "qwen3-vl-flash",
    name: "Qwen3-VL-Flash",
    category: "vision",
    description: "Faster, cheaper visual understanding",
    contextWindow: 262144,
    maxOutput: 32768,
  },
  {
    id: "qwen-vl-max",
    name: "Qwen-VL-Max",
    category: "vision",
    description: "Qwen2.5-VL series visual reasoning",
    contextWindow: 131072,
    maxOutput: 8192,
  },

  // ── Omni Models ────────────────────────────────────────────────────
  {
    id: "qwen3-omni-flash",
    name: "Qwen3-Omni-Flash",
    category: "omni",
    description: "Multimodal (text/image/audio/video) in/out",
    contextWindow: 65536,
    maxOutput: 32768,
  },

  // ── Code Models ────────────────────────────────────────────────────
  {
    id: "qwen3-coder-plus",
    name: "Qwen3-Coder-Plus",
    category: "coder",
    description: "Specialized for complex code generation",
    contextWindow: 1000000,
    maxOutput: 65536,
  },
  {
    id: "qwen3-coder-flash",
    name: "Qwen3-Coder-Flash",
    category: "coder",
    description: "Fast, cheaper coding model",
    contextWindow: 1000000,
    maxOutput: 65536,
  },

  // ── Image Generation (DashScope Task API) ──────────────────────────
  {
    id: "wan2.5-t2i-preview",
    name: "Wan2.5 Text-to-Image Preview",
    category: "image",
    description: "Text-to-image generation - preview version",
  },
  {
    id: "wan2.6-t2i",
    name: "Wan2.6 Text-to-Image",
    category: "image",
    description: "Photography-grade image generation",
  },
  {
    id: "qwen-image-2.0",
    name: "Qwen-Image-2.0",
    category: "image",
    description: "Text-to-image with excellent text rendering",
  },

  // ── Video Generation ────────────────────────────────────────────────
  {
    id: "wan2.5-t2v-preview",
    name: "Wan2.5 Text-to-Video Preview",
    category: "video",
    description: "Text-to-video generation - preview version",
  },
  {
    id: "wan2.6-t2v",
    name: "Wan2.6 Text-to-Video",
    category: "video",
    description: "High-quality text-to-video generation",
  },

  // ── Speech / Audio ──────────────────────────────────────────────────
  {
    id: "qwen3-tts",
    name: "Qwen3-TTS",
    category: "tts",
    description: "Text-to-speech with multiple voices and languages",
  },
  {
    id: "qwen3-asr-flash",
    name: "Qwen3-ASR-Flash",
    category: "asr",
    description: "Speech-to-text for short audio",
  },

  // ── Embedding Models ───────────────────────────────────────────────
  {
    id: "text-embedding-v4",
    name: "Text Embedding v4",
    category: "embed",
    description: "High-quality text embeddings for RAG and search",
    contextWindow: 8192,
  },
  {
    id: "text-embedding-v3",
    name: "Text Embedding v3",
    category: "embed",
    description: "Standard text embeddings",
    contextWindow: 8192,
  },

  // ── Reasoning Models ───────────────────────────────────────────────
  {
    id: "qwq-plus",
    name: "QwQ-Plus",
    category: "reasoning",
    description: "Reasoning model with chain-of-thought",
    contextWindow: 131072,
    maxOutput: 8192,
  },
];

export function getModelById(id) {
  if (!id) return undefined;
  const needle = String(id).toLowerCase();
  return MODELS.find((m) => m.id.toLowerCase() === needle);
}
