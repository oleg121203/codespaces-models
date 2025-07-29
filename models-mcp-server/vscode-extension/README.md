# Models MCP Copilot Extension

A VS Code extension that integrates with the Models MCP Server to provide AI model management and intelligent selection through GitHub Copilot Chat.

## Features

### 🤖 Copilot Chat Integration
- **`@models inference`** - Run inference with automatically selected optimal models
- **`@models compare`** - Compare responses from multiple models side-by-side
- **`@models rate`** - Rate models and provide feedback to improve recommendations
- **`@models configure`** - Configure multimodal systems and pipelines (coming soon)
- **`@models analyze-image`** - Analyze images with vision-capable models (coming soon)

### ⚙️ Intelligent Model Selection
- Automatic selection of optimal models based on task requirements
- Cost, performance, and capability-aware recommendations
- User preference learning and personalization
- Real-time model availability checking

### 📊 Model Management
- Support for 20+ models from GitHub Models (OpenAI, Anthropic, Meta, Mistral, Cohere, AI21)
- Real-time model discovery and updates
- Performance tracking and analytics
- Community ratings and feedback

## Installation

### Prerequisites
1. **VS Code** 1.85.0 or higher
2. **GitHub Copilot** extension enabled
3. **Models MCP Server** built and available

### Setup
1. Install this extension in VS Code
2. Configure the MCP server path in settings:
   ```
   Ctrl+Shift+P → "Models MCP: Configure"
   ```
3. Optionally set your GitHub token for accessing GitHub Models
4. The extension will auto-start the MCP server when VS Code opens

## Usage

### Basic Inference
```
@models inference "Write a Python function to calculate fibonacci numbers"
```

### Model Comparison
```
@models compare "Explain quantum computing in simple terms"
```

### Rate a Model
```
@models rate gpt-4o 5 Excellent for coding tasks
```

### Get Help
```
@models help
```

## Configuration

### Settings
- **`models-mcp.serverPath`** - Path to the Models MCP Server executable
- **`models-mcp.serverArgs`** - Arguments to pass to the MCP server
- **`models-mcp.autoStart`** - Automatically start the MCP server (default: true)
- **`models-mcp.logLevel`** - Log level (debug, info, warn, error)
- **`models-mcp.githubToken`** - GitHub token for accessing GitHub Models

### Commands
- **Models MCP: Configure** - Open configuration dialog
- **Models MCP: Refresh Models** - Refresh available models
- **Models MCP: Show Server Status** - Display server connection status

## Development

### Building the Extension
```bash
cd vscode-extension
npm install
npm run compile
```

### Running in Development
1. Open the extension project in VS Code
2. Press F5 to launch a new Extension Development Host
3. Test the extension in the new window

### Packaging
```bash
npm install -g vsce
vsce package
```

## Architecture

The extension consists of several key components:

- **`extension.ts`** - Main extension entry point and lifecycle management
- **`mcp/client.ts`** - MCP protocol client for server communication
- **`mcp/transport.ts`** - Transport layer (stdio) for MCP communication
- **`copilot/chat.ts`** - Copilot Chat participant implementation
- **`utils/config.ts`** - Configuration management
- **`utils/logging.ts`** - Logging utilities

## Troubleshooting

### Common Issues

**Extension not activating:**
- Check that VS Code version is 1.85.0 or higher
- Ensure GitHub Copilot extension is installed and enabled

**MCP Server connection failed:**
- Verify the server path is correct in settings
- Check that the Models MCP Server is built and executable
- Review the extension logs in the Output panel

**No models available:**
- Ensure GitHub token is configured (if using GitHub Models)
- Check network connectivity
- Try refreshing models with the command

### Debug Logs
1. Open Output panel (`Ctrl+Shift+U`)
2. Select "Models MCP - ModelsExtension" from the dropdown
3. Set log level to "debug" in settings for verbose output

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
