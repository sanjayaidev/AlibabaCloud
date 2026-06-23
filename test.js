// test.js
// Model tester for Alibaba Cloud Model Studio - Singapore Region
// Tests only the previously failed models with correct endpoints

import fetch from 'node-fetch';
import fs from 'fs';

// ── Configuration ──────────────────────────────────────────────────────────
const API_KEY = process.env.ALIBABA_API_KEY_SINGAPORE || 'sk-sg-yyyyyyyyyyyyyyyyyyyy';
const WORKSPACE_ID = 'ws-ih89m767ocaxso5r';
const BASE_URL = `https://${WORKSPACE_ID}.ap-southeast-1.maas.aliyuncs.com`;

// ── Previously Failed Models Only ──────────────────────────────────────────
const FAILED_MODELS = {
  // LLM Models that failed
  llm: [
    'qwen-vl-ocr-2025-11-20',
    'wan2.2-kf2v-flash',
    'qvq-max',
    'qwen3-14b',
    'qwen-plus-2025-07-14',
    'qwen-vl-ocr',
  ],

  // Vision Models that failed with "async calls not supported"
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

  // Multi-modal Models that failed
  multimodal: [
    'qwen3-omni-flash-realtime-2025-09-15',
    'qwen3-omni-flash-realtime',
    'qwen-omni-turbo-realtime-2025-05-08',
    'qwen3.5-omni-flash-realtime-2026-03-15',
    'qwen-omni-turbo-realtime',
    'qwen3.5-omni-plus-realtime',
    'qwen-omni-turbo-2025-03-26',
    'qwen3.5-omni-flash-realtime',
    'qwen3.5-omni-plus-realtime-2026-03-15',
  ],

  // Audio Models that failed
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
    'fun-music-v1',
  ],

  // Embedding Models that failed
  embedding: [
    'tongyi-embedding-vision-flash',
    'qwen3-rerank',
    'tongyi-embedding-vision-plus',
  ],
};

// ── Helper Functions ──────────────────────────────────────────────────────

function aliHeaders(extra = {}) {
  return {
    'Authorization': `Bearer ${API_KEY}`,
    ...extra,
  };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function pollTask(taskId, maxAttempts = 30, intervalMs = 5000) {
  for (let i = 0; i < maxAttempts; i++) {
    await sleep(intervalMs);
    try {
      const response = await fetch(`${BASE_URL}/api/v1/tasks/${taskId}`, {
        headers: aliHeaders()
      });
      const data = await response.json();
      const status = data.output?.task_status;
      
      if (status === 'SUCCEEDED') {
        return { success: true, data };
      }
      if (status === 'FAILED') {
        return { 
          success: false, 
          error: data.output?.message || data.message || 'Task failed',
          data 
        };
      }
    } catch (err) {
      // Continue polling
    }
  }
  return { success: false, error: 'Polling timeout' };
}

// ── Test Functions ────────────────────────────────────────────────────────

// 1. LLM Models (Chat)
async function testLLMModel(modelId) {
  const url = `${BASE_URL}/compatible-mode/v1/chat/completions`;
  
  let payload = {
    model: modelId,
    messages: [{ role: 'user', content: 'Say "Hello" in one word.' }],
    max_tokens: 10,
  };

  // Special handling for qwen3-14b
  if (modelId === 'qwen3-14b') {
    payload.enable_thinking = false;
  }

  // Special handling for qwen-vl-ocr
  if (modelId === 'qwen-vl-ocr' || modelId === 'qwen-vl-ocr-2025-11-20') {
    payload.messages = [
      {
        role: 'user',
        content: 'Say "Hello" in one word.'
      }
    ];
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.choices && data.choices.length > 0) {
      return { 
        success: true, 
        message: data.choices[0].message?.content?.substring(0, 50) || 'OK',
        status: response.status 
      };
    }
    return { 
      success: false, 
      error: data.error?.message || data.message || 'Unknown error',
      status: response.status 
    };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 2. Vision Models (Qwen-Image series - synchronous)
async function testQwenImageModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/multimodal-generation/generation`;
  
  const payload = {
    model: modelId,
    input: {
      messages: [
        {
          role: 'user',
          content: [
            { text: 'A simple red apple on a white table, realistic photography' }
          ]
        }
      ]
    },
    parameters: {
      negative_prompt: 'Low resolution, low quality, distorted, blurry',
      prompt_extend: true,
      watermark: false,
      size: '1024*1024'
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.output && data.output.choices) {
      return { 
        success: true, 
        message: 'Image generated successfully',
        status: response.status 
      };
    }
    return { 
      success: false, 
      error: data.error?.message || data.message || 'Unknown error',
      status: response.status 
    };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 3. Vision Models (Wan2.6 - synchronous)
async function testWan26Model(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/multimodal-generation/generation`;
  
  const payload = {
    model: modelId,
    input: {
      messages: [
        {
          role: 'user',
          content: [
            { text: 'A simple red apple on a white table, realistic photography' }
          ]
        }
      ]
    },
    parameters: {
      prompt_extend: true,
      watermark: false,
      n: 1,
      size: '1280*1280'
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.output && data.output.choices) {
      return { 
        success: true, 
        message: 'Image generated successfully',
        status: response.status 
      };
    }
    return { 
      success: false, 
      error: data.error?.message || data.message || 'Unknown error',
      status: response.status 
    };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 4. Vision Models (Wan2.5 and earlier - asynchronous)
async function testWan25Model(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/text2image/image-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: 'A simple red apple on a white table, realistic photography'
    },
    parameters: {
      size: '1280*1280',
      n: 1,
      prompt_extend: true,
      watermark: false
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable',
      }),
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.output && data.output.task_id) {
      // Poll for result
      const result = await pollTask(data.output.task_id);
      if (result.success) {
        return { 
          success: true, 
          message: 'Image generated successfully',
          status: response.status 
        };
      }
      return { 
        success: false, 
        error: result.error || 'Polling failed',
        status: response.status 
      };
    }
    return { 
      success: false, 
      error: data.error?.message || data.message || 'Unknown error',
      status: response.status 
    };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 5. Vision Models - determine which test to use
async function testVisionModel(modelId) {
  // Qwen-Image models (synchronous)
  if (modelId.startsWith('qwen-image')) {
    return await testQwenImageModel(modelId);
  }
  
  // Wan2.6 models (synchronous)
  if (modelId === 'wan2.6-t2i' || modelId === 'wan2.6-image') {
    return await testWan26Model(modelId);
  }
  
  // Wan2.5 and earlier (asynchronous)
  if (modelId.includes('wan2.5') || modelId.includes('wan2.2') || modelId.includes('wan2.1')) {
    return await testWan25Model(modelId);
  }
  
  // Default: try async
  return await testWan25Model(modelId);
}

// 6. Video Models (Wan & HappyHorse)
async function testVideoModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  let payload = {
    model: modelId,
    input: {
      prompt: 'A simple scene: a red ball bouncing on a wooden floor, slow motion'
    },
    parameters: {
      resolution: '720P',
      duration: 5
    }
  };

  // HappyHorse models use "ratio" parameter
  if (modelId.startsWith('happyhorse')) {
    payload.parameters.ratio = '16:9';
  }

  // Wan models may support prompt_extend and watermark
  if (modelId.startsWith('wan')) {
    payload.parameters.prompt_extend = true;
    payload.parameters.watermark = false;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable',
      }),
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.output && data.output.task_id) {
      // Poll for result (videos take longer)
      const result = await pollTask(data.output.task_id, 60, 10000);
      if (result.success) {
        return { 
          success: true, 
          message: 'Video generated successfully',
          status: response.status 
        };
      }
      return { 
        success: false, 
        error: result.error || 'Polling failed',
        status: response.status 
      };
    }
    return { 
      success: false, 
      error: data.error?.message || data.message || 'Unknown error',
      status: response.status 
    };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 7. Multi-modal Models (use chat endpoint)
async function testMultimodalModel(modelId) {
  // Realtime models need WebSocket - skip for now
  if (modelId.includes('realtime')) {
    return { 
      success: false, 
      error: 'WebSocket required - not tested via HTTP',
      status: 0 
    };
  }
  
  const url = `${BASE_URL}/compatible-mode/v1/chat/completions`;
  
  const payload = {
    model: modelId,
    messages: [{ role: 'user', content: 'Say "Hello" in one word.' }],
    max_tokens: 10,
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.choices && data.choices.length > 0) {
      return { 
        success: true, 
        message: data.choices[0].message?.content?.substring(0, 50) || 'OK',
        status: response.status 
      };
    }
    return { 
      success: false, 
      error: data.error?.message || data.message || 'Unknown error',
      status: response.status 
    };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 8. Audio Models
async function testAudioModel(modelId) {
  // Music generation (fun-music-v1)
  if (modelId === 'fun-music-v1') {
    const url = `${BASE_URL}/api/v1/services/audio/music/generation`;
    
    const payload = {
      model: modelId,
      input: {
        prompt: 'Fresh summer folk song, acoustic guitar and harmonica accompaniment, upbeat tempo',
        gender: 'female'
      }
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: aliHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        return { 
          success: true, 
          message: 'Music generation request accepted',
          status: response.status 
        };
      }
      return { 
        success: false, 
        error: data.error?.message || data.message || 'Unknown error',
        status: response.status 
      };
    } catch (error) {
      return { success: false, error: error.message, status: 0 };
    }
  }

  // ASR file-based models (need file upload - skip)
  if (modelId.includes('asr') || modelId.includes('fun-asr')) {
    return { 
      success: false, 
      error: 'File upload required - not tested',
      status: 0 
    };
  }

  // TTS models (need audio generation - skip)
  if (modelId.includes('tts') || modelId.includes('cosyvoice')) {
    return { 
      success: false, 
      error: 'TTS requires audio output - not tested',
      status: 0 
    };
  }

  // Realtime models (WebSocket)
  if (modelId.includes('realtime') || modelId.includes('livetranslate')) {
    return { 
      success: false, 
      error: 'WebSocket required - not tested via HTTP',
      status: 0 
    };
  }

  return { success: false, error: 'Unknown audio model type', status: 0 };
}

// 9. Embedding Models
async function testEmbeddingModel(modelId) {
  const url = `${BASE_URL}/compatible-mode/v1/embeddings`;
  
  const payload = {
    model: modelId,
    input: 'Hello world, this is a test.',
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    
    const data = await response.json();
    
    if (response.ok && data.data && data.data.length > 0) {
      return { 
        success: true, 
        message: `Embedding vector length: ${data.data[0].embedding.length}`,
        status: response.status 
      };
    }
    return { 
      success: false, 
      error: data.error?.message || data.message || 'Unknown error',
      status: response.status 
    };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── Model Router ──────────────────────────────────────────────────────────

async function testModel(modelId, category) {
  switch (category) {
    case 'llm':
      return await testLLMModel(modelId);
    case 'vision':
      return await testVisionModel(modelId);
    case 'multimodal':
      return await testMultimodalModel(modelId);
    case 'audio':
      return await testAudioModel(modelId);
    case 'embedding':
      return await testEmbeddingModel(modelId);
    default:
      return { success: false, error: 'Unknown category', status: 0 };
  }
}

// ── Main Test Runner ──────────────────────────────────────────────────────

async function runTests() {
  console.log('\n🚀 Testing Previously Failed Models - Singapore Region\n');
  console.log('=' .repeat(80));
  console.log(`📍 Workspace: ${WORKSPACE_ID}`);
  console.log(`🔗 Base URL: ${BASE_URL}`);
  console.log('=' .repeat(80));
  
  const results = {
    working: [],
    failed: [],
    total: 0,
    tested: 0,
    llm: { working: [], failed: [] },
    vision: { working: [], failed: [] },
    multimodal: { working: [], failed: [] },
    audio: { working: [], failed: [] },
    embedding: { working: [], failed: [] },
  };
  
  if (!API_KEY || API_KEY.includes('yyyyyy')) {
    console.log('❌ API key not configured. Please set ALIBABA_API_KEY_SINGAPORE.');
    return;
  }
  
  const allModels = [
    ...FAILED_MODELS.llm.map(m => ({ id: m, category: 'llm' })),
    ...FAILED_MODELS.vision.map(m => ({ id: m, category: 'vision' })),
    ...FAILED_MODELS.multimodal.map(m => ({ id: m, category: 'multimodal' })),
    ...FAILED_MODELS.audio.map(m => ({ id: m, category: 'audio' })),
    ...FAILED_MODELS.embedding.map(m => ({ id: m, category: 'embedding' })),
  ];
  
  results.total = allModels.length;
  let testCount = 0;
  
  for (const model of allModels) {
    testCount++;
    const modelId = model.id;
    const category = model.category;
    const categoryResults = results[category];
    
    process.stdout.write(`  [${testCount}/${allModels.length}] Testing: ${modelId}... `);
    
    const testResult = await testModel(modelId, category);
    results.tested++;
    
    if (testResult.success) {
      console.log(`✅ WORKING - ${testResult.message}`);
      results.working.push({ id: modelId, category, message: testResult.message });
      categoryResults.working.push({ id: modelId, message: testResult.message });
    } else {
      console.log(`❌ FAILED - ${testResult.error} (Status: ${testResult.status})`);
      results.failed.push({ id: modelId, category, error: testResult.error, status: testResult.status });
      categoryResults.failed.push({ id: modelId, error: testResult.error, status: testResult.status });
    }
  }
  
  // ── Summary ──────────────────────────────────────────────────────────────
  
  console.log('\n' + '=' .repeat(80));
  console.log(`📊 FAILED MODELS RETEST SUMMARY`);
  console.log('=' .repeat(80));
  console.log(`   Total Models Retested: ${results.total}`);
  console.log(`   ✅ Now Working: ${results.working.length}`);
  console.log(`   ❌ Still Failed: ${results.failed.length}`);
  console.log(`   Success Rate: ${((results.working.length / results.tested) * 100).toFixed(1)}%`);
  
  // ── Generate Report ──────────────────────────────────────────────────────
  
  let report = '';
  report += '=' .repeat(80) + '\n';
  report += 'FAILED MODELS RETEST REPORT\n';
  report += `Generated: ${new Date().toISOString()}\n`;
  report += `Workspace: ${WORKSPACE_ID}\n`;
  report += `Base URL: ${BASE_URL}\n`;
  report += '=' .repeat(80) + '\n\n';
  
  // Summary
  report += '📊 SUMMARY\n';
  report += '-'.repeat(40) + '\n';
  report += `  Total Models Retested: ${results.total}\n`;
  report += `  ✅ Now Working: ${results.working.length}\n`;
  report += `  ❌ Still Failed: ${results.failed.length}\n`;
  report += `  Success Rate: ${((results.working.length / results.tested) * 100).toFixed(1)}%\n`;
  
  // Working Models (newly fixed)
  report += '\n\n✅ NEWLY WORKING MODELS\n';
  report += '-'.repeat(40) + '\n';
  if (results.working.length === 0) {
    report += '  (none - all models still failing)\n';
  } else {
    for (const m of results.working) {
      report += `    ✅ ${m.id} (${m.category}) - ${m.message}\n`;
    }
  }
  
  // Still Failed Models
  report += '\n\n❌ STILL FAILED MODELS\n';
  report += '-'.repeat(40) + '\n';
  if (results.failed.length === 0) {
    report += '  (none - all models now working!)\n';
  } else {
    for (const m of results.failed) {
      report += `    ❌ ${m.id} (${m.category}) - ${m.error}\n`;
    }
  }
  
  report += '\n' + '=' .repeat(80) + '\n';
  report += 'END OF REPORT\n';
  report += '=' .repeat(80) + '\n';
  
  // Write to file
  fs.writeFileSync('test-report-failed-retest.txt', report);
  console.log('\n📄 Report saved to test-report-failed-retest.txt');
  
  console.log('\n📄 Full report saved to test-report-failed-retest.txt');
  
  return results;
}

// ── Run Tests ──────────────────────────────────────────────────────────────

console.log('\n🔍 Retesting Previously Failed Models\n');
console.log(`   API Key: ${API_KEY.includes('yyyyyy') ? '❌ Not set' : '✅ Set'}`);
console.log(`   Workspace: ${WORKSPACE_ID}`);
console.log(`   Models to retest: ${Object.values(FAILED_MODELS).reduce((acc, arr) => acc + arr.length, 0)}`);
console.log('\n');

runTests().catch(console.error);
