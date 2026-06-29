# Alibaba Cloud Model Studio Proxy

A proxy server that provides access to Alibaba Cloud's Model Studio (DashScope) models with free trial quota support and real-time usage tracking.

## Features

- ✅ Full catalogue of Alibaba Cloud models with free trial quota
- ✅ Direct API integration with Alibaba Cloud (no simulation)
- ✅ Per-model usage tracking (requests, tokens in/out, errors)
- ✅ Server-side API key management (no client exposure)
- ✅ Health checks and model listing endpoints
- ✅ Support for chat and embedding models
- ✅ Beautiful web UI for testing models

## Usage Tracking

The proxy tracks actual API usage per model:

- **Total Requests**: Number of successful API calls
- **Input Tokens**: Total prompt tokens consumed
- **Output Tokens**: Total completion tokens generated
- **Total Tokens**: Combined input + output tokens
- **Errors**: Number of failed requests
- **Last Used**: Timestamp of most recent request

### Endpoints

- `GET /usage` - Get usage statistics for all models
- `GET /usage/:modelId` - Get usage for a specific model

Usage data is stored in-memory (for production, replace with Redis/PostgreSQL).

## Free Trial Models

This proxy includes all models that have confirmed new-user free trial quota:

### Chat Models
- Qwen3-Max
- Qwen3.5-Plus
- Qwen3.5-Flash
- Qwen-Max
- Qwen-Plus
- Qwen-Flash
- Qwen-Turbo

### Reasoning Models
- QwQ-Plus

### Vision Models
- Qwen3-VL-Plus
- Qwen3-VL-Flash
- Qwen-VL-Max
- Qwen-VL-Plus
- QVQ-Max

### Omni Models
- Qwen3.5-Omni-Plus
- Qwen3.5-Omni-Flash
- Qwen-Omni-Turbo

### Code Models
- Qwen3-Coder-Plus
- Qwen3-Coder-Flash
- Qwen3-Coder-Next

### Embedding Models
- Text-Embedding-V4 (check quota status)
- Text-Embedding-V3 (check quota status)

### Image & Audio Models
- Qwen-Image-2.0-Pro
- Qwen-Image
- Qwen-TTS
- Qwen3-TTS
- Qwen3-ASR-Flash

## API Endpoints

### Required Configuration

This server always calls the **Singapore region** workspace-specific endpoint
(`https://{ALIBABA_WORKSPACE_ID}.ap-southeast-1.maas.aliyuncs.com`). Two environment
variables are required — there is no working default for either:

```bash
ALIBABA_API_KEY_SINGAPORE=sk-sg-xxxxxxxxxxxxxxxxxxxx   # from https://bailian.console.aliyun.com/
ALIBABA_WORKSPACE_ID=ws-xxxxxxxxxxxxxxxx               # from the Workspace Management page in the Model Studio console
```

If `ALIBABA_WORKSPACE_ID` is not set, the server will log a warning on startup and
all upstream calls will fail (this is intentional — there is no shared/global
workspace to fall back to; every Alibaba Cloud account has its own).

## Deployment on Railway

1. **Create a new project** on Railway
2. **Connect your GitHub repository** or deploy directly from this code
3. **Add the required environment variables:**
   - `ALIBABA_API_KEY_SINGAPORE`: Your Alibaba Cloud API key from DashScope (get it from https://bailian.console.aliyun.com/)
   - `ALIBABA_WORKSPACE_ID`: Your workspace ID, found on the Workspace Management page in the Model Studio console
4. **Deploy** - Railway will automatically build and deploy the project

### Troubleshooting 401/Configuration Errors

If you're getting a 401 "Incorrect API key provided" error, or a "url error, please check url" error from Alibaba:

1. **Verify your API key**: Make sure you copied it correctly from the [Alibaba Cloud console](https://bailian.console.aliyun.com/)
2. **Verify your workspace ID**: `ALIBABA_WORKSPACE_ID` must be set to *your own* workspace ID (Workspace Management page in the console) — there is no working default
3. **Match key and workspace to the same account/region**: a key created under one workspace will not work against a different `ALIBABA_WORKSPACE_ID`
4. **API key format**: Should start with `sk-` followed by alphanumeric characters
5. **Key permissions**: Ensure your API key has permissions for Model Studio/DashScope
6. **Restart after setting env vars**: In Railway, redeploy after adding/changing environment variables

## Local Development

```bash
# Install dependencies
npm install

# Create a .env file with your API key
cp .env.example .env
# Edit .env and add your actual API key

# Start the server
npm start

# Or with auto-reload for development
npm run dev
```

**Important**: Never commit your `.env` file to version control. The `.env.example` file is provided as a template.

## API Examples

### Chat Completions

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "qwen3-max",
    "messages": [
      {"role": "user", "content": "Hello!"}
    ]
  }'
```

### Get Usage Statistics

```bash
# All models
curl http://localhost:3000/usage

# Specific model
curl http://localhost:3000/usage/qwen3-max
```

### Embeddings

```bash
curl -X POST http://localhost:3000/v1/embeddings \
  -H "Content-Type: application/json" \
  -d '{
    "model": "text-embedding-v2",
    "input": "Hello world"
  }'
```
