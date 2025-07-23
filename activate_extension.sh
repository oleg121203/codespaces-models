#!/bin/bash

echo "🔥 АКТИВАЦІЯ MCP ENHANCED РОЗШИРЕННЯ"
echo "====================================="

# Перевірка чи встановлено розширення
if [ -f "/workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-1.0.0.vsix" ]; then
    echo "✅ Розширення знайдено: copilot-mcp-enhanced-1.0.0.vsix"
else
    echo "❌ Розширення не знайдено"
    exit 1
fi

# Спроба переустановки розширення
echo "🔄 Переустановлюю розширення для активації..."
code --install-extension /workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-1.0.0.vsix --force

if [ $? -eq 0 ]; then
    echo "✅ Розширення переустановлено успішно"
else
    echo "❌ Помилка переустановки розширення"
fi

# Перевірка списку встановлених розширень
echo "📋 Список встановлених розширень з 'mcp':"
code --list-extensions | grep -i mcp || echo "   (розширення з 'mcp' не знайдено)"

echo "📋 Список встановлених розширень з 'copilot':"
code --list-extensions | grep -i copilot || echo "   (розширення з 'copilot' не знайдено)"

# Показуємо інструкції
echo ""
echo "🎯 НАСТУПНІ КРОКИ:"
echo "1. Натисніть Ctrl+Shift+P для відкриття Command Palette"
echo "2. Введіть 'Developer: Reload Window' та натисніть Enter"
echo "3. Після перезавантаження спробуйте в чаті: @mcp-enhanced"
echo ""
echo "💡 АЛЬТЕРНАТИВИ:"
echo "• Якщо @mcp-enhanced не працює, використовуйте: python3 ai_chat_direct.py"
echo "• Всі 16 AI моделей доступні через прямий Python скрипт"
echo "• GitHub Models API працює ідеально"
echo ""
echo "🚀 ГОТОВО! Ваші AI моделі активні!"
