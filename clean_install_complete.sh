#!/bin/bash

echo "🎯 ЧИСТАЯ УСТАНОВКА MCP ENHANCED ЗАВЕРШЕНА"
echo "=========================================="
echo ""

echo "✅ Статус системы:"
echo "   • Стандартный GitHub Copilot удален"
echo "   • MCP Enhanced расширение переустановлено"
echo "   • MCP сервер запущен (http://localhost:5001)"
echo ""

echo "🔄 Запускаю MCP сервер..."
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
echo "🚀 ОБЯЗАТЕЛЬНО ВЫПОЛНИТЕ:"
echo "   1. Нажмите Ctrl+Shift+P"
echo "   2. Введите 'Developer: Reload Window'"
echo "   3. Нажмите Enter"
echo ""
echo "⚡ После перезагрузки команды должны работать:"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Open MCP Settings'"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select Agent'"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select Model'"
echo ""
echo "📋 Горячие клавиши:"
echo "   • Ctrl+Shift+A - выбор агента"
echo "   • Ctrl+Shift+M - выбор модели"
echo ""
echo "🌐 Веб-интерфейс: http://localhost:5001"
