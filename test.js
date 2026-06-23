// test.js
// Model tester for Alibaba Cloud Model Studio
// Tests all models across US and Singapore regions

import fetch from 'node-fetch';
import fs from 'fs';

// ── Configuration ──────────────────────────────────────────────────────────
// Your API keys - replace with actual keys or use environment variables
const API_KEYS = {
  us: process.env.ALIBABA_API_KEY_US || 'sk-us-xxxxxxxxxxxxxxxx',
  singapore: process.env.ALIBABA_API_KEY_SINGAPORE || 'sk-sg-yyyyyyyyyyyyyyyyyyyy',
};

// Workspace ID for Singapore
const WORKSPACE_ID = 'ws-ih89m767ocaxso5r';

// Region base URLs (these already include /compatible-mode/v1 for chat/embedding)
const BASE_URLS = {
  us: 'https://dashscope-us.aliyuncs.com',
  singapore: `https://${WORKSPACE_ID}.ap-southeast-1.maas.aliyuncs.com`,
};

// ── All Models from Your List ──────────────────────────────────────────────
const ALL_MODELS = {
  // LLM Models
  llm: [
    'qwen-vl-ocr-2025-11-20',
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
    'wan2.2-kf2v-flash',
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
    'qvq-max',
    'qwen3-vl-plus',
    'qwen3-next-80b-a3b-thinking',
    'qwen3.5-27b',
    'qwen3.7-max-2026-05-17',
    'qwen3-30b-a3b',
    'qwen-mt-plus',
    'qwen3-vl-flash',
    'qwen3-14b',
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
    'qwen-plus-2025-07-14',
    'qwen3-235b-a22b-instruct-2507',
    'qwq-plus',
    'qwen3.6-plus-2026-04-02',
    'qwen3-coder-plus-2025-07-22',
    'qwen3.5-plus-2026-04-20',
    'qwen3.7-max',
    'qwen-vl-ocr',
    'qwen3-next-80b-a3b-instruct',
  ],
  
  // Vision Models
  vision: [
    'wan2.1-vace-plus',
    'wan2.7-videoedit',
    'wan2.1-kf2v-plus',
    'qwen-image-edit-plus',
    'happyhorse-1.1-i2v',
    'qwen-image-edit-plus-2025-10-30',
    'wan2.7-i2v',
    'wan2.6-image',
    'wan2.6-t2v',
    'qwen-image-edit',
    'qwen-image',
    'wan2.2-t2v-plus',
    'qwen-image-2.0',
    'wan2.7-t2v',
    'z-image-turbo',
    'qwen-image-max-2025-12-30',
    'wan2.7-r2v',
    'wan2.2-animate-move',
    'qwen-image-edit-max-2026-01-16',
    'wan2.6-i2v',
    'wan2.5-t2v-preview',
    'wan2.1-t2v-plus',
    'happyhorse-1.0-t2v',
    'happyhorse-1.0-r2v',
    'wan2.5-t2i-preview',
    'wan2.1-i2v-turbo',
    'wan2.1-t2v-turbo',
    'wan2.1-t2i-turbo',
    'happyhorse-1.0-video-edit',
    'happyhorse-1.1-r2v',
    'wan2.7-i2v-2026-04-25',
    'happyhorse-1.1-t2v',
    'wan2.5-i2v-preview',
    'wan2.2-t2i-flash',
    'wan2.2-i2v-plus',
    'wan2.2-t2i-plus',
    'wan2.2-i2v-flash',
    'qwen-image-2.0-2026-03-03',
    'qwen-image-edit-max',
    'qwen-image-max',
    'qwen-image-2.0-pro-2026-03-03',
    'wan2.5-i2i-preview',
    'qwen-image-plus',
    'qwen-image-2.0-pro',
    'qwen-image-plus-2026-01-09',
    'wan2.1-i2v-plus',
    'wan2.7-image-pro',
    'wan2.6-r2v',
    'wan2.1-t2i-plus',
    'wan2.2-animate-mix',
    'wan2.6-t2i',
    'qwen-image-2.0-pro-2026-04-22',
    'wan2.6-i2v-flash',
    'wan2.7-t2v-2026-04-25',
    'qwen-image-edit-plus-2025-12-15',
    'wan2.6-r2v-flash',
    'happyhorse-1.0-i2v',
    'wan2.7-image',
  ],
  
  // Multi-modal Models
  multimodal: [
    'qwen3.5-omni-plus-2026-03-15',
    'qwen3-omni-flash-realtime-2025-09-15',
    'qwen3-omni-flash-realtime',
    'qwen-omni-turbo-realtime-2025-05-08',
    'qwen3.5-omni-flash-realtime-2026-03-15',
    'qwen3.5-omni-plus',
    'qwen3-omni-flash',
    'qwen-omni-turbo-realtime',
    'qwen-omni-turbo',
    'qwen2.5-omni-7b',
    'qwen3.5-omni-plus-realtime',
    'qwen-omni-turbo-2025-03-26',
    'qwen3.5-omni-flash',
    'qwen3.5-omni-flash-realtime',
    'qwen3.5-omni-plus-realtime-2026-03-15',
    'qwen3.5-omni-flash-2026-03-15',
    'qwen3-omni-flash-2025-09-15',
  ],
  
  // Audio Models
  audio: [
    'qwen3-asr-flash-2025-09-08',
    'qwen3-omni-30b-a3b-captioner',
    'qwen3-tts-vd-2026-01-26',
    'qwen3-tts-vc-realtime-2026-01-15',
    'cosyvoice-v3-flash',
    'qwen3-tts-flash-realtime',
    'fun-asr-2025-08-25',
    'fun-asr-mtl',
    'fun-asr-realtime-2025-11-07',
    'qwen3-tts-flash-2025-09-18',
    'qwen3-tts-flash',
    'qwen3-tts-flash-realtime-2025-09-18',
    'qwen3-asr-flash-realtime-2026-02-10',
    'qwen3-livetranslate-flash-realtime-2025-09-22',
    'qwen3-tts-vc-2026-01-22',
    'qwen3-tts-instruct-flash-2026-01-26',
    'fun-asr-2025-11-07',
    'qwen3-tts-flash-2025-11-27',
    'qwen3-asr-flash-realtime-2025-10-27',
    'qwen3-asr-flash-realtime',
    'qwen3-tts-vd-realtime-2025-12-16',
    'cosyvoice-v3-plus',
    'qwen3-tts-instruct-flash-realtime-2026-01-22',
    'qwen3-asr-flash-2026-02-10',
    'qwen3-tts-instruct-flash',
    'qwen3-tts-instruct-flash-realtime',
    'fun-asr-mtl-2025-08-25',
    'fun-asr-realtime',
    'qwen3-tts-vd-realtime-2026-01-15',
    'qwen3-asr-flash-filetrans',
    'qwen3-asr-flash-filetrans-2025-11-17',
    'qwen3-livetranslate-flash-realtime',
    'qwen3-tts-flash-realtime-2025-11-27',
    'qwen3.5-livetranslate-flash-realtime-2026-05-19',
    'fun-asr',
    'qwen3.5-livetranslate-flash-realtime',
    'qwen3-asr-flash',
    'fun-asr-flash-2026-06-15',
    'qwen-voice-design',
  ],
  
  // Embedding Models
  embedding: [
    'tongyi-embedding-vision-flash',
    'qwen3-rerank',
    'tongyi-embedding-vision-plus',
    'text-embedding-v3',
    'text-embedding-v4',
  ],
};

// ── Test Functions ──────────────────────────────────────────────────────────

// Test Chat/LLM models using /compatible-mode/v1/chat/completions
async function testChatModel(region, modelId, apiKey) {
  const baseUrl = BASE_URLS[region];
  // Base URL already includes /compatible-mode/v1
  const url = `${baseUrl}/compatible-mode/v1/chat/completions`;
  
  const payload = {
    model: modelId,
    messages: [
      { role: 'user', content: 'Say "Hello" in one word.' }
    ],
    max_tokens: 10,
  };
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.choices && data.choices.length > 0) {
      return { 
        success: true, 
        message: data.choices[0].message.content.substring(0, 50),
        status: response.status 
      };
    } else {
      return { 
        success: false, 
        error: data.error?.message || data.message || 'Unknown error',
        status: response.status 
      };
    }
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// Test Embedding models using /compatible-mode/v1/embeddings
async function testEmbeddingModel(region, modelId, apiKey) {
  const baseUrl = BASE_URLS[region];
  const url = `${baseUrl}/compatible-mode/v1/embeddings`;
  
  const payload = {
    model: modelId,
    input: 'Hello world',
  };
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.data && data.data.length > 0) {
      return { 
        success: true, 
        message: `Embedding vector length: ${data.data[0].embedding.length}`,
        status: response.status 
      };
    } else {
      return { 
        success: false, 
        error: data.error?.message || data.message || 'Unknown error',
        status: response.status 
      };
    }
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// Test Vision models using /api/v1/services/aigc/text2image/image-synthesis
async function testVisionModel(region, modelId, apiKey) {
  const baseUrl = BASE_URLS[region];
  const url = `${baseUrl}/api/v1/services/aigc/text2image/image-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: 'A simple red apple on a white table'
    },
    parameters: {
      size: '512*512',
      n: 1
    }
  };
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable',
      },
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.output && data.output.task_id) {
      return { 
        success: true, 
        message: `Task created: ${data.output.task_id}`,
        status: response.status 
      };
    } else {
      return { 
        success: false, 
        error: data.error?.message || data.message || 'Unknown error',
        status: response.status 
      };
    }
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// Test Audio ASR models using /api/v1/services/audio/asr/transcription
async function testAudioASR(region, modelId, apiKey) {
  const baseUrl = BASE_URLS[region];
  const url = `${baseUrl}/api/v1/services/audio/asr/transcription`;
  
  // Create a small silent audio file (1 second of silence in base64)
  // This is a minimal valid WAV file header (44 bytes) with 1 second of silence at 8kHz
  const silenceWav = Buffer.from([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
    0x66, 0x6D, 0x74, 0x20, 0x10, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00,
    0x40, 0x1F, 0x00, 0x00, 0x40, 0x1F, 0x00, 0x00, 0x01, 0x00, 0x08, 0x00,
    0x64, 0x61, 0x74, 0x61, 0x00, 0x00, 0x00, 0x00
  ]);
  
  try {
    const formData = new FormData();
    formData.append('model', modelId);
    formData.append('file', new Blob([silenceWav]), 'silence.wav');
    formData.append('language', 'auto');
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });
    
    const data = await response.json();
    
    if (response.ok) {
      return { 
        success: true, 
        message: 'ASR request accepted',
        status: response.status 
      };
    } else {
      return { 
        success: false, 
        error: data.error?.message || data.message || 'Unknown error',
        status: response.status 
      };
    }
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// Test Audio TTS models using /api/v1/services/audio/tts/call
async function testAudioTTS(region, modelId, apiKey) {
  const baseUrl = BASE_URLS[region];
  const url = `${baseUrl}/api/v1/services/audio/tts/call`;
  
  const payload = {
    model: modelId,
    input: {
      text: 'Hello, this is a test.'
    },
    parameters: {
      voice: 'longhua',
      speed: 1.0,
      format: 'mp3'
    }
  };
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    if (response.ok) {
      return { 
        success: true, 
        message: 'TTS request accepted',
        status: response.status 
      };
    } else {
      const data = await response.json();
      return { 
        success: false, 
        error: data.error?.message || data.message || 'Unknown error',
        status: response.status 
      };
    }
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── Main Test Runner ──────────────────────────────────────────────────────

async function runTests() {
  console.log('\n🚀 Starting Model Tests Across Regions\n');
  console.log('=' .repeat(80));
  
  const results = {
    us: { 
      working: [], 
      failed: [], 
      total: 0, 
      tested: 0,
      llm: { working: [], failed: [] },
      vision: { working: [], failed: [] },
      multimodal: { working: [], failed: [] },
      audio: { working: [], failed: [] },
      embedding: { working: [], failed: [] },
    },
    singapore: { 
      working: [], 
      failed: [], 
      total: 0, 
      tested: 0,
      llm: { working: [], failed: [] },
      vision: { working: [], failed: [] },
      multimodal: { working: [], failed: [] },
      audio: { working: [], failed: [] },
      embedding: { working: [], failed: [] },
    },
  };
  
  const allModels = [
    ...ALL_MODELS.llm.map(m => ({ id: m, category: 'llm' })),
    ...ALL_MODELS.vision.map(m => ({ id: m, category: 'vision' })),
    ...ALL_MODELS.multimodal.map(m => ({ id: m, category: 'multimodal' })),
    ...ALL_MODELS.audio.map(m => ({ id: m, category: 'audio' })),
    ...ALL_MODELS.embedding.map(m => ({ id: m, category: 'embedding' })),
  ];
  
  // Test each region
  for (const region of ['us', 'singapore']) {
    console.log(`\n📡 Testing Region: ${region.toUpperCase()}`);
    console.log('-'.repeat(80));
    
    const apiKey = API_KEYS[region];
    if (!apiKey || apiKey.includes('xxxxxxxx') || apiKey.includes('yyyyyy')) {
      console.log(`⚠️  API key for ${region} not configured. Skipping...`);
      continue;
    }
    
    const regionResults = results[region];
    regionResults.total = allModels.length;
    
    let testCount = 0;
    for (const model of allModels) {
      testCount++;
      const modelId = model.id;
      const category = model.category;
      const categoryResults = regionResults[category];
      
      process.stdout.write(`  [${testCount}/${allModels.length}] Testing: ${modelId}... `);
      
      let testResult;
      
      // Choose test function based on category
      if (category === 'embedding') {
        testResult = await testEmbeddingModel(region, modelId, apiKey);
      } else if (category === 'vision') {
        testResult = await testVisionModel(region, modelId, apiKey);
      } else if (category === 'audio') {
        // Try ASR first, fallback to TTS
        testResult = await testAudioASR(region, modelId, apiKey);
        if (!testResult.success && testResult.status === 404) {
          testResult = await testAudioTTS(region, modelId, apiKey);
        }
      } else {
        // LLM and Multimodal use chat endpoint
        testResult = await testChatModel(region, modelId, apiKey);
      }
      
      regionResults.tested++;
      
      if (testResult.success) {
        console.log(`✅ WORKING - ${testResult.message}`);
        regionResults.working.push({ id: modelId, category, message: testResult.message });
        categoryResults.working.push({ id: modelId, message: testResult.message });
      } else {
        console.log(`❌ FAILED - ${testResult.error} (Status: ${testResult.status})`);
        regionResults.failed.push({ id: modelId, category, error: testResult.error, status: testResult.status });
        categoryResults.failed.push({ id: modelId, error: testResult.error, status: testResult.status });
      }
    }
    
    console.log(`\n📊 ${region.toUpperCase()} Summary:`);
    console.log(`   Total Models: ${regionResults.total}`);
    console.log(`   Tested: ${regionResults.tested}`);
    console.log(`   ✅ Working: ${regionResults.working.length}`);
    console.log(`   ❌ Failed: ${regionResults.failed.length}`);
    console.log(`   Success Rate: ${((regionResults.working.length / regionResults.tested) * 100).toFixed(1)}%`);
  }
  
  // ── Generate Report ──────────────────────────────────────────────────────
  
  let report = '';
  report += '='.repeat(80) + '\n';
  report += 'ALIBABA CLOUD MODEL STUDIO - MODEL TEST REPORT\n';
  report += `Generated: ${new Date().toISOString()}\n`;
  report += '='.repeat(80) + '\n\n';
  
  // Overall Summary
  report += '📊 OVERALL SUMMARY\n';
  report += '-'.repeat(40) + '\n';
  
  for (const region of ['us', 'singapore']) {
    const r = results[region];
    report += `\n${region.toUpperCase()} Region:\n`;
    report += `  Total Models: ${r.total}\n`;
    report += `  Tested: ${r.tested}\n`;
    report += `  ✅ Working: ${r.working.length}\n`;
    report += `  ❌ Failed: ${r.failed.length}\n`;
    report += `  Success Rate: ${((r.working.length / r.tested) * 100).toFixed(1)}%\n`;
  }
  
  // Working Models by Region
  report += '\n\n✅ WORKING MODELS BY REGION\n';
  report += '-'.repeat(40) + '\n';
  
  for (const region of ['us', 'singapore']) {
    const r = results[region];
    report += `\n${region.toUpperCase()} - Working Models (${r.working.length}):\n`;
    if (r.working.length === 0) {
      report += '  (none)\n';
    } else {
      // Group by category
      const categories = {};
      for (const m of r.working) {
        if (!categories[m.category]) categories[m.category] = [];
        categories[m.category].push(m.id);
      }
      for (const [cat, models] of Object.entries(categories)) {
        report += `  ${cat.toUpperCase()}: ${models.join(', ')}\n`;
      }
    }
  }
  
  // Failed Models by Region
  report += '\n\n❌ FAILED MODELS BY REGION\n';
  report += '-'.repeat(40) + '\n';
  
  for (const region of ['us', 'singapore']) {
    const r = results[region];
    report += `\n${region.toUpperCase()} - Failed Models (${r.failed.length}):\n`;
    if (r.failed.length === 0) {
      report += '  (none)\n';
    } else {
      for (const m of r.failed) {
        report += `  ❌ ${m.id} (${m.category}) - ${m.error}\n`;
      }
    }
  }
  
  // Detailed Results by Category
  report += '\n\n📋 DETAILED RESULTS BY CATEGORY\n';
  report += '-'.repeat(40) + '\n';
  
  const categories = ['llm', 'vision', 'multimodal', 'audio', 'embedding'];
  const categoryLabels = {
    llm: 'LLM Models',
    vision: 'Vision Models',
    multimodal: 'Multi-modal Models',
    audio: 'Audio Models',
    embedding: 'Embedding Models',
  };
  
  for (const category of categories) {
    report += `\n${categoryLabels[category]}:\n`;
    report += '  ' + '-'.repeat(30) + '\n';
    
    for (const region of ['us', 'singapore']) {
      const r = results[region];
      const catResults = r[category];
      report += `  ${region.toUpperCase()}: ${catResults.working.length} working, ${catResults.failed.length} failed\n`;
      
      if (catResults.working.length > 0) {
        report += `    ✅ Working: ${catResults.working.map(m => m.id).join(', ')}\n`;
      }
      if (catResults.failed.length > 0) {
        report += `    ❌ Failed: ${catResults.failed.map(m => m.id).join(', ')}\n`;
      }
    }
  }
  
  // Recommendations
  report += '\n\n💡 RECOMMENDATIONS\n';
  report += '-'.repeat(40) + '\n';
  
  for (const region of ['us', 'singapore']) {
    const r = results[region];
    if (r.working.length > 0) {
      report += `\n${region.toUpperCase()}: Use these working models:\n`;
      const topModels = r.working.slice(0, 5);
      for (const m of topModels) {
        report += `  ✅ ${m.id}\n`;
      }
      if (r.working.length > 5) {
        report += `  ... and ${r.working.length - 5} more\n`;
      }
    }
  }
  
  // Region Comparison
  report += '\n\n🔄 REGION COMPARISON\n';
  report += '-'.repeat(40) + '\n';
  
  const usWorking = new Set(results.us.working.map(m => m.id));
  const sgWorking = new Set(results.singapore.working.map(m => m.id));
  
  const both = [...usWorking].filter(id => sgWorking.has(id));
  const onlyUs = [...usWorking].filter(id => !sgWorking.has(id));
  const onlySg = [...sgWorking].filter(id => !usWorking.has(id));
  
  report += `\n✅ Working in BOTH regions: ${both.length}\n`;
  if (both.length > 0) {
    report += `   ${both.join(', ')}\n`;
  }
  
  report += `\n🇺🇸 Working ONLY in US: ${onlyUs.length}\n`;
  if (onlyUs.length > 0) {
    report += `   ${onlyUs.join(', ')}\n`;
  }
  
  report += `\n🇸🇬 Working ONLY in Singapore: ${onlySg.length}\n`;
  if (onlySg.length > 0) {
    report += `   ${onlySg.join(', ')}\n`;
  }
  
  report += '\n' + '='.repeat(80) + '\n';
  report += 'END OF REPORT\n';
  report += '='.repeat(80) + '\n';
  
  // Write to file
  fs.writeFileSync('test-report.txt', report);
  console.log('\n📄 Report saved to test-report.txt');
  
  // Also print to console
  console.log('\n' + report);
  
  return results;
}

// ── Run Tests ──────────────────────────────────────────────────────────────

console.log('\n🔍 Alibaba Cloud Model Studio - Model Tester\n');
console.log('⚠️  Make sure to set your API keys in the script before running!\n');
console.log('   US API Key: ' + (API_KEYS.us.includes('xxxxxxxx') ? '❌ Not set' : '✅ Set'));
console.log('   Singapore API Key: ' + (API_KEYS.singapore.includes('yyyyyy') ? '❌ Not set' : '✅ Set'));
console.log('\n');

runTests().catch(console.error);
