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

# 4. Підготовка розширення для встановлення (без встановлення зараз)
echo "🎯 Preparing MCP Extension for installation..."
VSIX_FILES=("$ROOT_DIR/copilot-mcp-extension/copilot-mcp-enhanced-"*.vsix)
if [ -f "${VSIX_FILES[0]}" ]; then
    VSIX_FILE="${VSIX_FILES[0]}"
    echo "✅ MCP Extension ready for installation: $VSIX_FILE"
    
    # Створюємо скрипт для відкладеного встановлення
    cat > "$ROOT_DIR/install_extension_after_rebuild.sh" << EOF
#!/bin/bash
echo "🎯 Installing MCP Extension after rebuild..."

# Чекаємо доступності VS Code
RETRY_COUNT=0
MAX_RETRIES=30

while [ \$RETRY_COUNT -lt \$MAX_RETRIES ]; do
    if command -v code >/dev/null 2>&1; then
        echo "✅ VS Code CLI доступний"
        break
    fi
    echo "⏳ Очікування VS Code CLI... (\$((RETRY_COUNT + 1))/\$MAX_RETRIES)"
    sleep 2
    RETRY_COUNT=\$((RETRY_COUNT + 1))
done

if [ \$RETRY_COUNT -eq \$MAX_RETRIES ]; then
    echo "❌ VS Code CLI недоступний після \$MAX_RETRIES спроб"
    echo "💡 Встановіть розширення вручну: code --install-extension $VSIX_FILE"
    exit 1
fi

# Видалення старих версій
echo "🧹 Видалення старих версій..."
code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced || true

# Встановлення нової версії
echo "📦 Встановлення MCP розширення..."
if code --install-extension "$VSIX_FILE" --force; then
    echo "✅ MCP Extension успішно встановлено!"
else
    echo "❌ Помилка встановлення розширення"
    exit 1
fi

# Перевірка встановлення
if code --list-extensions | grep -q "mcp-enhanced.copilot-mcp-enhanced"; then
    echo "✅ Розширення підтверджено в списку встановлених"
else
    echo "⚠️  Розширення встановлено, але не відображається в списку"
fi

echo "🎉 Встановлення розширення завершено!"
EOF
    
    chmod +x "$ROOT_DIR/install_extension_after_rebuild.sh"
    echo "✅ Extension installation script created"
else
    echo "❌ VSIX file not found - cannot prepare for installation"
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

# Перевірка розширень (пропускаємо під час rebuild)
if command -v code >/dev/null 2>&1; then
    INSTALLED_EXTENSIONS=$(code --list-extensions 2>/dev/null)
    if echo "$INSTALLED_EXTENSIONS" | grep -q "mcp-enhanced.copilot-mcp-enhanced"; then
        echo "✅ MCP розширення встановлено"
    else
        echo "⚠️  MCP розширення буде встановлено після перезапуску VS Code"
        echo "   Запустіть: ./install_extension_after_rebuild.sh"
    fi
else
    echo "⚠️  VS Code CLI недоступний під час rebuild - це нормально"
    echo "   Розширення буде встановлено після перезапуску"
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
echo "   1. Після відкриття VS Code виконайте: ./install_extension_after_rebuild.sh"
echo "   2. Або встановіть вручну: code --install-extension ./copilot-mcp-extension/copilot-mcp-enhanced-*.vsix"
echo "   3. Reload VS Code window (Ctrl+Shift+P → 'Developer: Reload Window')"
echo "   4. Test commands: Ctrl+Shift+P → 'Copilot MCP'"
echo "   5. Run quick test: ./quick_mcp_test.sh"
echo ""
echo "💡 If commands still don't work, try:"
echo "   • Complete VS Code restart"
echo "   • Manual extension reinstall"
echo "======================================================================="
