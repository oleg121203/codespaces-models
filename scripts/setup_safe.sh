#!/bin/bash
set -e  # Зупинка при помилках

# Safe Enhanced MCP Setup Script
echo "🚀 Setting up Enhanced MCP environment (Safe Mode)..."

# Завантаження .env файлу якщо він існує
if [ -f "/workspaces/codespaces-models/.env" ]; then
    source /workspaces/codespaces-models/.env
    echo "✅ Завантажено змінні з .env файлу"
fi

# Перевірка GitHub токена (без виходу при помилці)
echo "🔐 Checking GitHub Token..."
if [ -z "$GITHUB_TOKEN" ]; then
    echo "❌ GitHub token is not set"
    echo ""
    echo "🔧 To set up GitHub token:"
    echo "   1. Run: gh auth login"
    echo "   2. Or set: export GITHUB_TOKEN=your_token"
    echo "   3. Or run: /workspaces/codespaces-models/scripts/github_token_setup.py"
    echo ""
    echo "📚 Get token from: https://github.com/settings/tokens"
    echo "   Required scopes: repo, workflow, user"
else
    echo "✅ GitHub token is configured"
fi

# Встановлення Python залежностей
echo "📦 Installing Python dependencies..."
cd /workspaces/codespaces-models
if [ -f "requirements.txt" ]; then
    pip3 install -r requirements.txt
    echo "✅ Python dependencies installed"
fi

# Встановлення залежностей MCP server
cd /workspaces/codespaces-models/github-models-mcp-server
if [ -f "requirements.txt" ]; then
    pip3 install -r requirements.txt
    echo "✅ MCP Server dependencies installed"
fi

# Встановлення в режимі розробки
if [ -f "setup.py" ] || [ -f "pyproject.toml" ]; then
    pip3 install -e .
    echo "✅ MCP Server installed in development mode"
fi

echo "🎉 Safe setup complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Configure GitHub token if not done"
echo "   2. VS Code extensions will be installed automatically"
echo "   3. Run MCP server with available tasks"
echo ""
echo "📋 Available VS Code tasks:"
echo "   - Start MCP Server"
echo "   - Test MCP Configuration" 
echo "   - Validate GitHub Token"
echo ""
