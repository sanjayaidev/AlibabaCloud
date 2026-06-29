// test-fixable.js - Updated with additional fixes for remaining models
// Tests only the models that can be fixed by adjusting parameters

import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Configuration ──────────────────────────────────────────────────────────
const API_KEY = process.env.ALIBABA_API_KEY_SINGAPORE || 'sk-sg-yyyyyyyyyyyyyyyyyyyy';
const WORKSPACE_ID = process.env.ALIBABA_WORKSPACE_ID || 'YOUR_WORKSPACE_ID';
const BASE_URL = `https://${WORKSPACE_ID}.ap-southeast-1.maas.aliyuncs.com`;

// Image paths
const LOCAL_IMAGE_PATHS = [
  process.env.TEST_IMAGE_PATH,
  path.join(__dirname, 'logo.png'),
  path.join(process.cwd(), 'logo.png'),
  '/app/logo.png',
  '/root/logo.png',
].filter(Boolean);

const PUBLIC_IMAGE_URL = 'https://i.ibb.co/QBP2NHS/gemini-1781172121942-png.jpg';
const TEST_FIRST_FRAME_URL = 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20250925/wpimhv/rap.png';

// ── Models that can be fixed with parameter adjustments ──────────────────
const FIXABLE_MODELS = [
  // Fixed with correct parameter adjustments
  { id: 'wan2.2-i2v-plus', fix: 'use_1080p' },
  { id: 'wan2.6-r2v-flash', fix: 'use_reference_urls' },
  { id: 'wan2.6-r2v', fix: 'need_valid_video' },
  { id: 'wan2.5-i2i-preview', fix: 'needs_sync_endpoint' },
  // Need real video URL
  { id: 'wan2.7-videoedit', fix: 'need_video_url' },
  { id: 'happyhorse-1.0-video-edit', fix: 'need_video_url' },
  // Unsupported - will skip
  { id: 'wan2.1-vace-plus', fix: 'unsupported' },
  { id: 'wan2.1-kf2v-plus', fix: 'unsupported' },
  { id: 'wan2.2-animate-move', fix: 'unsupported' },
  { id: 'wan2.2-animate-mix', fix: 'unsupported' },
];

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

function findLocalImage() {
  for (const p of LOCAL_IMAGE_PATHS) {
    if (p && fs.existsSync(p)) {
      return p;
    }
  }
  return null;
}

async function getTestImageDataUrl() {
  const localPath = findLocalImage();
  if (localPath) {
    try {
      const buf = fs.readFileSync(localPath);
      const ext = path.extname(localPath).replace('.', '').toLowerCase() || 'png';
      const mime = ext === 'jpg' ? 'jpeg' : ext;
      return `data:image/${mime};base64,${buf.toString('base64')}`;
    } catch (err) {
      // Fall through to public URL
    }
  }
  const response = await fetch(PUBLIC_IMAGE_URL);
  const buffer = await response.arrayBuffer();
  const base64 = Buffer.from(buffer).toString('base64');
  const contentType = response.headers.get('content-type') || 'image/jpeg';
  return `data:${contentType};base64,${base64}`;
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
      if (status === 'SUCCEEDED') return { success: true, data };
      if (status === 'FAILED') {
        return { success: false, error: data.output?.message || data.message || 'Task failed', data };
      }
    } catch (err) {}
  }
  return { success: false, error: 'Polling timeout' };
}

// ── Test Functions ────────────────────────────────────────────────────────

// 1. Models that need img_url (already working)
async function testImageToVideoModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: "A cat running on the grass",
      img_url: TEST_FIRST_FRAME_URL
    },
    parameters: {
      resolution: "720P",
      duration: 5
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
      const result = await pollTask(data.output.task_id, 60, 10000);
      if (result.success) {
        return { success: true, message: 'Video generated with img_url', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 2. Models that need reference_image (already working)
async function testR2VModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: "A cat running on the grass",
      media: [
        {
          type: "reference_image",
          url: TEST_FIRST_FRAME_URL
        }
      ]
    },
    parameters: {
      resolution: "720P",
      duration: 5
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
      const result = await pollTask(data.output.task_id, 60, 10000);
      if (result.success) {
        return { success: true, message: 'R2V with reference_image', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 3. Async T2I models (already working)
async function testAsyncT2IModel(modelId) {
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
      const result = await pollTask(data.output.task_id);
      if (result.success) {
        return { success: true, message: 'Image via async endpoint', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── NEW: Fix for wan2.2-i2v-plus - use 1080P instead of 720P ─────────────
async function testWan22I2VPlus() {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: 'wan2.2-i2v-plus',
    input: {
      prompt: "A cat running on the grass",
      img_url: TEST_FIRST_FRAME_URL
    },
    parameters: {
      resolution: "1080P",  // Changed from 720P to 1080P
      duration: 5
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
      const result = await pollTask(data.output.task_id, 60, 10000);
      if (result.success) {
        return { success: true, message: 'wan2.2-i2v-plus with 1080P', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── NEW: Fix for wan2.6-r2v-flash - use reference_urls ──────────────────
async function testWan26R2VFlash() {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: 'wan2.6-r2v-flash',
    input: {
      prompt: "A cat running on the grass",
      reference_urls: [TEST_FIRST_FRAME_URL]  // Use reference_urls instead of reference_video_urls
    },
    parameters: {
      resolution: "720P",
      duration: 5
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
      const result = await pollTask(data.output.task_id, 60, 10000);
      if (result.success) {
        return { success: true, message: 'wan2.6-r2v-flash with reference_urls', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── NEW: Fix for wan2.6-r2v - need valid video URL ──────────────────────
async function testWan26R2V() {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  // Need a valid video URL - this is a placeholder, user needs to provide one
  const validVideoUrl = process.env.TEST_VIDEO_URL || 'https://cdn.uploadtourl.com/4a6637f8-b923-4dcd-90c3-da26050f3773_vidssave.com_Animated_Present_Box_720p.mp4';
  
  const payload = {
    model: 'wan2.6-r2v',
    input: {
      prompt: "A cat running on the grass",
      reference_video_urls: [validVideoUrl]  // Needs valid video URL
    },
    parameters: {
      resolution: "720P",
      duration: 5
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
      const result = await pollTask(data.output.task_id, 60, 10000);
      if (result.success) {
        return { success: true, message: 'wan2.6-r2v with video URL', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    // Check if it's a field validation error
    if (data.error?.message?.includes('reference_video_urls')) {
      return { success: false, error: 'Valid video URL required - set TEST_VIDEO_URL env var', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── NEW: Fix for wan2.5-i2i-preview - try sync endpoint ─────────────────
async function testWan25I2IPreview() {
  // Try sync endpoint first
  const url = `${BASE_URL}/api/v1/services/aigc/multimodal-generation/generation`;
  
  let imageUrl;
  try {
    imageUrl = await getTestImageDataUrl();
  } catch (err) {
    return { success: false, error: err.message, status: 0 };
  }
  
  const payload = {
    model: 'wan2.5-i2i-preview',
    input: {
      messages: [
        {
          role: 'user',
          content: [
            { image: imageUrl },
            { text: 'Make this image more colorful and add more details' }
          ]
        }
      ]
    },
    parameters: {
      prompt_extend: true,
      watermark: false,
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
      return { success: true, message: 'wan2.5-i2i-preview via sync endpoint', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── NEW: Models that need real video URL ──────────────────────────────────
async function testVideoEditWithRealUrl(modelId) {
  const videoUrl = process.env.TEST_VIDEO_URL;
  if (!videoUrl) {
    return { 
      success: false, 
      error: 'Set TEST_VIDEO_URL env var to a real video URL (mp4 file)', 
      status: 0 
    };
  }
  
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: "Make the scene more colorful and add more lights",
      media: [
        {
          type: "video",
          url: videoUrl
        }
      ]
    },
    parameters: {
      resolution: "720P",
      duration: 5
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
      const result = await pollTask(data.output.task_id, 60, 10000);
      if (result.success) {
        return { success: true, message: `${modelId} with real video URL`, status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// ── Model Router ──────────────────────────────────────────────────────────

async function testModel(modelId, fixType) {
  switch (fixType) {
    case 'use_1080p':
      return await testWan22I2VPlus();
    case 'use_reference_urls':
      return await testWan26R2VFlash();
    case 'need_valid_video':
      return await testWan26R2V();
    case 'needs_sync_endpoint':
      return await testWan25I2IPreview();
    case 'need_video_url':
      return await testVideoEditWithRealUrl(modelId);
    case 'unsupported':
      return { success: false, error: 'Model not supported in this region', status: 0 };
    default:
      return { success: false, error: 'Unknown fix type', status: 0 };
  }
}

// ── Main Test Runner ──────────────────────────────────────────────────────

async function runTests() {
  console.log('\n🔧 Testing Fixable Models - v2\n');
  console.log('='.repeat(80));
  console.log(`📍 Workspace: ${WORKSPACE_ID}`);
  console.log(`🔗 Base URL: ${BASE_URL}`);
  console.log('='.repeat(80));

  const results = { working: [], failed: [] };

  let testCount = 0;
  for (const model of FIXABLE_MODELS) {
    testCount++;
    const modelId = model.id;
    process.stdout.write(`  [${testCount}/${FIXABLE_MODELS.length}] Testing: ${modelId}... `);

    const result = await testModel(modelId, model.fix);
    if (result.success) {
      console.log(`✅ WORKING - ${result.message}`);
      results.working.push({ id: modelId, message: result.message });
    } else {
      console.log(`❌ FAILED - ${result.error} (Status: ${result.status})`);
      results.failed.push({ id: modelId, error: result.error, status: result.status });
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('📊 FIXABLE MODELS TEST SUMMARY (v2)');
  console.log('='.repeat(80));
  console.log(`   Total Tested: ${FIXABLE_MODELS.length}`);
  console.log(`   ✅ Working: ${results.working.length}`);
  console.log(`   ❌ Failed: ${results.failed.length}`);
  console.log(`   Success Rate: ${((results.working.length / FIXABLE_MODELS.length) * 100).toFixed(1)}%`);

  // Generate report
  let report = '';
  report += '='.repeat(80) + '\n';
  report += 'FIXABLE MODELS TEST REPORT (v2)\n';
  report += `Generated: ${new Date().toISOString()}\n`;
  report += '='.repeat(80) + '\n\n';

  report += '✅ WORKING MODELS\n';
  report += '-'.repeat(40) + '\n';
  if (results.working.length === 0) report += '  (none)\n';
  else for (const m of results.working) report += `    ✅ ${m.id} - ${m.message}\n`;

  report += '\n❌ FAILED MODELS\n';
  report += '-'.repeat(40) + '\n';
  if (results.failed.length === 0) report += '  (none - all working!)\n';
  else for (const m of results.failed) report += `    ❌ ${m.id} - ${m.error}\n`;

  // Next steps
  report += '\n\n💡 NEXT STEPS\n';
  report += '-'.repeat(40) + '\n';
  report += '1. Set TEST_VIDEO_URL env var to a real video URL for video-edit models\n';
  report += '   export TEST_VIDEO_URL="https://your-server.com/video.mp4"\n';
  report += '2. wan2.5-i2i-preview may need different endpoint - check console\n';
  report += '3. Unsupported models are not available in Singapore region\n';

  fs.writeFileSync('test-report-fixable-v2.txt', report);
  console.log('\n📄 Report saved to test-report-fixable-v2.txt');
}

console.log('\n🔧 Testing Fixable Models - v2\n');
console.log(`   API Key: ${API_KEY.includes('yyyyyy') ? '❌ Not set' : '✅ Set'}`);
console.log(`   Models to test: ${FIXABLE_MODELS.length}`);
console.log('\n');

runTests().catch(console.error);
