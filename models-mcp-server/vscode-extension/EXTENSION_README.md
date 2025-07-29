# Models MCP Copilot Extension

A VS Code extension that integrates the Models MCP Server with GitHub Copilot Chat, providing intelligent AI model selection and management through natural chat commands.

## Features

🤖 **Copilot Chat Integration** - Access 20+ AI models through simple `@models` commands
🧠 **Intelligent Model Selection** - AI-powered recommendations based on your task requirements  
🔍 **Multi-Model Comparison** - Compare responses from different models side-by-side
⭐ **Community Ratings** - Rate models and see community feedback
⚙️ **Auto-Configuration** - Automatic server discovery and setup
📊 **Real-Time Status** - Live connection monitoring with status bar integration

## Quick Start

### 1. Prerequisites

- VS Code with GitHub Copilot Chat extension
- Models MCP Server (built from the parent project)
- GitHub token for accessing GitHub Models (optional)

### 2. Installation

The extension is currently in development. To install:

1. Open this folder in VS Code
2. Press `F5` to launch Extension Development Host
3. Configure the MCP server path in settings

### 3. Configuration

Open Command Palette (`Ctrl+Shift+P`) and run:
- **Models MCP: Configure** - Set up server path and GitHub token
- **Models MCP: Show Server Status** - Check connection status

Or configure manually in VS Code settings:
```json
{
    "models-mcp.serverPath": "/path/to/models-mcp-server",
    "models-mcp.autoStart": true,
    "models-mcp.githubToken": "your-github-token",
    "models-mcp.logLevel": "info"
}
```

## Usage

### Chat Commands

#### `@models inference "your prompt"`
Run inference with intelligent model selection.

**Example:**
```
@models inference "Write a Python function to calculate fibonacci numbers"
```

**Features:**
- Automatic model selection based on task type
- Shows selection reasoning and confidence score
- Displays usage statistics and cost estimation

#### `@models compare "your prompt"`
Compare responses from multiple models.

**Example:**
```
@models compare "Explain quantum computing in simple terms"
```

**Features:**
- Tests multiple models simultaneously
- Shows performance metrics (latency, tokens)
- Recommends the best model with reasoning

#### `@models rate <model-id> <1-5> [feedback]`
Rate a model based on your experience.

**Example:**
```
@models rate gpt-4o 5 Excellent for coding tasks
```

**Features:**
- Submit ratings to community system
- View current model ratings
- Improve future recommendations

#### `@models help`
Show all available commands and examples.

### Status Bar

The extension adds a status indicator to the VS Code status bar:
- 🟢 `$(robot) Models $(check)` - Connected to MCP server
- 🔴 `$(robot) Models $(x)` - Disconnected
- ⚠️ `$(robot) Models $(warning)` - Error state

Click the status bar item to see detailed server information.

## Architecture

```
VS Code Extension
├── Extension Host (extension.ts)
├── Copilot Chat Participant (copilot/chat.ts)
├── MCP Protocol Client (mcp/client.ts)
├── Transport Layer (mcp/transport.ts)
├── Configuration Manager (utils/config.ts)
└── Logging System (utils/logging.ts)
```

## Development

### Building

```bash
npm install
npm run compile
```

### Testing

```bash
npm run lint
npm run test
```

### Debugging

1. Open this folder in VS Code
2. Press `F5` to launch Extension Development Host
3. Set breakpoints in TypeScript source files
4. Use `@models` commands in Copilot Chat to test

## License

MIT License - see parent project for details.
