#!/bin/bash

# Скрипт повного перезапуску MCP-Copilot

echo "🔄 Повний перезапуск MCP-Copilot"
echo "==============================="

# Зупинка усіх MCP серверів
echo "🛑 Зупинка існуючих MCP серверів..."
pkill -f "python.*github_models_mcp" || true

# Встановлення GitHub токена
echo "🔐 Налаштування GitHub токена..."
if [ -f "/workspaces/codespaces-models/.env" ]; then
    export GITHUB_TOKEN=$(cat /workspaces/codespaces-models/.env | grep GITHUB_TOKEN | cut -d= -f2)
    echo "✅ GitHub токен встановлено: ${GITHUB_TOKEN:0:5}..."
else
    echo "❌ Файл .env не знайдено"
    exit 1
fi

# Перекомпіляція і перевстановлення розширення
echo "🔧 Перекомпіляція MCP розширення..."
cd /workspaces/codespaces-models/copilot-mcp-extension
npm run compile
npm run package
code --install-extension copilot-mcp-enhanced-*.vsix --force

# Запуск MCP сервера
echo "🚀 Запуск MCP сервера на порту 5001..."
cd /workspaces/codespaces-models/github-models-mcp-server
nohup python -m github_models_mcp > /tmp/mcp-server.log 2>&1 &
echo "✅ MCP сервер запущено (PID: $!)"

# Перевірка API сервера
echo "🔍 Перевірка доступності API..."
sleep 2
if curl -s http://localhost:5001/ > /dev/null; then
    echo "✅ MCP API доступний на порту 5001"
else
    echo "❌ MCP API недоступний"
    echo "Перегляньте логи: /tmp/mcp-server.log"
    cat /tmp/mcp-server.log
fi

echo "==============================="
echo "🎉 Перезапуск завершено"
echo "📝 Інструкції:"
echo "1. Перезавантажте вікно VS Code (Ctrl+Shift+P → Reload Window)"
echo "2. Використайте команду 'Copilot MCP: Select AI Model' (Ctrl+Shift+P)"
echo "3. Виберіть модель зі списку"
echo "==============================="
