#!/bin/bash

echo "🎯 Тестирование MCP Enhanced Chat Participant"
echo "============================================="

# Проверка установки расширения
echo "📦 Проверка установленных расширений..."
code --list-extensions | grep -E "(copilot|mcp)"

echo ""
echo "🔧 Статус расширения MCP Enhanced:"

# Проверка файлов расширения
if [ -f "/workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-1.1.0.vsix" ]; then
    echo "   ✅ VSIX пакет создан"
else
    echo "   ❌ VSIX пакет не найден"
fi

# Проверка компиляции
if [ -d "/workspaces/codespaces-models/copilot-mcp-extension/dist" ]; then
    echo "   ✅ TypeScript скомпилирован"
else
    echo "   ❌ Ошибка компиляции"
fi

# Проверка ключевых файлов
echo ""
echo "📁 Проверка ключевых файлов:"

files_to_check=(
    "/workspaces/codespaces-models/copilot-mcp-extension/package.json"
    "/workspaces/codespaces-models/copilot-mcp-extension/src/providers/ChatProvider.ts"
    "/workspaces/codespaces-models/copilot-mcp-extension/dist/providers/ChatProvider.js"
)

for file in "${files_to_check[@]}"; do
    if [ -f "$file" ]; then
        echo "   ✅ $(basename $file)"
    else
        echo "   ❌ $(basename $file) не найден"
    fi
done

echo ""
echo "🎯 Chat Participant конфигурация:"

# Проверка chatParticipants в package.json
if grep -q "chatParticipants" "/workspaces/codespaces-models/copilot-mcp-extension/package.json"; then
    echo "   ✅ chatParticipants определен в package.json"
    echo "   📋 Конфигурация:"
    grep -A 10 "chatParticipants" "/workspaces/codespaces-models/copilot-mcp-extension/package.json" | head -10
else
    echo "   ❌ chatParticipants не найден в package.json"
fi

echo ""
echo "🚀 Инструкции по использованию:"
echo ""
echo "1. Откройте панель чата в VS Code:"
echo "   Ctrl+Shift+P → 'Chat: Focus on Chat View'"
echo ""
echo "2. Начните диалог с MCP Enhanced:"
echo "   @mcp Привет! Покажи доступные модели"
echo ""
echo "3. Используйте специальные команды:"
echo "   @mcp /model          # Список моделей"
echo "   @mcp /agent          # Список агентов"
echo "   @mcp /compare <prompt> # Сравнение моделей"
echo "   @mcp /analyze        # Анализ кода"
echo ""
echo "🎉 MCP Enhanced Chat Participant готов к использованию!"
echo ""
echo "💡 Совет: Теперь у вас есть две отдельные вкладки чата:"
echo "   - @copilot для GitHub Copilot"
echo "   - @mcp для MCP Enhanced"
echo ""
