// cloudflare.js - Cloudflare Workers AI integration for STT and TTS
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env file
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

export const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
export const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;

export function isCloudflareConfigured() {
  return !!(CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_API_TOKEN);
}

export function getCloudflareBaseUrl() {
  return `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai`;
}

export function getCloudflareHeaders() {
  return {
    'Authorization': `Bearer ${CLOUDFLARE_API_TOKEN}`,
  };
}

// Cloudflare AI models
export const CLOUDFLARE_MODELS = {
  stt: [
    '@cf/openai/whisper',
    '@cf/openai/whisper-large-v3',
  ],
  tts: [
    '@cf/deepgram/aura-1',
    '@cf/deepgram/aura-2-en',
  ],
};

export const CLOUDFLARE_CATEGORY_META = {
  stt: { label: 'Speech-to-Text', icon: '🎤', color: 'cyan' },
  tts: { label: 'Text-to-Speech', icon: '🔊', color: 'orange' },
};

export function getAllCloudflareModels() {
  const all = [];
  for (const category of Object.keys(CLOUDFLARE_MODELS)) {
    for (const modelId of CLOUDFLARE_MODELS[category]) {
      all.push({
        id: modelId,
        category: category,
        provider: 'cloudflare',
        ...CLOUDFLARE_CATEGORY_META[category],
      });
    }
  }
  return all;
}

export function getCloudflareModelById(id) {
  const all = getAllCloudflareModels();
  return all.find((m) => m.id === id);
}
