#!/bin/bash

echo "🧪 Тестирование MCP Chat Participant"
echo "====================================="

# Проверка GitHub токена из переменной окружения
if [ -z "$GITHUB_TOKEN" ]; then
    echo "⚠️  GitHub Token не установлен. Загружаем из .env файла..."
    if [ -f "/workspaces/codespaces-models/.env" ]; then
        export $(grep -v '^#' /workspaces/codespaces-models/.env | xargs)
    fi
fi

if [ -n "$GITHUB_TOKEN" ]; then
    echo "🔑 GitHub Token статус: ✅ Установлен"
else
    echo "🔑 GitHub Token статус: ❌ Не найден"
fi

# Проверка расширений
echo ""
echo "📦 Установленные расширения:"
code --list-extensions | grep -E "(copilot|mcp)" | while read ext; do
    echo "   ✅ $ext"
done

echo ""
echo "🎯 Инструкции для тестирования:"
echo ""
echo "1. Откройте панель чата в VS Code:"
echo "   - Нажмите Ctrl+Shift+P"
echo "   - Введите 'Chat: Focus on Chat View'"
echo "   - Или нажмите на иконку чата в боковой панели"
echo ""
echo "2. Попробуйте следующие команды:"
echo ""
echo "   @mcp Привет! Проверка работы MCP Enhanced"
echo ""
echo "   @mcp /model"
echo ""
echo "   @mcp /agent"
echo ""
echo "   @mcp Объясни что такое TypeScript"
echo ""
echo "3. Проверьте, что есть две отдельные вкладки:"
echo "   - @copilot (стандартный GitHub Copilot)"
echo "   - @mcp (ваш MCP Enhanced)"
echo ""
echo "💡 Если не видите @mcp в списке участников чата:"
echo "   1. Перезагрузите VS Code: Ctrl+Shift+P → 'Developer: Reload Window'"
echo "   2. Проверьте, что расширение активировано в логах"
echo "   3. Убедитесь, что GitHub токен корректный (должен быть в .env файле)"
echo ""
echo "🔧 Отладка:"
echo "   - Посмотрите в Output → 'Copilot MCP Enhanced' для логов"
echo "   - Проверьте Developer Console: Help → Toggle Developer Tools"
echo "   - Убедитесь, что .env файл содержит GITHUB_TOKEN=your_token_here"
echo ""
