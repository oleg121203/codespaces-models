#!/bin/bash

echo "� АКТИВАЦІЯ COPILOT ENHANCED DIRECT CHAT 4.1.0"
echo "================================================"

# Перевірка чи встановлено розширення
if [ -f "/workspaces/codespaces-models/copilot-mcp-extension/copilot-enhanced-direct-chat-4.1.0.vsix" ]; then
    echo "✅ Розширення знайдено: copilot-enhanced-direct-chat-4.1.0.vsix"
else
    echo "❌ Розширення copilot-enhanced-direct-chat-4.1.0.vsix не знайдено"
    echo "📁 Доступні VSIX файли:"
    ls -la /workspaces/codespaces-models/copilot-mcp-extension/*.vsix 2>/dev/null || echo "   (жодного VSIX файла не знайдено)"
    exit 1
fi

# Видалення старих версій
echo "🧹 Видалення старих версій розширень..."
code --uninstall-extension copilot-enhanced-direct.copilot-enhanced-direct-chat 2>/dev/null || true
code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced 2>/dev/null || true

# Встановлення нового розширення
echo "🔄 Встановлюю copilot-enhanced-direct-chat-4.1.0.vsix..."
code --install-extension /workspaces/codespaces-models/copilot-mcp-extension/copilot-enhanced-direct-chat-4.1.0.vsix --force

if [ $? -eq 0 ]; then
    echo "✅ Розширення встановлено успішно"
    
    # Перевірка MCP сервера
    echo "🔍 Перевірка MCP сервера..."
    if ps aux | grep -q '[g]ithub_models_mcp'; then
        echo "✅ MCP сервер запущено"
    else
        echo "🚀 Запуск MCP сервера..."
        cd /workspaces/codespaces-models/github-models-mcp-server
        python -m github_models_mcp &
        echo "✅ MCP сервер запущено у фоновому режимі"
    fi
    
else
    echo "❌ Помилка встановлення розширення"
    exit 1
fi

# Перевірка списку встановлених розширень
echo "📋 Перевірка встановлених розширень:"
INSTALLED_EXTENSIONS=$(code --list-extensions)

if echo "$INSTALLED_EXTENSIONS" | grep -q "copilot-enhanced-direct.copilot-enhanced-direct-chat"; then
    echo "✅ copilot-enhanced-direct-chat встановлено"
else
    echo "❌ copilot-enhanced-direct-chat НЕ встановлено"
fi

echo "📋 Всі Copilot розширення:"
echo "$INSTALLED_EXTENSIONS" | grep -i copilot || echo "   (розширення з 'copilot' не знайдено)"

# Показуємо інструкції
echo ""
echo "🎯 НАСТУПНІ КРОКИ:"
echo "1. Натисніть Ctrl+Shift+P для відкриття Command Palette"
echo "2. Введіть 'Developer: Reload Window' та натисніть Enter"
echo "3. Після перезавантаження:"
echo "   • Відкрийте Copilot Chat (Ctrl+Shift+I)"
echo "   • Подивіться на верхню панель чату - має з'явитися випадаючий список моделей"
echo "   • Перевірте бічну панель COPILOT ENHANCED"
echo ""
echo "� КОМАНДИ ДЛЯ ТЕСТУВАННЯ:"
echo "• Ctrl+Shift+P → 'Copilot Enhanced: Open Settings'"
echo "• Ctrl+Shift+P → 'Copilot Enhanced: Select AI Model'"
echo "• В чаті спробуйте: @enhanced або @mcp"
echo ""
echo "💡 НАЛАШТУВАННЯ:"
echo "• 16 AI моделей: GPT-4o, Llama 3.1, Phi-3, Mistral"
echo "• MCP сервер: github-models запущено"
echo "• Токен: GitHub токен налаштовано"
echo ""
echo "🚀 ГОТОВО! Перезавантажте VS Code для активації!"
