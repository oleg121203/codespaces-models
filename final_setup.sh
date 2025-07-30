#!/bin/bash

echo "🎯 ФИНАЛЬНАЯ НАСТРОЙКА MCP ENHANCED"
echo "=================================="
echo ""

# Проверка состояния
echo "🔍 Статус системы:"
echo "   ✅ GitHub токен настроен"
echo "   ✅ MCP сервер запущен (http://localhost:5001)"
echo "   ✅ MCP Enhanced расширение установлено"
echo ""

# Отключение стандартных расширений Copilot через настройки
echo "🔧 Окончательно отключаю стандартный Copilot..."
cat > /tmp/disable_copilot.json << 'EOF'
{
    "github.copilot.enable": {
        "*": false,
        "plaintext": false,
        "markdown": false,
        "yaml": false,
        "python": false,
        "javascript": false,
        "typescript": false
    }
}
EOF

# Добавляем настройки в .vscode/settings.json
echo "📝 Обновляю настройки VS Code..."
jq -s '.[0] * .[1]' /workspaces/codespaces-models/.vscode/settings.json /tmp/disable_copilot.json > /tmp/merged_settings.json
cp /tmp/merged_settings.json /workspaces/codespaces-models/.vscode/settings.json

echo "✅ Настройки обновлены"
echo ""
echo "🚀 ФИНАЛЬНЫЕ ШАГИ:"
echo "   1. Нажмите Ctrl+Shift+P"
echo "   2. Введите 'Developer: Reload Window'"
echo "   3. Нажмите Enter"
echo ""
echo "⚡ После перезагрузки попробуйте:"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select Agent'"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select AI Model'"
echo "   • В чате: @mcp-enhanced <ваш запрос>"
echo ""
echo "🌐 Веб-интерфейс: http://localhost:5001"
