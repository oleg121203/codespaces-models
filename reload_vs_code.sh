#!/bin/bash

echo "🔄 СКРИПТ ПОЛНОГО ПЕРЕЗАПУСКА VS CODE И MCP РАСШИРЕНИЯ"
echo "====================================================="
echo ""

echo "� Остановка текущих MCP процессов..."
pkill -f "github_models_mcp" || echo "Нет запущенных MCP процессов"
sleep 2

echo "🔍 Проверка статуса GitHub токена..."
/workspaces/codespaces-models/.devcontainer/validate_token.sh

echo "📦 Установка Enhanced MCP расширения..."
cd /workspaces/codespaces-models/copilot-mcp-extension
if [ -f "copilot-mcp-enhanced-1.0.0.vsix" ]; then
    echo "✅ Найден пакет расширения, устанавливаю..."
    code --install-extension copilot-mcp-enhanced-1.0.0.vsix --force
    echo "✅ Enhanced MCP расширение установлено"
    
    # Компиляция и обновление расширения
    echo "🔄 Убедимся, что расширение скомпилировано и актуально..."
    npm run compile
    
    # Проверка, установлены ли зависимости
    if [ ! -d "node_modules" ]; then
        echo "📦 Устанавливаем зависимости npm..."
        npm install
    fi
else
    echo "❌ VSIX файл расширения не найден"
    exit 1
fi

echo "🔄 Запуск MCP сервера..."
cd /workspaces/codespaces-models/github-models-mcp-server
python -m github_models_mcp.gui.app &
MCP_PID=$!
echo $MCP_PID > /tmp/mcp_server.pid

echo "⏳ Ожидание запуска сервера..."
for i in {1..10}; do
    if curl -s http://localhost:5001 > /dev/null; then
        echo "✅ MCP сервер успешно запущен (PID: $MCP_PID)"
        break
    fi
    
    if [ $i -eq 10 ]; then
        echo "❌ MCP сервер не удалось запустить"
        exit 1
    fi
    
    echo "Попытка $i из 10..."
    sleep 2
done

echo ""
echo "🚀 ЗАВЕРШАЮЩИЕ ШАГИ:"
echo "   1. Нажмите Ctrl+Shift+P"
echo "   2. Введите 'Developer: Reload Window'"
echo "   3. Нажмите Enter"
echo ""
echo "⏳ После перезагрузки окна, проверьте что команды доступны:"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select Agent' (или 'copilot-mcp.selectAgent')"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Chat with Agent' (или 'copilot-mcp.chatWithAgent')"
echo ""
echo "💡 ВАЖНО: Простое закрытие и открытие VS Code НЕ является 'reload window'!"
echo "   Обязательно используйте команду 'Developer: Reload Window'"
echo ""
echo "🌐 Веб-интерфейс доступен по адресу: http://localhost:5001"
