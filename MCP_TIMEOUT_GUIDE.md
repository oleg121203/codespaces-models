# MCP Timeout Configuration Guide

## Recommended timeout values for different scenarios:

### 🚀 Fast/Local Environment:

```json
{
  "models-mcp.initializationTimeout": 30000, // 30 seconds
  "models-mcp.requestTimeout": 15000 // 15 seconds
}
```

### 🌐 Standard/Cloud Environment (Current):

```json
{
  "models-mcp.initializationTimeout": 120000, // 120 seconds
  "models-mcp.requestTimeout": 60000 // 60 seconds
}
```

### 🐌 Slow/Development Environment:

```json
{
  "models-mcp.initializationTimeout": 180000, // 180 seconds (3 min)
  "models-mcp.requestTimeout": 120000 // 120 seconds (2 min)
}
```

## What each timeout controls:

### initializationTimeout:

- ⏰ How long to wait for MCP server to start and respond to "initialize"
- 🔄 Only happens when VS Code starts or reloads
- ❌ If exceeded: "Failed to activate Models MCP extension: Request timeout: initialize"

### requestTimeout:

- ⏰ How long to wait for each individual MCP command response
- 🔧 Happens every time you use an AI tool (list_models, model_inference, etc.)
- ❌ If exceeded: Individual command fails with timeout error

## Current status:

✅ Your current settings (120s/60s) are conservative and should work reliably
✅ These are appropriate for Codespaces environment
✅ You can reduce them later if MCP works stably

## Performance impact:

- ⚡ Shorter timeouts = faster error detection, but might fail on slow responses
- 🛡️ Longer timeouts = more reliable, but slower error feedback
