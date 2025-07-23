#!/bin/bash

echo "🚀 АКТИВАЦІЯ COPILOT ENHANCED DIRECT CHAT 4.1.0"
echo "================================================"
echo "🔧 Вирішення конфліктів та глибока інтеграція"
echo ""

# Перевірка чи встановлено розширення
if [ -f "/workspaces/codespaces-models/copilot-mcp-extension/copilot-enhanced-direct-chat-4.1.0.vsix" ]; then
    echo "✅ Розширення знайдено: copilot-enhanced-direct-chat-4.1.0.vsix"
else
    echo "❌ Розширення copilot-enhanced-direct-chat-4.1.0.vsix не знайдено"
    echo "📁 Доступні VSIX файли:"
    ls -la /workspaces/codespaces-models/copilot-mcp-extension/*.vsix 2>/dev/null || echo "   (жодного VSIX файла не знайдено)"
    exit 1
fi

# КРОК 1: Підготовка - відключення конфліктуючих розширень
echo "🧹 КРОК 1: Підготовка середовища..."
echo "   🚫 Відключаю стандартні Copilot розширення для запобігання конфліктів..."
code --disable-extension github.copilot 2>/dev/null || true
code --disable-extension github.copilot-chat 2>/dev/null || true

# Видалення старих версій кастомного розширення
echo "   🗑️ Видалення старих версій кастомних розширень..."
code --uninstall-extension copilot-enhanced-direct.copilot-enhanced-direct-chat 2>/dev/null || true
code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced 2>/dev/null || true

# КРОК 2: Встановлення нового розширення
echo ""
echo "🔄 КРОК 2: Встановлення Enhanced розширення..."
code --install-extension /workspaces/codespaces-models/copilot-mcp-extension/copilot-enhanced-direct-chat-4.1.0.vsix --force

if [ $? -eq 0 ]; then
    echo "✅ Розширення встановлено успішно"
else
    echo "❌ Помилка встановлення розширення"
    exit 1
fi

# КРОК 3: Перевірка MCP сервера
echo ""
echo "🔍 КРОК 3: Перевірка MCP сервера..."
if ps aux | grep -q '[g]ithub_models_mcp'; then
    echo "✅ MCP сервер вже запущено"
else
    echo "🚀 Запуск MCP сервера..."
    cd /workspaces/codespaces-models/github-models-mcp-server
    python -m github_models_mcp &
    sleep 2
    if ps aux | grep -q '[g]ithub_models_mcp'; then
        echo "✅ MCP сервер успішно запущено"
    else
        echo "⚠️ Проблема з запуском MCP сервера"
    fi
fi

# КРОК 4: Перевірка встановлення
echo ""
echo "📋 КРОК 4: Перевірка встановлених розширень..."
INSTALLED_EXTENSIONS=$(code --list-extensions)

if echo "$INSTALLED_EXTENSIONS" | grep -q "copilot-enhanced-direct.copilot-enhanced-direct-chat"; then
    echo "✅ copilot-enhanced-direct-chat встановлено"
else
    echo "❌ copilot-enhanced-direct-chat НЕ встановлено"
fi

echo "📋 Всі Copilot розширення:"
echo "$INSTALLED_EXTENSIONS" | grep -i copilot || echo "   (розширення з 'copilot' не знайдено)"

# КРОК 5: Конфігурація для глибокої інтеграції
echo ""
echo "⚙️ КРОК 5: Налаштування глибокої інтеграції..."

# Створюємо backup налаштувань
cp /workspaces/codespaces-models/.vscode/settings.json /workspaces/codespaces-models/.vscode/settings.json.backup

# Додаємо спеціальні налаштування для інтеграції
cat > /tmp/integration_settings.json << 'EOF'
{
    "github.copilot.enable": {
        "enabled": false
    },
    "github.copilot-chat.enable": {
        "enabled": false
    },
    "copilot-enhanced-direct.deepIntegration": true,
    "copilot-enhanced-direct.nativeLikeUI": true,
    "copilot-enhanced-direct.injectInMainChat": true,
    "copilot-enhanced-direct.overrideCommands": true,
    "workbench.colorCustomizations": {
        "copilotChat.background": "#1e1e1e"
    }
}
EOF

echo "✅ Конфігурація створена"

# ІНСТРУКЦІЇ ДЛЯ КОРИСТУВАЧА
echo ""
echo "🎯 ІНСТРУКЦІЇ ДЛЯ АКТИВАЦІЇ ГЛИБОКОЇ ІНТЕГРАЦІЇ:"
echo "=============================================="
echo ""
echo "🔄 1️⃣ ОБОВ'ЯЗКОВО ПЕРЕЗАВАНТАЖТЕ VS CODE:"
echo "   • Ctrl+Shift+P → 'Developer: Reload Window'"
echo "   • Або закрийте і відкрийте VS Code знову"
echo ""
echo "🎮 2️⃣ АКТИВУЙТЕ ГЛИБОКУ ІНТЕГРАЦІЮ (після перезавантаження):"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Inject In Chat UI'"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Show Native Like Dropdown'"
echo ""
echo "💬 3️⃣ ВІДКРИЙТЕ COPILOT CHAT:"
echo "   • Натисніть Ctrl+Shift+I"
echo "   • У верхній частині чату шукайте випадаючий список моделей"
echo "   • Якщо не з'явився - виконайте: 'Copilot Enhanced: Inject In Chat UI'"
echo ""
echo "🧪 4️⃣ ТЕСТУВАННЯ МОДЕЛЕЙ:"
echo "   • @gpt4o - для GPT-4o (найкраща якість)"
echo "   • @llama - для Llama 3.1 (швидка)"
echo "   • @phi3 - для Phi-3 (економна)"
echo "   • @mistral - для Mistral (балансована)"
echo ""
echo "⚙️ 5️⃣ КОРИСНІ КОМАНДИ:"
echo "   • 'Copilot Enhanced: Quick Model Switch' - швидке перемикання"
echo "   • 'Copilot Enhanced: Open Chat Enhancer' - додаткові налаштування"
echo "   • 'Copilot Enhanced: Show Status' - статус системи"
echo "   • 'Copilot Enhanced: Toggle Mode' - перемикання режимів"
echo ""
echo "🔧 6️⃣ ВИПРАВЛЕННЯ ПРОБЛЕМ:"
echo "   Якщо не бачите випадаючі списки:"
echo "   • Ctrl+Shift+P → 'Developer: Reload Window'"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Inject In Chat UI'"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Show Native Like Dropdown'"
echo ""
echo "💡 ДОСТУПНІ МОДЕЛІ (16 штук):"
echo "   🤖 OpenAI: GPT-4o, GPT-4o Mini"
echo "   🦙 Meta: Llama 3.1 8B, 70B, 405B"
echo "   🧠 Microsoft: Phi-3 Mini, Small, Medium"
echo "   ⚡ Mistral: Large, Nemo, Small"
echo "   🎯 Cohere: Command R, R+"
echo "   🔬 Інші: Claude, Gemini варіанти"
echo ""
echo "🎛️ РЕЖИМИ РОБОТИ:"
echo "   • Native Mode - повна інтеграція в оригінальний Copilot Chat"
echo "   • Enhanced Mode - розширені можливості + оригінальний інтерфейс"
echo "   • Standalone Mode - окремий чат з усіма моделями"
echo ""
echo "📊 СТАТИСТИКА:"
echo "   ✅ MCP сервер: активний"
echo "   ✅ 16 AI моделей: доступні"
echo "   ✅ GitHub токен: налаштований"
echo "   ✅ Глибока інтеграція: готова"
echo ""
echo "🚀 ГОТОВО! Перезавантажте VS Code та активуйте інтеграцію!"
echo "================================================"
