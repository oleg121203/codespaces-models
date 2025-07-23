#!/bin/bash
set -e  # Зупинка при помилках

# Safe Enhanced MCP Setup Script
echo "🚀 Setting up Enhanced MCP environment (Safe Mode)..."

# Завантаження .env файлу якщо він існує (для локальної розробки)
if [ -f "/workspaces/codespaces-models/.env" ] && [ -z "$GITHUB_TOKEN" ]; then
    set -a  # Автоматично експортувати всі змінні
    source /workspaces/codespaces-models/.env
    set +a  # Вимкнути автоекспорт
    echo "✅ Завантажено змінні з .env файлу (локальна розробка)"
elif [ -n "$GITHUB_TOKEN" ]; then
    echo "✅ GITHUB_TOKEN вже доступний в середовищі"
fi

# Налаштування Git конфігурації
echo "🔧 Configuring Git..."
GIT_USER_NAME=$(git config --global user.name 2>/dev/null || echo "")
GIT_USER_EMAIL=$(git config --global user.email 2>/dev/null || echo "")

if [ -z "$GIT_USER_NAME" ] || [ -z "$GIT_USER_EMAIL" ]; then
    echo "⚙️  Setting up Git configuration..."
    
    # Встановлюємо ім'я користувача
    if [ -z "$GIT_USER_NAME" ]; then
        git config --global user.name "Oleg Kizyma"
        echo "✅ Git user.name set to: Oleg Kizyma"
    fi
    
    # Встановлюємо email
    if [ -z "$GIT_USER_EMAIL" ]; then
        git config --global user.email "oleg1203@gmail.com"
        echo "✅ Git user.email set to: oleg1203@gmail.com"
    fi
else
    echo "✅ Git is already configured:"
    echo "   Name: $GIT_USER_NAME"
    echo "   Email: $GIT_USER_EMAIL"
fi

# Додаткові корисні налаштування Git
git config --global init.defaultBranch main
git config --global pull.rebase false
git config --global core.autocrlf input
echo "✅ Additional Git settings configured"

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
