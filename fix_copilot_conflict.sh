#!/bin/bash

echo "🔧 ОКОНЧАТЕЛЬНОЕ РЕШЕНИЕ КОНФЛИКТА COPILOT"
echo "=========================================="

# 1. Удаляем стандартные расширения Copilot из devcontainer.json
echo "📝 Обновляем devcontainer.json..."
jq '.customizations.vscode.extensions |= map(select(. != "github.copilot" and . != "github.copilot-chat"))' \
   /workspaces/codespaces-models/.devcontainer/devcontainer.json > /tmp/devcontainer_new.json
mv /tmp/devcontainer_new.json /workspaces/codespaces-models/.devcontainer/devcontainer.json

# 2. Создаем файл исключений расширений
echo "🚫 Создаем файл исключений расширений..."
mkdir -p /workspaces/codespaces-models/.vscode
cat > /workspaces/codespaces-models/.vscode/extensions.json << 'EXTENSIONS_EOF'
{
    "recommendations": [
        "ms-ceintl.vscode-language-pack-ru",
        "ms-python.python", 
        "ms-python.vscode-pylance",
        "ms-vscode.vscode-json",
        "mcp-enhanced.copilot-mcp-enhanced"
    ],
    "unwantedRecommendations": [
        "github.copilot",
        "github.copilot-chat",
        "github.copilot-labs"
    ]
}
EXTENSIONS_EOF

# 3. Обновляем настройки VS Code
echo "⚙️ Обновляем настройки VS Code..."
cat > /workspaces/codespaces-models/.vscode/settings.json << 'SETTINGS_EOF'
{
  "python.defaultInterpreterPath": "/usr/local/python/current/bin/python3",
  "python.pythonPath": "/usr/local/python/current/bin/python3",
  "copilot-mcp.interceptMode": "full",
  "github.copilot.enable": false,
  "github-copilot.enable": false,
  "extensions.autoUpdate": false,
  "extensions.autoCheckUpdates": false,
  "copilot-mcp.mcpServers": {
    "github-models": {
      "name": "GitHub Models MCP",
      "command": "/usr/local/python/current/bin/python3",
      "args": ["-m", "github_models_mcp"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      },
      "enabled": true
    }
  },
  "copilot-mcp.aiModels": {
    "github-gpt-4o": {
      "name": "GPT-4o (OpenAI)",
      "provider": "github",
      "model": "gpt-4o",
      "maxTokens": 128000,
      "temperature": 0.7,
      "enabled": true
    },
    "github-gpt-4o-mini": {
      "name": "GPT-4o Mini (OpenAI)",
      "provider": "github", 
      "model": "gpt-4o-mini",
      "maxTokens": 128000,
      "temperature": 0.7,
      "enabled": true
    }
  }
}
SETTINGS_EOF

# 4. Создаем постоянный блокировщик Copilot расширений
echo "🛡️ Создаем постоянную защиту от автоустановки Copilot..."
cat > /workspaces/codespaces-models/.vscode/block_copilot.sh << 'BLOCK_EOF'
#!/bin/bash
# Этот скрипт будет запускаться при каждом старте VS Code
while true; do
    sleep 5
    # Проверяем и удаляем стандартные расширения Copilot
    if code --list-extensions | grep -q "github.copilot"; then
        echo "🚫 Обнаружен github.copilot - удаляю..."
        code --uninstall-extension github.copilot || true
    fi
    if code --list-extensions | grep -q "github.copilot-chat"; then 
        echo "🚫 Обнаружен github.copilot-chat - удаляю..."
        code --uninstall-extension github.copilot-chat || true
    fi
done &
BLOCK_EOF

chmod +x /workspaces/codespaces-models/.vscode/block_copilot.sh

# 5. Перезапускаем MCP сервер с правильным токеном
echo "🔄 Перезапускаем MCP сервер..."
pkill -f "github_models_mcp" || true
sleep 3

# Загружаем переменные окружения
source /workspaces/codespaces-models/.env

echo "🔑 Проверяем GitHub токен..."
if [ -z "$GITHUB_TOKEN" ]; then
    echo "❌ GitHub токен не найден в .env файле"
    exit 1
fi

echo "✅ GitHub токен найден: ${GITHUB_TOKEN:0:10}..."

# Запускаем сервер в правильной директории с токеном
echo "🚀 Запускаем MCP сервер на порту 5002..."
cd /workspaces/codespaces-models/github-models-mcp-server
GITHUB_TOKEN=$GITHUB_TOKEN FLASK_RUN_PORT=5002 python -m github_models_mcp.gui.app > /tmp/mcp_server.log 2>&1 &
MCP_PID=$!
echo $MCP_PID > /tmp/mcp_server.pid

echo "⏳ Ожидание запуска сервера..."
for i in {1..15}; do
    if curl -s http://localhost:5002 > /dev/null 2>&1; then
        echo "✅ MCP сервер успешно запущен (PID: $MCP_PID) на http://localhost:5002"
        break
    fi
    
    if [ $i -eq 15 ]; then
        echo "❌ MCP сервер не удалось запустить"
        echo "📋 Логи сервера:"
        cat /tmp/mcp_server.log
        exit 1
    fi
    
    echo "Попытка $i из 15..."
    sleep 2
done

echo ""
echo "✅ ГОТОВО! Теперь:"
echo "1. Нажмите Ctrl+Shift+P"
echo "2. Введите 'Developer: Reload Window'"
echo "3. После перезагрузки стандартный Copilot не должен устанавливаться"
echo ""
echo "🌐 Веб-интерфейс MCP доступен: http://localhost:5002"
echo ""
