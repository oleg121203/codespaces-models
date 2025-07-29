# Examples

This directory contains practical examples of using the Models MCP Server.

## Files

- [`basic_inference.md`](basic_inference.md) - Basic model inference examples
- [`multimodal_examples.md`](multimodal_examples.md) - Image processing and multimodal AI
- [`comparison_examples.md`](comparison_examples.md) - Model comparison workflows
- [`rating_examples.md`](rating_examples.md) - Rating system usage
- [`integration_examples.md`](integration_examples.md) - Integration with VS Code/Copilot Chat
- [`automation_examples.md`](automation_examples.md) - Automated workflows and scripts

## Quick Start

1. Start the MCP server:
   ```bash
   ./models-mcp-server stdio
   ```

2. Use any MCP client to connect and call tools

3. Try the examples in order of complexity

## Environment Setup

Make sure you have the required environment variables set:

```bash
export MODELS_MCP_TOKENS_GITHUB="your_github_token"
export MODELS_MCP_TOKENS_OPENAI="your_openai_api_key"
export MODELS_MCP_DEFAULT_MODEL="gpt-4o-mini"
export MODELS_MCP_TOOLSETS="models,multimodal,rating,validation"
```
