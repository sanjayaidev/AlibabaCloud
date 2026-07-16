// cloudflare.js
export function isCloudflareConfigured(cfCreds) {
  return !!(cfCreds && cfCreds.accountId && cfCreds.apiToken);
}

export function getCloudflareBaseUrl(accountId) {
  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai`;
}

export function getCloudflareHeaders(apiToken) {
  return { 'Authorization': `Bearer ${apiToken}` };
}

export const CLOUDFLARE_MODELS = {
  stt: ['@cf/openai/whisper', '@cf/openai/whisper-large-v3'],
  tts: ['@cf/deepgram/aura-1', '@cf/deepgram/aura-2-en'],
};

export const CLOUDFLARE_CATEGORY_META = {
  stt: { label: 'Speech-to-Text', icon: '🎤', color: 'cyan' },
  tts: { label: 'Text-to-Speech', icon: '🔊', color: 'orange' },
};

export function getAllCloudflareModels() {
  const all = [];
  for (const category of Object.keys(CLOUDFLARE_MODELS)) {
    for (const modelId of CLOUDFLARE_MODELS[category]) {
      all.push({ id: modelId, category, provider: 'cloudflare', ...CLOUDFLARE_CATEGORY_META[category] });
    }
  }
  return all;
}

export function getCloudflareModelById(id) {
  return getAllCloudflareModels().find((m) => m.id === id);
}