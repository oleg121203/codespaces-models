#!/bin/bash

echo "🧪 Testing Copilot MCP Enhanced..."

# Проверяем установлено ли расширение
echo "📦 Checking if extension is installed..."
code --list-extensions | grep copilot-mcp-enhanced || echo "❌ Extension not found in list"

# Проверяем файлы расширения
echo "📁 Checking extension files..."
ls -la ~/.vscode-server/extensions/ | grep copilot-mcp || echo "❌ Extension files not found"

# Проверяем GitHub токен
echo "🔑 Checking GitHub token..."
if [ -n "$GITHUB_TOKEN" ]; then
    echo "✅ GitHub token is set"
    echo "Token length: ${#GITHUB_TOKEN}"
else
    echo "❌ GitHub token not set"
fi

echo "✅ Basic checks complete"
echo ""
echo "🔧 To test the extension:"
echo "1. Open Command Palette (Ctrl+Shift+P)"
echo "2. Type 'Copilot MCP: Select Model'"
echo "3. Choose a model from the list"
echo "4. Open chat and type '@mcp hello'"
echo ""
echo "📋 Expected models:"
echo "- GPT-4o (GitHub)"
echo "- GPT-4o Mini (GitHub)" 
echo "- Llama 3.1 405B (GitHub)"
echo "- Llama 3.1 70B (GitHub)"
echo "- Llama 3.1 8B (GitHub)"
