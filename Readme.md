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

This proxy includes all models that have confirmed new-user free trial quota in the Singapore region:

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

## Deployment on Railway

1. **Create a new project** on Railway
2. **Connect your GitHub repository** or deploy directly from this code
3. **Add the required environment variable:**
   - `ALIBABA_API_KEY`: Your Alibaba Cloud API key from DashScope
4. **Deploy** - Railway will automatically build and deploy the project

## Local Development

```bash
# Install dependencies
npm install

# Create a .env file with your API key
echo "ALIBABA_API_KEY=your-api-key-here" > .env

# Start the server
npm start

# Or with auto-reload for development
npm run dev
```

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
