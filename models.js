// models.js
// Verified working models in Singapore region
// Based on retest results - 96 working models total (79 LLM + 15 Vision + 8 Multi-modal + 2 Embedding)

export const MODELS = {
  // ── LLM Models (79 working) ──────────────────────────────────────────────
  llm: [
    'qwen3.5-122b-a10b',
    'qwen3.7-plus',
    'qwen3-vl-235b-a22b-thinking',
    'qwen-plus-2025-07-28',
    'qwen3-max',
    'qwen3.5-plus-2026-02-15',
    'qwen-max',
    'qwen-mt-flash',
    'qwen3-vl-30b-a3b-thinking',
    'qwen3-235b-a22b-thinking-2507',
    'qwen3.7-max-2026-06-08',
    'glm-5.1',
    'qwen3.7-max-preview',
    'qwen3.6-plus',
    'qwen3.6-max-preview',
    'qwen3-32b',
    'qwen3.5-397b-a17b',
    'qwen3-vl-plus-2025-09-23',
    'qwen3.6-flash',
    'qwen-vl-plus',
    'deepseek-v3.2',
    'qwen3-coder-next',
    'qwen3.5-flash',
    'qwen3.5-35b-a3b',
    'deepseek-v4-flash',
    'qwen3-30b-a3b-thinking-2507',
    'qwen3-coder-plus-2025-09-23',
    'qwen-plus-latest',
    'qwen3-coder-480b-a35b-instruct',
    'qwen3-max-2026-01-23',
    'qwen3-vl-8b-thinking',
    'qwen3-coder-plus',
    'qwen-plus-2025-09-11',
    'qwen3-vl-flash-2026-01-22',
    'qwen3-max-preview',
    'qwen3.5-flash-2026-02-23',
    'qwen3-vl-flash-2025-10-15',
    'qwen-vl-max',
    'qwen3.7-max-2026-05-20',
    'qwen3-vl-30b-a3b-instruct',
    'qwen3.7-plus-2026-05-26',
    'qwen3-coder-30b-a3b-instruct',
    'qwen3-vl-235b-a22b-instruct',
    'qwen3-8b',
    'qwen3.6-27b',
    'qwen3-235b-a22b',
    'qwen-plus',
    'qwen-turbo',
    'qwen-mt-lite',
    'qwen3.6-flash-2026-04-16',
    'qwen3-coder-flash',
    'qwen3-vl-plus',
    'qwen3-next-80b-a3b-thinking',
    'qwen3.5-27b',
    'qwen3.7-max-2026-05-17',
    'qwen3-30b-a3b',
    'qwen-mt-plus',
    'qwen3-vl-flash',
    'qwen3-vl-8b-instruct',
    'qwen3-max-2025-09-23',
    'qwen-plus-character',
    'qwen3-coder-flash-2025-07-28',
    'deepseek-v4-pro',
    'qwen-flash-character',
    'qwen3-vl-plus-2025-12-19',
    'qwen-plus-2025-04-28',
    'qwen-mt-turbo',
    'qwen3-30b-a3b-instruct-2507',
    'qwen3.5-plus',
    'qwen-flash',
    'qwen-flash-2025-07-28',
    'qwen3.6-35b-a3b',
    'qwen3-235b-a22b-instruct-2507',
    'qwq-plus',
    'qwen3.6-plus-2026-04-02',
    'qwen3-coder-plus-2025-07-22',
    'qwen3.5-plus-2026-04-20',
    'qwen3.7-max',
    'qwen3-next-80b-a3b-instruct',
    'qwen3-14b',  // Now working with enable_thinking: false
  ],

  // ── Vision Models (15 working) ──────────────────────────────────────────
  vision: [
    // Qwen-Image series (synchronous)
    'qwen-image',
    'qwen-image-2.0',
    'qwen-image-2.0-2026-03-03',
    'qwen-image-2.0-pro',
    'qwen-image-2.0-pro-2026-03-03',
    'qwen-image-2.0-pro-2026-04-22',
    'qwen-image-max',
    'qwen-image-max-2025-12-30',
    'qwen-image-plus',
    'qwen-image-plus-2026-01-09',
    
    // Wan series (text-to-image)
    'z-image-turbo',
    'wan2.7-image-pro',
    'wan2.7-image',
    'wan2.6-t2i',
    // Note: wan2.5-t2i-preview, wan2.1-t2i-turbo, wan2.1-t2i-plus,
    // wan2.2-t2i-flash, wan2.2-t2i-plus showed "url error" in v2 test
    // but were working in v1. Will retest with proper endpoints.
  ],

  // ── Multi-modal Models (8 working) ──────────────────────────────────────
  multimodal: [
    'qwen3.5-omni-plus-2026-03-15',
    'qwen3.5-omni-plus',
    'qwen3-omni-flash',
    'qwen-omni-turbo',
    'qwen2.5-omni-7b',
    'qwen3.5-omni-flash',
    'qwen3.5-omni-flash-2026-03-15',
    'qwen3-omni-flash-2025-09-15',
  ],

  // ── Embedding Models (2 working) ─────────────────────────────────────────
  embedding: [
    'text-embedding-v3',
    'text-embedding-v4',
    'qwen3-rerank',  // Now working via native rerank endpoint
  ],
};

// Category metadata
export const CATEGORY_META = {
  llm: { label: 'LLM', icon: '💬', color: 'blue' },
  vision: { label: 'Vision', icon: '🎨', color: 'pink' },
  multimodal: { label: 'Multi-modal', icon: '🌐', color: 'purple' },
  embedding: { label: 'Embedding', icon: '📊', color: 'gray' },
};

// Region configuration
export const REGIONS = {
  singapore: {
    id: 'singapore',
    name: 'Singapore',
    workspaceId: process.env.ALIBABA_WORKSPACE_ID || 'ws-ih89m767ocaxso5r',
    baseUrl: `https://${process.env.ALIBABA_WORKSPACE_ID || 'ws-ih89m767ocaxso5r'}.ap-southeast-1.maas.aliyuncs.com`,
    description: 'Asia-Pacific region with full model support',
  },
};

export function getModelsByCategory(category) {
  return MODELS[category] || [];
}

export function getAllModels() {
  const all = [];
  for (const category of Object.keys(MODELS)) {
    for (const modelId of MODELS[category]) {
      all.push({
        id: modelId,
        category: category,
        ...CATEGORY_META[category],
      });
    }
  }
  return all;
}

export function getModelById(id) {
  const all = getAllModels();
  const needle = String(id).toLowerCase();
  return all.find((m) => m.id.toLowerCase() === needle);
}

export function getBaseUrl() {
  return REGIONS.singapore.baseUrl;
}

export function getWorkspaceId() {
  return REGIONS.singapore.workspaceId;
}
