#!/bin/bash
set -e  # Зупинка при помилках

# Enhanced MCP Setup Script
echo "🚀 Setting up Enhanced MCP environment..."

# Завантаження .env файлу якщо він існує
if [ -f "/workspaces/codespaces-models/.env" ]; then
    source /workspaces/codespaces-models/.env
    echo "✅ Завантажено змінні з .env файлу"
fi

# Запускаємо валідацію токена
/workspaces/codespaces-models/.devcontainer/validate_token.sh

# Встановлення Enhanced MCP розширення
echo "📦 Installing Enhanced MCP Extension..."

# Перевірка середовища
if [ -n "$CODESPACES" ]; then
    echo "🌐 Running in GitHub Codespaces - extensions managed via devcontainer.json"
elif command -v code >/dev/null 2>&1; then
    echo "🔧 VS Code CLI available, installing extension..."
    cd /workspaces/codespaces-models/copilot-mcp-extension
    if [ -f "copilot-mcp-enhanced-1.0.0.vsix" ]; then
        code --install-extension copilot-mcp-enhanced-1.0.0.vsix --force
        echo "✅ Enhanced MCP Extension installed"
    else
        echo "❌ Enhanced MCP Extension VSIX not found"
    fi
else
    echo "⚠️  VS Code CLI not available in container"
    echo "📝 Extension should be installed via devcontainer.json or manually"
fi

# Запуск MCP Server
echo "🔄 Starting MCP Server..."
cd /workspaces/codespaces-models/github-models-mcp-server

# Перевірка чи існує необхідний модуль
if [ -d "github_models_mcp" ]; then
    python -m github_models_mcp.gui.app &
    MCP_PID=$!
    echo $MCP_PID > /tmp/mcp_server.pid
    
    # Перевірка запуску
    sleep 5
    if curl -s http://localhost:5001 > /dev/null; then
        echo "✅ MCP Server started successfully (PID: $MCP_PID)"
    else
        echo "❌ MCP Server failed to start"
        exit 1
    fi
else
    echo "❌ MCP Server module not found"
    exit 1
fi

echo "🎉 Enhanced MCP setup complete!"
echo "📝 Available commands:"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select AI Model'"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Chat with Agent'"
echo "🌐 Web interface: http://localhost:5001"
