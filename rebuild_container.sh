#!/bin/bash

echo "🔄 ПЕРЕБУДОВА КОНТЕЙНЕРА ДЛЯ УСУНЕННЯ КОНФЛІКТУ COPILOT І MCP"
echo "==========================================================="

# Создаем резервную копию настроек
echo "📦 Створюю резервну копію налаштувань..."
mkdir -p /tmp/backup_settings
cp -r /workspaces/codespaces-models/.vscode /tmp/backup_settings/

# Обновляем .devcontainer/devcontainer.json
echo "🔧 Оновлюю налаштування devcontainer..."
cat > /workspaces/codespaces-models/.devcontainer/rebuild_container.json << 'EOL'
{
  "build": {
    "dockerfile": "./Dockerfile",
    "context": "."
  },
  "features": {
    "ghcr.io/devcontainers/features/common-utils:2": {
      "username": "codespace",
      "userUid": "1000",
      "userGid": "1000"
    },
    "ghcr.io/devcontainers/features/node:1": {
      "version": "20"
    },
    "ghcr.io/devcontainers/features/python:1": {
      "version": "3.11.9",
      "installJupyterLab": "false"
    },
    "ghcr.io/devcontainers/features/git:1": {
      "version": "latest",
      "ppa": "false"
    },
    "ghcr.io/devcontainers/features/git-lfs:1": {
      "version": "latest"
    },
    "ghcr.io/devcontainers/features/github-cli:1": {
      "version": "latest"
    }
  },
  "overrideFeatureInstallOrder": [
    "ghcr.io/devcontainers/features/common-utils",
    "ghcr.io/devcontainers/features/git",
    "ghcr.io/devcontainers/features/node",
    "ghcr.io/devcontainers/features/python",
    "ghcr.io/devcontainers/features/git-lfs",
    "ghcr.io/devcontainers/features/github-cli"
  ],
  "remoteUser": "codespace",
  "containerUser": "codespace",
  "containerEnv": {
    "GITHUB_TOKEN": "${localEnv:GITHUB_TOKEN}"
  },
  "onCreateCommand": "${containerWorkspaceFolder}/.devcontainer/bootstrap",
  "postCreateCommand": "${containerWorkspaceFolder}/scripts/setup_safe.sh",
  "postStartCommand": "${containerWorkspaceFolder}/.devcontainer/quick_check.sh || echo 'Quick check completed'",
  "customizations": {
    "codespaces": {
      "disableAutomaticConfiguration": true,
      "openFiles": [
        "README.md"
      ]
    },
    "vscode": {
      "extensions": [
        "ms-ceintl.vscode-language-pack-ru",
        "ms-python.python",
        "ms-python.vscode-pylance",
        "ms-vscode.vscode-json",
        "mcp-enhanced.copilot-mcp-enhanced"
      ],
      "settings": {
        "python.defaultInterpreterPath": "/usr/local/python/current/bin/python3",
        "github.copilot.enable": false
      }
    }
  }
}
EOL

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
