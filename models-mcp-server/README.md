# Models MCP Server

A comprehensive Model Context Protocol (MCP) server for AI model management, multimodal capabilities, and intelligent rating systems.

## Features

### 🧠 Model Management
- **Multi-provider support**: GitHub Models, OpenAI, Anthropic, Mistral
- **Automatic model selection**: Intelligent model routing based on task requirements
- **Model comparison**: A/B testing and performance comparison
- **Cost optimization**: Cost-aware model selection and usage tracking

### 🔄 Multimodal Capabilities
- **Image processing**: OCR, image analysis, description generation
- **Vision-to-code**: Generate code from UI screenshots and wireframes
- **Document processing**: Extract structured data from documents
- **Content analysis**: Object detection, safety assessment, brand recognition

### ⭐ Rating & Analytics System
- **User feedback integration**: Collect and analyze user ratings
- **Performance tracking**: Latency, cost, and quality metrics
- **Trend analysis**: Performance trends over time
- **Task-specific ratings**: Performance by task type (coding, vision, etc.)

### ✅ Validation & Testing
- **Response validation**: Safety, accuracy, relevance, coherence checks
- **Model testing suites**: Comprehensive testing frameworks
- **Bias evaluation**: Multi-dimensional bias assessment
- **Capability validation**: Verify claimed model capabilities

## Installation

### Prerequisites
- Go 1.23 or later
- Valid API tokens for desired providers

### Building from Source

```bash
# Clone the repository
git clone https://github.com/oleg121203/models-mcp-server.git
cd models-mcp-server

# Install dependencies
go mod download

# Build the server
go build -o models-mcp-server ./cmd/models-mcp-server

# Run the server
./models-mcp-server stdio
```

### Environment Variables

Create a `.env` file or set environment variables:

```bash
# Provider API Keys
export MODELS_MCP_TOKENS_GITHUB="your_github_token"
export MODELS_MCP_TOKENS_OPENAI="your_openai_api_key"
export MODELS_MCP_TOKENS_ANTHROPIC="your_anthropic_api_key"
export MODELS_MCP_TOKENS_MISTRAL="your_mistral_api_key"

# Server Configuration
export MODELS_MCP_DEFAULT_MODEL="gpt-4o-mini"
export MODELS_MCP_MODEL_AUTO_SELECTION="true"
export MODELS_MCP_ENABLE_RATING_SYSTEM="true"
export MODELS_MCP_RATING_STORE_PATH="./rating_store.json"

# Toolsets to enable
export MODELS_MCP_TOOLSETS="models,multimodal,rating,validation"
```

## Usage

### Basic Model Inference

```javascript
// Using the MCP client
const response = await mcpClient.callTool("model_inference", {
  model: "gpt-4o-mini",
  messages: [
    { role: "user", content: "Explain quantum computing" }
  ],
  parameters: {
    temperature: 0.7,
    max_tokens: 500
  }
});
```

### Multimodal Image Analysis

```javascript
const imageAnalysis = await mcpClient.callTool("process_image", {
  image: "base64_encoded_image_data",
  task: "describe",
  detail_level: "high"
});
```

### Model Comparison

```javascript
const comparison = await mcpClient.callTool("compare_models", {
  models: ["gpt-4o-mini", "claude-3.5-sonnet", "mistral-large"],
  prompt: "Write a Python function to calculate fibonacci numbers",
  evaluation_criteria: {
    metrics: ["accuracy", "latency", "cost"],
    weights: { accuracy: 0.5, latency: 0.3, cost: 0.2 }
  }
});
```

### Automatic Model Selection

```javascript
const recommendations = await mcpClient.callTool("auto_select_model", {
  messages: [
    { role: "user", content: "Generate React component for a todo list" }
  ],
  criteria: {
    priority: "quality",
    required_capabilities: ["function_calling"]
  },
  limit: 3
});
```

### Rating a Model Response

```javascript
await mcpClient.callTool("rate_model_response", {
  model_id: "gpt-4o-mini",
  rating: 4.5,
  response_content: "The model's response...",
  prompt: "Original prompt...",
  feedback: "Great explanation but could be more concise"
});
```

## Integration with VS Code / Copilot Chat

### Configuration

Add to your VS Code settings:

```json
{
  "mcpServers": {
    "models": {
      "command": "/path/to/models-mcp-server",
      "args": ["stdio"],
      "env": {
        "MODELS_MCP_TOKENS_GITHUB": "${env:GITHUB_TOKEN}",
        "MODELS_MCP_TOKENS_OPENAI": "${env:OPENAI_API_KEY}",
        "MODELS_MCP_TOOLSETS": "models,multimodal,rating,validation"
      }
    }
  }
}
```

### Using in Copilot Chat

```
@models Run inference with gpt-4o: "Explain machine learning concepts"

@models Compare models gpt-4o-mini and claude-3.5-sonnet for code generation

@models Process this image and extract all visible text

@models Get top-rated models for vision tasks

@models Validate this response for safety and accuracy
```

## Available Tools

### Models Toolset

| Tool | Description |
|------|-------------|
| `model_inference` | Run inference on AI models with multimodal support |
| `compare_models` | Compare responses from multiple models |
| `list_models` | List all available AI models with filtering |
| `auto_select_model` | Automatically select the best model for a task |
| `rate_model_response` | Rate a model response to improve recommendations |
| `get_model_analytics` | Get detailed analytics for a model |
| `get_model_recommendations` | Get personalized model recommendations |

### Multimodal Toolset

| Tool | Description |
|------|-------------|
| `process_image` | Process and analyze images with AI models |
| `generate_image_description` | Generate detailed descriptions of images |
| `extract_text_from_image` | Extract text from images (OCR) |
| `analyze_image_content` | Analyze image content for objects, people, emotions |
| `compare_images` | Compare multiple images for similarities/differences |
| `image_to_code` | Generate code from UI screenshots or wireframes |
| `generate_alt_text` | Generate accessibility alt text for images |
| `process_document` | Process document images and extract structured data |

### Rating Toolset

| Tool | Description |
|------|-------------|
| `get_top_models` | Get top-rated models based on criteria |
| `get_model_analytics` | Get comprehensive analytics for a model |
| `compare_model_ratings` | Compare ratings between multiple models |
| `get_rating_trends` | Get rating trends over time for models |
| `export_rating_data` | Export rating data for analysis |

### Validation Toolset

| Tool | Description |
|------|-------------|
| `validate_model_response` | Validate responses for quality, safety, accuracy |
| `run_model_test_suite` | Run comprehensive test suites |
| `check_model_safety` | Check responses for safety and content policies |
| `benchmark_model` | Benchmark model performance |
| `validate_model_capabilities` | Validate claimed model capabilities |
| `test_model_consistency` | Test model consistency across runs |
| `evaluate_model_bias` | Evaluate model responses for bias |

## Architecture

```mermaid
graph TD
    A[VS Code/Copilot Chat] --> B[MCP Protocol]
    B --> C[Models MCP Server]
    C --> D[Model Manager]
    C --> E[Rating System]
    C --> F[Auto Selector]
    
    D --> G[GitHub Provider]
    D --> H[OpenAI Provider]
    D --> I[Anthropic Provider]
    
    E --> J[File Store]
    F --> K[Selection Rules]
    
    C --> L[Toolsets]
    L --> M[Models Tools]
    L --> N[Multimodal Tools]
    L --> O[Rating Tools]
    L --> P[Validation Tools]
```

## Configuration

### Model Endpoints

```bash
export MODELS_MCP_MODEL_ENDPOINTS_GITHUB="https://models.inference.ai.azure.com"
export MODELS_MCP_MODEL_ENDPOINTS_OPENAI="https://api.openai.com/v1"
export MODELS_MCP_MODEL_ENDPOINTS_ANTHROPIC="https://api.anthropic.com"
export MODELS_MCP_MODEL_ENDPOINTS_MISTRAL="https://api.mistral.ai/v1"
```

### Auto-Selection Rules

The auto-selector uses weighted rules to choose optimal models:

- **Task Compatibility** (30%): How well suited the model is for the task
- **Performance Rating** (25%): Historical user ratings and performance
- **Latency Optimization** (20%): Response time considerations
- **Cost Efficiency** (15%): Cost-per-token optimization
- **Capability Match** (10%): Required features (vision, function calling)

### Rating System

The rating system tracks:
- User ratings (1-5 scale)
- Automatic quality scores
- Performance metrics (latency, cost, token usage)
- Task-specific performance
- Success rates and trends

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

- GitHub Issues: Report bugs and feature requests
- Documentation: See `/docs` directory
- Examples: See `/examples` directory

## Roadmap

- [ ] Additional model providers (Cohere, Together AI)
- [ ] Real-time streaming support
- [ ] Advanced bias detection algorithms
- [ ] Integration with more MCP clients
- [ ] Web dashboard for analytics
- [ ] Model fine-tuning recommendations
- [ ] Advanced multimodal capabilities (audio, video)
- [ ] Federated learning support
- [ ] Custom model deployment
