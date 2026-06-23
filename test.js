// test-fixable.js
// Tests only the models that can be fixed by adjusting parameters
// Based on v4 test results - 19 fixable models

import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Configuration ──────────────────────────────────────────────────────────
const API_KEY = process.env.ALIBABA_API_KEY_SINGAPORE || 'sk-sg-yyyyyyyyyyyyyyyyyyyy';
const WORKSPACE_ID = 'ws-ih89m767ocaxso5r';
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
const QWEN_IMAGE_ALLOWED_SIZE = '1328*1328';

// ── Models that can be fixed with parameter adjustments ──────────────────
const FIXABLE_MODELS = {
  // These need different media field names
  vision: [
    'wan2.7-videoedit',      // Needs input.media with video
    'wan2.7-r2v',            // Needs input.media with reference_image
    'wan2.6-i2v',            // Needs input.img_url (not first_frame)
    'wan2.6-i2v-flash',      // Needs input.img_url (not first_frame)
    'wan2.5-i2v-preview',    // Needs input.img_url (not first_frame)
    'wan2.1-i2v-turbo',      // Needs input.img_url (not first_frame)
    'wan2.1-i2v-plus',       // Needs input.img_url (not first_frame)
    'wan2.2-i2v-plus',       // Needs input.img_url (not first_frame)
    'wan2.2-i2v-flash',      // Needs input.img_url (not first_frame)
    'happyhorse-1.0-r2v',    // Needs type: "reference_image"
    'happyhorse-1.1-r2v',    // Needs type: "reference_image"
    'happyhorse-1.0-video-edit', // Needs input.media with video
    'wan2.6-r2v',            // Needs reference_video_urls
    'wan2.6-r2v-flash',      // Needs reference_video_urls
  ],
  
  // These need the old async endpoint
  async: [
    'wan2.5-t2i-preview',
    'wan2.1-t2i-turbo',
    'wan2.2-t2i-flash',
    'wan2.2-t2i-plus',
    'wan2.1-t2i-plus',
    'wan2.5-i2i-preview',
  ],
  
  // These need different model IDs or are unsupported
  unsupported: [
    'wan2.1-vace-plus',
    'wan2.1-kf2v-plus',
    'wan2.2-animate-move',
    'wan2.2-animate-mix',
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
  // Fetch from public URL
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

// ── Test Functions for Fixable Models ────────────────────────────────────

// 1. Models that need input.img_url instead of media with first_frame
async function testImageToVideoModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: "A cat running on the grass",
      img_url: TEST_FIRST_FRAME_URL  // Use img_url instead of media array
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

// 2. Models that need reference_image type
async function testR2VModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: "A cat running on the grass",
      media: [
        {
          type: "reference_image",  // Use reference_image instead of first_frame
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

// 3. Models that need video input in media
async function testVideoEditModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: "Make the scene more colorful and add more lights",
      media: [
        {
          type: "video",
          url: "https://example.com/sample-video.mp4"  // Would need real video URL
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
        return { success: true, message: 'Video edit with media', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    // Check if it's a field validation error
    if (data.error?.message?.includes('Field required')) {
      return { success: false, error: 'Video URL required - provide real video URL', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 4. Models that need reference_video_urls
async function testR2VWithVideoModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;
  
  const payload = {
    model: modelId,
    input: {
      prompt: "A cat running on the grass",
      reference_video_urls: [TEST_FIRST_FRAME_URL]  // Use reference_video_urls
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
        return { success: true, message: 'R2V with reference_video_urls', status: response.status };
      }
      return { success: false, error: result.error || 'Polling failed', status: response.status };
    }
    return { success: false, error: data.error?.message || data.message || 'Unknown error', status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// 5. Async endpoint for T2I models (wan2.5, wan2.1, wan2.2)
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

// ── Model Router ──────────────────────────────────────────────────────────

async function testModel(modelId) {
  // Models that need img_url instead of media
  if (['wan2.6-i2v', 'wan2.6-i2v-flash', 'wan2.5-i2v-preview', 
       'wan2.1-i2v-turbo', 'wan2.1-i2v-plus', 'wan2.2-i2v-plus', 
       'wan2.2-i2v-flash'].includes(modelId)) {
    return await testImageToVideoModel(modelId);
  }
  
  // Models that need reference_image type
  if (['happyhorse-1.0-r2v', 'happyhorse-1.1-r2v'].includes(modelId)) {
    return await testR2VModel(modelId);
  }
  
  // Models that need video media
  if (['wan2.7-videoedit', 'happyhorse-1.0-video-edit'].includes(modelId)) {
    return await testVideoEditModel(modelId);
  }
  
  // Models that need reference_video_urls
  if (['wan2.6-r2v', 'wan2.6-r2v-flash'].includes(modelId)) {
    return await testR2VWithVideoModel(modelId);
  }
  
  // Models that need reference_image (R2V)
  if (['wan2.7-r2v'].includes(modelId)) {
    return await testR2VModel(modelId);
  }
  
  // Async T2I models
  if (['wan2.5-t2i-preview', 'wan2.1-t2i-turbo', 'wan2.2-t2i-flash',
       'wan2.2-t2i-plus', 'wan2.1-t2i-plus', 'wan2.5-i2i-preview'].includes(modelId)) {
    return await testAsyncT2IModel(modelId);
  }
  
  return { success: false, error: 'Unknown fixable model', status: 0 };
}

// ── Main Test Runner ──────────────────────────────────────────────────────

async function runTests() {
  console.log('\n🔧 Testing Fixable Models - Parameter Adjustments\n');
  console.log('='.repeat(80));
  console.log(`📍 Workspace: ${WORKSPACE_ID}`);
  console.log(`🔗 Base URL: ${BASE_URL}`);
  console.log('='.repeat(80));

  const results = { working: [], failed: [] };
  const allModels = [
    ...FIXABLE_MODELS.vision.map(m => ({ id: m })),
    ...FIXABLE_MODELS.async.map(m => ({ id: m })),
    ...FIXABLE_MODELS.unsupported.map(m => ({ id: m })),
  ];

  let testCount = 0;
  for (const model of allModels) {
    testCount++;
    const modelId = model.id;
    process.stdout.write(`  [${testCount}/${allModels.length}] Testing: ${modelId}... `);

    const result = await testModel(modelId);
    if (result.success) {
      console.log(`✅ WORKING - ${result.message}`);
      results.working.push({ id: modelId, message: result.message });
    } else {
      console.log(`❌ FAILED - ${result.error} (Status: ${result.status})`);
      results.failed.push({ id: modelId, error: result.error, status: result.status });
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('📊 FIXABLE MODELS TEST SUMMARY');
  console.log('='.repeat(80));
  console.log(`   Total Tested: ${allModels.length}`);
  console.log(`   ✅ Working: ${results.working.length}`);
  console.log(`   ❌ Failed: ${results.failed.length}`);
  console.log(`   Success Rate: ${((results.working.length / allModels.length) * 100).toFixed(1)}%`);

  // Generate report
  let report = '';
  report += '='.repeat(80) + '\n';
  report += 'FIXABLE MODELS TEST REPORT\n';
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

  fs.writeFileSync('test-report-fixable.txt', report);
  console.log('\n📄 Report saved to test-report-fixable.txt');
}

console.log('\n🔧 Testing Fixable Models Only\n');
console.log(`   API Key: ${API_KEY.includes('yyyyyy') ? '❌ Not set' : '✅ Set'}`);
console.log(`   Models to test: ${Object.values(FIXABLE_MODELS).reduce((acc, arr) => acc + arr.length, 0)}`);
console.log('\n');

runTests().catch(console.error);
