#!/bin/bash

# Enhanced MCP Setup Script
echo "🚀 Setting up Enhanced MCP environment..."

# Встановлення Enhanced MCP розширення
echo "📦 Installing Enhanced MCP Extension..."
cd /workspaces/codespaces-models/copilot-mcp-extension
if [ -f "copilot-mcp-enhanced-1.0.0.vsix" ]; then
    code --install-extension copilot-mcp-enhanced-1.0.0.vsix --force
    echo "✅ Enhanced MCP Extension installed"
else
    echo "❌ Enhanced MCP Extension VSIX not found"
fi

# Запуск MCP Server
echo "🔄 Starting MCP Server..."
cd /workspaces/codespaces-models/github-models-mcp-server
python -m github_models_mcp.gui.app &
MCP_PID=$!
echo $MCP_PID > /tmp/mcp_server.pid

# Перевірка запуску
sleep 5
if curl -s http://localhost:5001 > /dev/null; then
    echo "✅ MCP Server started successfully"
else
    echo "❌ MCP Server failed to start"
fi

echo "🎉 Enhanced MCP setup complete!"
echo "📝 Available commands:"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select AI Model'"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Chat with Agent'"
echo "🌐 Web interface: http://localhost:5001"
