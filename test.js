// test.js
// Model tester for Alibaba Cloud Model Studio - Singapore Region
// v3: Fixed video (HappyHorse & Wan) and music (fun-music-v1) endpoints

import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

// ── Configuration ──────────────────────────────────────────────────────────
const API_KEY = process.env.ALIBABA_API_KEY_SINGAPORE || 'sk-sg-yyyyyyyyyyyyyyyyyyyy';
const WORKSPACE_ID = 'ws-ih89m767ocaxso5r';
const BASE_URL = `https://${WORKSPACE_ID}.ap-southeast-1.maas.aliyuncs.com`;
const LOCAL_IMAGE_PATH = process.env.TEST_IMAGE_PATH || '/root/logo.png';

// Allowed sizes for qwen-image / qwen-image-plus per the API error message
const QWEN_IMAGE_ALLOWED_SIZE = '1328*1328';

// Test image for first_frame in video generation
const TEST_FIRST_FRAME_URL = 'https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20250925/wpimhv/rap.png';

// ── Previously Failed Models Only ──────────────────────────────────────────
const FAILED_MODELS = {
  llm: [
    'qwen-vl-ocr-2025-11-20',
    'wan2.2-kf2v-flash',
    'qvq-max',
    'qwen3-14b',
    'qwen-plus-2025-07-14',
    'qwen-vl-ocr',
  ],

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

// Lazily load + cache the local test image as a base64 data URL.
let _cachedImageDataUrl = null;
let _imageLoadError = null;
function getTestImageDataUrl() {
  if (_cachedImageDataUrl) return _cachedImageDataUrl;
  if (_imageLoadError) throw _imageLoadError;
  try {
    const buf = fs.readFileSync(LOCAL_IMAGE_PATH);
    const ext = path.extname(LOCAL_IMAGE_PATH).replace('.', '').toLowerCase() || 'png';
    const mime = ext === 'jpg' ? 'jpeg' : ext;
    _cachedImageDataUrl = `data:image/${mime};base64,${buf.toString('base64')}`;
    return _cachedImageDataUrl;
  } catch (err) {
    _imageLoadError = new Error(
      `Could not read test image at ${LOCAL_IMAGE_PATH}: ${err.message}. ` +
      `Set TEST_IMAGE_PATH env var to point at a real image file.`
    );
    throw _imageLoadError;
  }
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

  let messageContent = 'Say "Hello" in one word.';

  // qwen-vl-ocr* requires an image input, not just text.
  const needsImage = modelId === 'qwen-vl-ocr' || modelId === 'qwen-vl-ocr-2025-11-20';
  let messages;
  if (needsImage) {
    let imageUrl;
    try {
      imageUrl = getTestImageDataUrl();
    } catch (err) {
      return { success: false, error: err.message, status: 0 };
    }
    messages = [
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: imageUrl } },
          { type: 'text', text: 'What text do you see in this image?' },
        ],
      },
    ];
  } else {
    messages = [{ role: 'user', content: messageContent }];
  }

  let payload = {
    model: modelId,
    messages,
    max_tokens: 30,
  };

  if (modelId === 'qwen3-14b') {
    payload.enable_thinking = false;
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

    if (response.status === 200) {
      return {
        success: false,
        error: `200 but no choices. Raw body: ${JSON.stringify(data).substring(0, 300)}`,
        status: response.status
      };
    }

    const errMsg = data.error?.message || data.message || 'Unknown error';

    if (/does not support http call/i.test(errMsg)) {
      return await testNativeDashScopeChat(modelId, messageContent);
    }

    return { success: false, error: errMsg, status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

// Fallback native DashScope chat endpoint
async function testNativeDashScopeChat(modelId, promptText) {
  const url = `${BASE_URL}/api/v1/services/aigc/text-generation/generation`;
  const payload = {
    model: modelId,
    input: {
      messages: [{ role: 'user', content: promptText }],
    },
    parameters: {
      result_format: 'message',
    },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    const content = data.output?.choices?.[0]?.message?.content
      ?? data.output?.text;

    if (response.ok && content) {
      return {
        success: true,
        message: `[native endpoint] ${String(content).substring(0, 50)}`,
        status: response.status,
      };
    }
    return {
      success: false,
      error: `[native endpoint] ${data.message || data.code || 'Unknown error'}`,
      status: response.status,
    };
  } catch (error) {
    return { success: false, error: `[native endpoint] ${error.message}`, status: 0 };
  }
}

// 2. Vision Models — synchronous multimodal-generation endpoint.
async function testQwenImageModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/multimodal-generation/generation`;
  const isEditModel = modelId.includes('image-edit');

  let content;
  if (isEditModel) {
    let imageUrl;
    try {
      imageUrl = getTestImageDataUrl();
    } catch (err) {
      return { success: false, error: err.message, status: 0 };
    }
    content = [
      { image: imageUrl },
      { text: 'Add a small red star in the top-right corner.' },
    ];
  } else {
    content = [
      { text: 'A simple red apple on a white table, realistic photography' },
    ];
  }

  const payload = {
    model: modelId,
    input: {
      messages: [{ role: 'user', content }],
    },
    parameters: {
      negative_prompt: 'Low resolution, low quality, distorted, blurry',
      prompt_extend: true,
      watermark: false,
      ...(isEditModel ? {} : { size: QWEN_IMAGE_ALLOWED_SIZE }),
    },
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

// 3. Vision Models (Wan2.6 — synchronous multimodal-generation)
async function testWan26Model(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/multimodal-generation/generation`;

  // wan2.6-image needs image input
  const needsImage = modelId === 'wan2.6-image';
  let content;
  if (needsImage) {
    let imageUrl;
    try {
      imageUrl = getTestImageDataUrl();
    } catch (err) {
      return { success: false, error: err.message, status: 0 };
    }
    content = [
      { image: imageUrl },
      { text: 'Describe this image' },
    ];
  } else {
    content = [
      { text: 'A simple red apple on a white table, realistic photography' }
    ];
  }

  const payload = {
    model: modelId,
    input: {
      messages: [
        {
          role: 'user',
          content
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

// 4. Vision Models — async fallback (text2image/image-synthesis)
async function testWan25ModelAsync(modelId) {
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
        return {
          success: true,
          message: 'Image generated successfully (async)',
          status: response.status
        };
      }
      return {
        success: false,
        error: `[async] ${result.error || 'Polling failed'}`,
        status: response.status
      };
    }
    return {
      success: false,
      error: `[async] ${data.error?.message || data.message || 'Unknown error'}`,
      status: response.status
    };
  } catch (error) {
    return { success: false, error: `[async] ${error.message}`, status: 0 };
  }
}

function looksLikeWrongEndpoint(testResult) {
  if (!testResult || testResult.success) return false;
  const err = (testResult.error || '').toLowerCase();
  return (
    testResult.status === 404 ||
    err.includes('not supported') ||
    err.includes('invalid model') ||
    err.includes('model not exist') ||
    err.includes('unsupported model')
  );
}

// 5. Vision Models — router
async function testVisionModel(modelId) {
  // qwen-image* family
  if (modelId.startsWith('qwen-image')) {
    return await testQwenImageModel(modelId);
  }

  // wan2.6 family
  if (modelId.startsWith('wan2.6')) {
    return await testWan26Model(modelId);
  }

  // Everything else — try sync first, fall back to async
  const syncResult = await testQwenImageModel(modelId);
  if (syncResult.success) return syncResult;

  if (looksLikeWrongEndpoint(syncResult)) {
    const asyncResult = await testWan25ModelAsync(modelId);
    if (asyncResult.success) return asyncResult;
    return {
      success: false,
      error: `[sync] ${syncResult.error} | [async] ${asyncResult.error}`,
      status: syncResult.status,
    };
  }

  return syncResult;
}

// 6. Video Models (Wan & HappyHorse) — FIXED with correct formats
async function testVideoModel(modelId) {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`;

  let payload;

  // HappyHorse 1.1 T2V (text-to-video)
  if (modelId === 'happyhorse-1.1-t2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A miniature city built from cardboard and bottle caps comes to life at night. A cardboard train slowly passes through, with small lights dotting the scene and illuminating the way ahead."
      },
      parameters: {
        resolution: "720P",
        ratio: "16:9",
        duration: 5
      }
    };
  }
  // HappyHorse 1.1 I2V (image-to-video with first_frame)
  else if (modelId === 'happyhorse-1.1-i2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // HappyHorse 1.0 T2V
  else if (modelId === 'happyhorse-1.0-t2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A simple scene: a red ball bouncing on a wooden floor, slow motion"
      },
      parameters: {
        resolution: "720P",
        ratio: "16:9",
        duration: 5
      }
    };
  }
  // HappyHorse 1.0 I2V
  else if (modelId === 'happyhorse-1.0-i2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // HappyHorse 1.0 R2V (reference-to-video with first_frame)
  else if (modelId === 'happyhorse-1.0-r2v' || modelId === 'happyhorse-1.1-r2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // HappyHorse 1.0 Video Edit
  else if (modelId === 'happyhorse-1.0-video-edit') {
    payload = {
      model: modelId,
      input: {
        prompt: "Make the scene more colorful and add more lights",
        media: [
          {
            type: "video",
            url: "https://example.com/sample-video.mp4"
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.7 I2V with first_frame + driving_audio
  else if (modelId === 'wan2.7-i2v-2026-04-25' || modelId === 'wan2.7-i2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A scene of urban fantasy art. A dynamic graffiti art character. A boy made of spray paint comes to life on a concrete wall. He sings an English rap song at high speed while striking a classic, energetic rapper pose.",
        media: [
          {
            type: "first_frame",
            url: "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20250925/wpimhv/rap.png"
          },
          {
            type: "driving_audio",
            url: "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20250925/ozwpvi/rap.mp3"
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 10,
        prompt_extend: true,
        watermark: true
      }
    };
  }
  // Wan2.7 T2V (text-to-video)
  else if (modelId === 'wan2.7-t2v' || modelId === 'wan2.7-t2v-2026-04-25') {
    payload = {
      model: modelId,
      input: {
        prompt: "A serene beach scene at sunset with gentle waves, warm golden light, and a calm atmosphere."
      },
      parameters: {
        resolution: "720P",
        duration: 5,
        prompt_extend: true,
        watermark: false
      }
    };
  }
  // Wan2.7 R2V (reference-to-video)
  else if (modelId === 'wan2.7-r2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.7 Video Edit
  else if (modelId === 'wan2.7-videoedit') {
    payload = {
      model: modelId,
      input: {
        prompt: "Make the scene more colorful",
        media: [
          {
            type: "video",
            url: "https://example.com/sample-video.mp4"
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.6 T2V (text-to-video)
  else if (modelId === 'wan2.6-t2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A serene beach scene at sunset with gentle waves, warm golden light, and a calm atmosphere."
      },
      parameters: {
        resolution: "720P",
        duration: 5,
        prompt_extend: true,
        watermark: false
      }
    };
  }
  // Wan2.6 I2V (image-to-video)
  else if (modelId === 'wan2.6-i2v' || modelId === 'wan2.6-i2v-flash') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.5 T2V (text-to-video)
  else if (modelId === 'wan2.5-t2v-preview') {
    payload = {
      model: modelId,
      input: {
        prompt: "A serene beach scene at sunset with gentle waves, warm golden light, and a calm atmosphere."
      },
      parameters: {
        resolution: "720P",
        duration: 5,
        prompt_extend: true,
        watermark: false
      }
    };
  }
  // Wan2.5 I2V (image-to-video)
  else if (modelId === 'wan2.5-i2v-preview') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.5 I2I (image-to-image)
  else if (modelId === 'wan2.5-i2i-preview') {
    payload = {
      model: modelId,
      input: {
        prompt: "Make the scene more colorful and add more lights",
        media: [
          {
            type: "image",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.2 T2V Plus
  else if (modelId === 'wan2.2-t2v-plus') {
    payload = {
      model: modelId,
      input: {
        prompt: "A serene beach scene at sunset with gentle waves, warm golden light, and a calm atmosphere."
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.2 I2V Plus
  else if (modelId === 'wan2.2-i2v-plus' || modelId === 'wan2.2-i2v-flash') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.1 T2V Plus / Turbo
  else if (modelId === 'wan2.1-t2v-plus' || modelId === 'wan2.1-t2v-turbo') {
    payload = {
      model: modelId,
      input: {
        prompt: "A serene beach scene at sunset with gentle waves, warm golden light, and a calm atmosphere."
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.1 I2V Plus / Turbo
  else if (modelId === 'wan2.1-i2v-plus' || modelId === 'wan2.1-i2v-turbo') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.1 R2V
  else if (modelId === 'wan2.1-r2v') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.1 Vace Plus
  else if (modelId === 'wan2.1-vace-plus') {
    payload = {
      model: modelId,
      input: {
        prompt: "Make the character dance more energetically",
        media: [
          {
            type: "video",
            url: "https://example.com/sample-video.mp4"
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.1 KF2V Plus
  else if (modelId === 'wan2.1-kf2v-plus') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          },
          {
            type: "keyframe",
            url: "https://example.com/keyframe.png"
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.2 Animate Move / Mix
  else if (modelId === 'wan2.2-animate-move' || modelId === 'wan2.2-animate-mix') {
    payload = {
      model: modelId,
      input: {
        prompt: "Make the character dance more energetically",
        media: [
          {
            type: "video",
            url: "https://example.com/sample-video.mp4"
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.6 R2V / R2V Flash
  else if (modelId === 'wan2.6-r2v' || modelId === 'wan2.6-r2v-flash') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.7 Image Pro
  else if (modelId === 'wan2.7-image-pro') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Wan2.7 Image
  else if (modelId === 'wan2.7-image') {
    payload = {
      model: modelId,
      input: {
        prompt: "A cat running on the grass",
        media: [
          {
            type: "first_frame",
            url: TEST_FIRST_FRAME_URL
          }
        ]
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
  }
  // Default fallback
  else {
    payload = {
      model: modelId,
      input: {
        prompt: "A simple scene: a red ball bouncing on a wooden floor, slow motion"
      },
      parameters: {
        resolution: "720P",
        duration: 5
      }
    };
    
    if (modelId.startsWith('happyhorse')) {
      payload.parameters.ratio = '16:9';
    }
    if (modelId.startsWith('wan')) {
      payload.parameters.prompt_extend = true;
      payload.parameters.watermark = false;
    }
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

// 7. Multi-modal Models
async function testMultimodalModel(modelId) {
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

// 8. Audio Models — FIXED fun-music-v1
async function testAudioModel(modelId) {
  // Music generation (fun-music-v1) - fixed with correct endpoint
  if (modelId === 'fun-music-v1') {
    const url = `https://dashscope.aliyuncs.com/api/v1/services/audio/music/generation`;
    
    const payload = {
      model: modelId,
      input: {
        prompt: 'Fresh summer folk song, acoustic guitar and harmonica accompaniment, upbeat tempo, suitable as background music for travel vlogs',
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

  if (modelId.includes('asr') || modelId.includes('fun-asr')) {
    return {
      success: false,
      error: 'File upload required - not tested',
      status: 0
    };
  }

  if (modelId.includes('tts') || modelId.includes('cosyvoice')) {
    return {
      success: false,
      error: 'TTS requires audio output - not tested',
      status: 0
    };
  }

  if (modelId.includes('realtime') || modelId.includes('livetranslate')) {
    return {
      success: false,
      error: 'WebSocket required - not tested via HTTP',
      status: 0
    };
  }

  return { success: false, error: 'Unknown audio model type', status: 0 };
}

// 9. Embedding / Rerank Models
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

    const errMsg = data.error?.message || data.message || 'Unknown error';

    if (response.status === 404 || /unsupported model/i.test(errMsg)) {
      return await testNativeEmbeddingOrRerank(modelId);
    }

    return { success: false, error: errMsg, status: response.status };
  } catch (error) {
    return { success: false, error: error.message, status: 0 };
  }
}

async function testNativeEmbeddingOrRerank(modelId) {
  if (modelId.includes('rerank')) {
    const url = `${BASE_URL}/api/v1/services/rerank/text-rerank/text-rerank`;
    const payload = {
      model: modelId,
      input: {
        query: 'What is the capital of France?',
        documents: [
          'Paris is the capital of France.',
          'Berlin is the capital of Germany.',
        ],
      },
      parameters: { return_documents: false, top_n: 2 },
    };
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: aliHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (response.ok && data.output?.results) {
        return {
          success: true,
          message: `[native rerank] ${data.output.results.length} results`,
          status: response.status,
        };
      }
      return {
        success: false,
        error: `[native rerank] ${data.message || data.code || 'Unknown error'}`,
        status: response.status,
      };
    } catch (error) {
      return { success: false, error: `[native rerank] ${error.message}`, status: 0 };
    }
  }

  // tongyi-embedding-vision-* — native multimodal embedding endpoint.
  const url = `${BASE_URL}/api/v1/services/embeddings/multimodal-embedding/multimodal-embedding`;
  let imageUrl;
  try {
    imageUrl = getTestImageDataUrl();
  } catch (err) {
    return { success: false, error: err.message, status: 0 };
  }
  const payload = {
    model: modelId,
    input: [{ image: imageUrl }],
  };
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: aliHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (response.ok && data.output) {
      return {
        success: true,
        message: '[native multimodal embedding] OK',
        status: response.status,
      };
    }
    return {
      success: false,
      error: `[native multimodal embedding] ${data.message || data.code || 'Unknown error'}`,
      status: response.status,
    };
  } catch (error) {
    return { success: false, error: `[native multimodal embedding] ${error.message}`, status: 0 };
  }
}

// ── Model Router ──────────────────────────────────────────────────────────

async function testModel(modelId, category) {
  // Route video models to the video test function
  const isVideoModel = modelId.includes('video') || 
                       modelId.includes('t2v') || 
                       modelId.includes('i2v') || 
                       modelId.includes('r2v') ||
                       modelId.startsWith('happyhorse') ||
                       modelId.includes('animate');
  
  if (isVideoModel && category === 'vision') {
    return await testVideoModel(modelId);
  }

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
  console.log('\n🚀 Testing Previously Failed Models - Singapore Region (v3)\n');
  console.log('='.repeat(80));
  console.log(`📍 Workspace: ${WORKSPACE_ID}`);
  console.log(`🔗 Base URL: ${BASE_URL}`);
  console.log(`🖼️  Test image: ${LOCAL_IMAGE_PATH}`);
  console.log(`🎬 Test first frame: ${TEST_FIRST_FRAME_URL}`);
  console.log('='.repeat(80));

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

  if (!fs.existsSync(LOCAL_IMAGE_PATH)) {
    console.log(`⚠️  Warning: test image not found at ${LOCAL_IMAGE_PATH}.`);
    console.log(`   Image-dependent models (qwen-image-edit*, qwen-vl-ocr*, tongyi-embedding-vision-*)`);
    console.log(`   will fail until you set TEST_IMAGE_PATH to a real image file.\n`);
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

  console.log('\n' + '='.repeat(80));
  console.log(`📊 FAILED MODELS RETEST SUMMARY (v3)`);
  console.log('='.repeat(80));
  console.log(`   Total Models Retested: ${results.total}`);
  console.log(`   ✅ Now Working: ${results.working.length}`);
  console.log(`   ❌ Still Failed: ${results.failed.length}`);
  console.log(`   Success Rate: ${((results.working.length / results.tested) * 100).toFixed(1)}%`);

  // ── Generate Report ──────────────────────────────────────────────────────

  let report = '';
  report += '='.repeat(80) + '\n';
  report += 'FAILED MODELS RETEST REPORT (v3)\n';
  report += `Generated: ${new Date().toISOString()}\n`;
  report += `Workspace: ${WORKSPACE_ID}\n`;
  report += `Base URL: ${BASE_URL}\n`;
  report += `Test image: ${LOCAL_IMAGE_PATH}\n`;
  report += '='.repeat(80) + '\n\n';

  report += '📊 SUMMARY\n';
  report += '-'.repeat(40) + '\n';
  report += `  Total Models Retested: ${results.total}\n`;
  report += `  ✅ Now Working: ${results.working.length}\n`;
  report += `  ❌ Still Failed: ${results.failed.length}\n`;
  report += `  Success Rate: ${((results.working.length / results.tested) * 100).toFixed(1)}%\n`;

  report += '\n\n✅ NEWLY WORKING MODELS\n';
  report += '-'.repeat(40) + '\n';
  if (results.working.length === 0) {
    report += '  (none - all models still failing)\n';
  } else {
    for (const m of results.working) {
      report += `    ✅ ${m.id} (${m.category}) - ${m.message}\n`;
    }
  }

  report += '\n\n❌ STILL FAILED MODELS\n';
  report += '-'.repeat(40) + '\n';
  if (results.failed.length === 0) {
    report += '  (none - all models now working!)\n';
  } else {
    for (const m of results.failed) {
      report += `    ❌ ${m.id} (${m.category}) - ${m.error}\n`;
    }
  }

  report += '\n' + '='.repeat(80) + '\n';
  report += 'END OF REPORT\n';
  report += '='.repeat(80) + '\n';

  fs.writeFileSync('test-report-failed-retest-v3.txt', report);
  console.log('\n📄 Report saved to test-report-failed-retest-v3.txt');

  return results;
}

// ── Run Tests ────────────────────────────────────────────────────────────

console.log('\n🔍 Retesting Previously Failed Models (v3)\n');
console.log(`   API Key: ${API_KEY.includes('yyyyyy') ? '❌ Not set' : '✅ Set'}`);
console.log(`   Workspace: ${WORKSPACE_ID}`);
console.log(`   Models to retest: ${Object.values(FAILED_MODELS).reduce((acc, arr) => acc + arr.length, 0)}`);
console.log('\n');

runTests().catch(console.error);
