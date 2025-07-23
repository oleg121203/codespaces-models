#!/bin/bash

echo "🔄 ПРЯМОЕ УДАЛЕНИЕ КОНФЛИКТУЮЩИХ РАСШИРЕНИЙ"
echo "============================================="
echo ""

echo "🔍 Проверяю установленные расширения..."
extensions=$(code --list-extensions)

if echo "$extensions" | grep -q "github.copilot"; then
    echo "🛑 Удаляю github.copilot..."
    code --uninstall-extension github.copilot
    echo "✅ Расширение github.copilot удалено"
fi

if echo "$extensions" | grep -q "github.copilot-chat"; then
    echo "🛑 Удаляю github.copilot-chat..."
    code --uninstall-extension github.copilot-chat
    echo "✅ Расширение github.copilot-chat удалено"
fi

echo ""
echo "📦 Переустанавливаю MCP расширение..."
cd /workspaces/codespaces-models/copilot-mcp-extension
if [ -f "copilot-mcp-enhanced-1.0.0.vsix" ]; then
    code --install-extension copilot-mcp-enhanced-1.0.0.vsix --force
    echo "✅ Enhanced MCP расширение установлено"
fi

echo ""
echo "🔄 Запускаю перезагрузку MCP сервера..."
/workspaces/codespaces-models/reload_vs_code.sh

echo ""
echo "💡 ВАЖНО: Теперь выполните:"
echo "   1. Ctrl+Shift+P → Developer: Reload Window"
echo ""
