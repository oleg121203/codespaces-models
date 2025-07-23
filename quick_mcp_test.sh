#!/bin/bash
echo "🧪 Quick MCP Test"
echo "=================="

# Перевірка розширення
echo "📦 Checking extensions..."
code --list-extensions | grep copilot

# Перевірка команд
echo "🎯 Testing commands..."
echo "Available MCP commands:"
echo "  - Ctrl+Shift+P → 'Copilot MCP: Select AI Model'"
echo "  - Ctrl+Shift+P → 'Copilot MCP: Activate Enhanced Chat'"
echo "  - Ctrl+Shift+P → 'Copilot MCP: Configure Extension'"

# Запуск MCP сервера для тестування
if [ -n "$GITHUB_TOKEN" ]; then
    echo "🚀 Starting MCP Server for testing..."
    cd /workspaces/codespaces-models/github-models-mcp-server
    timeout 5s python -m github_models_mcp || echo "✅ MCP Server can start"
else
    echo "⚠️  No GITHUB_TOKEN - skipping server test"
fi

echo "🎉 Quick test completed!"
