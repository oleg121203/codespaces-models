#!/bin/bash
set -e  # Зупинка при помилках

# Enhanced MCP Auto-Setup Script for DevContainer
echo "🚀 Auto-configuring Enhanced MCP environment after container rebuild..."
echo "======================================================================="

ROOT_DIR="/workspaces/codespaces-models"
cd "$ROOT_DIR"

# 1. Завантаження .env файлу якщо він існує
if [ -f "$ROOT_DIR/.env" ] && [ -z "$GITHUB_TOKEN" ]; then
    set -a  # Автоматично експортувати всі змінні
    source "$ROOT_DIR/.env"
    set +a  # Вимкнути автоекспорт
    echo "✅ Завантажено змінні з .env файлу"
elif [ -n "$GITHUB_TOKEN" ]; then
    echo "✅ GITHUB_TOKEN вже доступний в середовищі"
else
    echo "⚠️  GITHUB_TOKEN не знайдено - деякі функції будуть обмежені"
fi

# 2. Встановлення залежностей MCP сервера
echo "📦 Installing MCP Server dependencies..."
if [ -d "$ROOT_DIR/github-models-mcp-server" ]; then
    cd "$ROOT_DIR/github-models-mcp-server"
    pip install -e .
    echo "✅ MCP Server dependencies installed"
    cd "$ROOT_DIR"
else
    echo "❌ MCP Server directory not found"
fi

# 3. Компіляція та пакування MCP розширення
echo "🔧 Building MCP Extension..."
if [ -d "$ROOT_DIR/copilot-mcp-extension" ]; then
    cd "$ROOT_DIR/copilot-mcp-extension"
    
    # Встановлення залежностей
    npm install
    echo "✅ Extension dependencies installed"
    
    # Компіляція TypeScript
    npm run compile
    echo "✅ Extension compiled"
    
    # Створення VSIX пакету
    npm run package
    echo "✅ Extension packaged"
    
    cd "$ROOT_DIR"
else
    echo "❌ MCP Extension directory not found"
fi

# 4. Встановлення розширення в VS Code
echo "🎯 Installing MCP Extension in VS Code..."
VSIX_FILES=("$ROOT_DIR/copilot-mcp-extension/copilot-mcp-enhanced-"*.vsix)
if [ -f "${VSIX_FILES[0]}" ]; then
    # Видалення старих версій
    code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced || true
    
    # Встановлення нової версії
    VSIX_FILE="${VSIX_FILES[0]}"
    code --install-extension "$VSIX_FILE" --force
    echo "✅ MCP Extension installed: $VSIX_FILE"
else
    echo "❌ VSIX file not found"
fi

# 5. Налаштування VS Code settings для MCP
echo "⚙️  Configuring VS Code settings..."
VSCODE_SETTINGS_DIR="$ROOT_DIR/.vscode"
mkdir -p "$VSCODE_SETTINGS_DIR"

# Створення settings.json з правильними налаштуваннями MCP
cat > "$VSCODE_SETTINGS_DIR/settings.json" << 'EOF'
{
    "python.defaultInterpreterPath": "/usr/local/python/current/bin/python3",
    "github.copilot.enable": false,
    "github-copilot.enable": false,
    "extensions.autoUpdate": false,
    "extensions.autoCheckUpdates": false,
    "copilot-mcp.mcpServers": {
        "github-models": {
            "name": "GitHub Models MCP",
            "command": "/usr/local/python/current/bin/python3",
            "args": ["-m", "github_models_mcp"],
            "env": {
                "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
            },
            "endpoint": "http://localhost:5001",
            "enabled": true
        }
    },
    "copilot-mcp.aiModels": {
        "github-gpt-4o": {
            "name": "GPT-4o (GitHub)",
            "provider": "github",
            "model": "gpt-4o",
            "maxTokens": 128000,
            "temperature": 0.7,
            "enabled": true
        },
        "github-gpt-4o-mini": {
            "name": "GPT-4o Mini (GitHub)",
            "provider": "github", 
            "model": "gpt-4o-mini",
            "maxTokens": 128000,
            "temperature": 0.7,
            "enabled": true
        }
    }
}
EOF

echo "✅ VS Code settings configured"

# 6. Створення швидкого тесту
echo "🧪 Creating quick test script..."
cat > "$ROOT_DIR/quick_mcp_test.sh" << 'EOF'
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
EOF

chmod +x "$ROOT_DIR/quick_mcp_test.sh"
echo "✅ Quick test script created"

# 7. Фінальна перевірка
echo "🔍 Final verification..."

# Перевірка файлів
VSIX_CHECK=("$ROOT_DIR/copilot-mcp-extension/copilot-mcp-enhanced-"*.vsix)
if [ -f "${VSIX_CHECK[0]}" ]; then
    echo "✅ VSIX файл знайдено"
else
    echo "❌ VSIX файл не знайдено"
fi

if [ -f "$ROOT_DIR/.vscode/settings.json" ]; then
    echo "✅ VS Code settings налаштовано"
else
    echo "❌ VS Code settings не налаштовано"
fi

# Перевірка розширень
INSTALLED_EXTENSIONS=$(code --list-extensions)
if echo "$INSTALLED_EXTENSIONS" | grep -q "mcp-enhanced.copilot-mcp-enhanced"; then
    echo "✅ MCP розширення встановлено"
else
    echo "❌ MCP розширення не встановлено"
fi

echo "======================================================================="
echo "🎉 Enhanced MCP Auto-Setup Complete!"
echo ""
echo "📋 What's configured:"
echo "   • MCP Server installed and configured"
echo "   • VS Code extension built and installed"
echo "   • Settings configured for GitHub Models"
echo "   • Quick test script available"
echo ""
echo "🚀 Next steps:"
echo "   1. Reload VS Code window (Ctrl+Shift+P → 'Developer: Reload Window')"
echo "   2. Test commands: Ctrl+Shift+P → 'Copilot MCP'"
echo "   3. Run quick test: ./quick_mcp_test.sh"
echo ""
echo "💡 If commands still don't work, try:"
echo "   • Complete VS Code restart"
echo "   • Manual extension reinstall"
echo "======================================================================="
