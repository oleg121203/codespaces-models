#!/bin/bash

echo "🔧 COPILOT ENHANCED - ВИРІШЕННЯ КОНФЛІКТІВ"
echo "==========================================="
echo ""

echo "🔍 Аналіз поточного стану..."

# Перевірка встановлених Copilot розширень
echo "📋 Встановлені Copilot розширення:"
EXTENSIONS=$(code --list-extensions | grep -i copilot)
if [ -z "$EXTENSIONS" ]; then
    echo "   ❌ Copilot розширення не знайдено"
else
    echo "$EXTENSIONS" | while read -r ext; do
        echo "   ✅ $ext"
    done
fi

echo ""

# Перевірка статусу MCP сервера
echo "🖥️ Статус MCP сервера:"
if ps aux | grep -q '[g]ithub_models_mcp'; then
    echo "   ✅ MCP сервер запущено"
    echo "   📊 Процеси:"
    ps aux | grep '[g]ithub_models_mcp' | awk '{print "      PID: " $2 " | CMD: " $11 " " $12 " " $13}'
else
    echo "   ❌ MCP сервер не запущено"
fi

echo ""

# Основні дії для вирішення конфліктів
echo "🚀 ВИКОНУЮ ВИПРАВЛЕННЯ КОНФЛІКТІВ..."
echo ""

echo "1️⃣ Відключаю стандартні GitHub Copilot розширення..."
code --disable-extension github.copilot 2>/dev/null && echo "   ✅ github.copilot відключено" || echo "   ⚠️ github.copilot не знайдено"
code --disable-extension github.copilot-chat 2>/dev/null && echo "   ✅ github.copilot-chat відключено" || echo "   ⚠️ github.copilot-chat не знайдено"

echo ""
echo "2️⃣ Перевіряю Enhanced розширення..."
if code --list-extensions | grep -q "copilot-enhanced-direct.copilot-enhanced-direct-chat"; then
    echo "   ✅ Enhanced розширення встановлено"
else
    echo "   ❌ Enhanced розширення НЕ встановлено"
    echo "   🔄 Встановлюю Enhanced розширення..."
    if [ -f "/workspaces/codespaces-models/copilot-mcp-extension/copilot-enhanced-direct-chat-4.1.0.vsix" ]; then
        code --install-extension /workspaces/codespaces-models/copilot-mcp-extension/copilot-enhanced-direct-chat-4.1.0.vsix --force
        echo "   ✅ Enhanced розширення встановлено"
    else
        echo "   ❌ VSIX файл не знайдено"
        exit 1
    fi
fi

echo ""
echo "3️⃣ Запускаю/перевіряю MCP сервер..."
if ! ps aux | grep -q '[g]ithub_models_mcp'; then
    echo "   🚀 Запускаю MCP сервер..."
    cd /workspaces/codespaces-models/github-models-mcp-server
    python -m github_models_mcp &
    sleep 3
    if ps aux | grep -q '[g]ithub_models_mcp'; then
        echo "   ✅ MCP сервер запущено"
    else
        echo "   ❌ Помилка запуску MCP сервера"
    fi
else
    echo "   ✅ MCP сервер вже працює"
fi

echo ""
echo "4️⃣ Застосовую налаштування для глибокої інтеграції..."

# Оновлюємо settings.json для кращої інтеграції
SETTINGS_FILE="/workspaces/codespaces-models/.vscode/settings.json"
TEMP_FILE="/tmp/updated_settings.json"

# Читаємо поточні налаштування та додаємо нові
if [ -f "$SETTINGS_FILE" ]; then
    # Використовуємо jq для безпечного додавання налаштувань
    cat "$SETTINGS_FILE" | python3 -c "
import json
import sys

try:
    settings = json.load(sys.stdin)
except:
    settings = {}

# Додаємо налаштування для вирішення конфліктів
settings.update({
    'github.copilot.enable': {
        'enabled': False
    },
    'github.copilot-chat.enable': {
        'enabled': False  
    },
    'copilot-enhanced-direct.deepIntegration': True,
    'copilot-enhanced-direct.nativeLikeUI': True,
    'copilot-enhanced-direct.injectInMainChat': True,
    'copilot-enhanced-direct.overrideCommands': True,
    'copilot-enhanced-direct.forceActivation': True
})

print(json.dumps(settings, indent=4))
" > "$TEMP_FILE"

    if [ $? -eq 0 ]; then
        mv "$TEMP_FILE" "$SETTINGS_FILE"
        echo "   ✅ Налаштування оновлено"
    else
        echo "   ⚠️ Помилка оновлення налаштувань"
    fi
else
    echo "   ⚠️ Файл налаштувань не знайдено"
fi

echo ""
echo "🎯 КОМАНДИ ДЛЯ АКТИВАЦІЇ (виконайте після перезавантаження):"
echo "==========================================================="
echo ""
echo "📋 Основні команди для активації інтеграції:"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Inject In Chat UI'"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Show Native Like Dropdown'"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Inject Chat Controls'"
echo ""
echo "🧪 Команди для тестування:"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Quick Model Switch'"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Show Status'"
echo "   • Ctrl+Shift+P → 'Copilot Enhanced: Toggle Mode'"
echo ""
echo "🔄 ОБОВ'ЯЗКОВО:"
echo "   1. Ctrl+Shift+P → 'Developer: Reload Window'"
echo "   2. Відкрийте Copilot Chat (Ctrl+Shift+I)"
echo "   3. Виконайте: 'Copilot Enhanced: Inject In Chat UI'"
echo ""
echo "💡 Якщо проблеми:"
echo "   • Перезапустіть VS Code повністю"
echo "   • Виконайте команди активації знову"
echo "   • Перевірте: Ctrl+Shift+P → 'Copilot Enhanced: Show Status'"
echo ""
echo "✅ ВИПРАВЛЕННЯ КОНФЛІКТІВ ЗАВЕРШЕНО!"
echo "🚀 Перезавантажте VS Code для застосування змін!"
