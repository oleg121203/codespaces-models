#!/bin/bash

echo "🔄 ПЕРЕБУДОВА КОНТЕЙНЕРА ДЛЯ УСУНЕННЯ КОНФЛІКТУ COPILOT І MCP"
echo "==========================================================="

# Создаем резервную копию настроек
echo "📦 Створюю резервну копію налаштувань..."
mkdir -p /tmp/backup_settings
cp -r /workspaces/codespaces-models/.vscode /tmp/backup_settings/

# Обновляем .devcontainer/devcontainer.json
echo "🔧 Оновлюю налаштування devcontainer..."
cp /workspaces/codespaces-models/.devcontainer/devcontainer.json /workspaces/codespaces-models/.devcontainer/devcontainer.json.backup
cp /workspaces/codespaces-models/.devcontainer/rebuild_container.json /workspaces/codespaces-models/.devcontainer/devcontainer.json
echo "✅ Конфігурація devcontainer.json оновлена"

# Обновляем .vscode/extensions.json
echo "🔧 Оновлюю extensions.json..."
cat > /workspaces/codespaces-models/.vscode/extensions.json << 'EOL'
{
    "recommendations": [
        "ms-python.python",
        "ms-toolsai.jupyter",
        "ms-toolsai.prompty",
        "mcp-enhanced.copilot-mcp-enhanced"
    ],
    "unwantedRecommendations": [
        "ms-azuretools.vscode-docker",
        "GitHub.copilot",
        "GitHub.copilot-chat"
    ]
}
EOL

echo "✅ Файли конфігурації оновлені"
echo ""
echo "🚀 ЩОБ ПЕРЕБУДУВАТИ КОНТЕЙНЕР:"
echo "   1. Натисніть Ctrl+Shift+P"
echo "   2. Введіть 'Remote-Containers: Rebuild Container'"
echo "   3. Натисніть Enter"
echo ""
echo "💡 ВАЖЛИВО: Перебудова контейнера займе деякий час!"
echo "   Після перебудови запустіть скрипт: ./reload_vs_code.sh"
echo ""
