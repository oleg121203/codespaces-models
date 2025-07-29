# Configuration Templates

This directory contains pre-built configuration templates for common use cases.

## Available Templates

### Basic Templates
- `basic-chat.yaml` - Simple chat configuration with text processing
- `basic-analysis.yaml` - Basic content analysis pipeline
- `basic-generation.yaml` - Simple content generation setup

### Advanced Templates  
- `multimodal-analysis.yaml` - Comprehensive multimodal analysis pipeline
- `code-generation.yaml` - Specialized code generation configuration
- `document-processing.yaml` - Document processing and analysis
- `image-analysis.yaml` - Image processing and vision tasks
- `audio-processing.yaml` - Audio processing and transcription

### Canvas Templates
- `model-comparison.json` - Model comparison canvas layout
- `pipeline-builder.json` - Pipeline builder canvas interface
- `rating-dashboard.json` - Model rating dashboard
- `development-environment.json` - Full IDE canvas layout
- `collaboration-workspace.json` - Multi-user collaboration canvas

### Specialized Templates
- `cost-optimized.yaml` - Cost-optimized configuration for high-volume usage
- `performance-optimized.yaml` - Performance-optimized for low-latency scenarios
- `security-enhanced.yaml` - Security-enhanced configuration for sensitive data
- `enterprise.yaml` - Enterprise-grade configuration with full features

## Template Format

Templates use YAML format with variable placeholders:

```yaml
name: "{{.name}}"
description: "{{.description}}"
models:
  primary:
    provider: "{{.provider}}"
    model: "{{.model}}"
    max_tokens: {{.max_tokens}}
    temperature: {{.temperature}}
```

## Variables

Common template variables:
- `name` - Configuration name
- `description` - Configuration description  
- `provider` - Model provider (github, openai, anthropic, etc.)
- `model` - Specific model name
- `max_tokens` - Maximum tokens per request
- `temperature` - Model temperature setting
- `use_caching` - Enable/disable caching
- `security_level` - Security level (basic, enhanced, enterprise)

## Usage

Templates can be instantiated via:
1. REST API endpoints
2. MCP toolset commands
3. VS Code extension
4. Direct programmatic access

See the API documentation for detailed usage instructions.
