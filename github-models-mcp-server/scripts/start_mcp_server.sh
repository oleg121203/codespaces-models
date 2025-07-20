#!/bin/bash

# Скрипт для легкого запуска GitHub Models MCP Server

# Определение текущего каталога
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Проверка наличия GITHUB_TOKEN
if [ -z "$GITHUB_TOKEN" ]; then
    echo "❌ GITHUB_TOKEN не установлен!"
    echo "Пожалуйста, установите токен с помощью команды:"
    echo "export GITHUB_TOKEN=your_token_here"
    echo ""
    echo "Или запустите скрипт настройки:"
    echo "python /workspaces/codespaces-models/scripts/github_token_setup.py"
    exit 1
fi

# Настройка PYTHONPATH
export PYTHONPATH="$SCRIPT_DIR/src:$PYTHONPATH"

# Проверка установленных зависимостей
echo "🔍 Проверка зависимостей..."
if ! pip list | grep -q "pydantic"; then
    echo "📦 Установка зависимостей из requirements.txt..."
    pip install -r "$SCRIPT_DIR/requirements.txt"
fi

# Запуск сервера
echo "🚀 Запуск GitHub Models MCP Server..."
echo "💡 Для использования в VS Code настройте .vscode/settings.json согласно VSCODE_INTEGRATION.md"
echo ""
python "$SCRIPT_DIR/../github_models_mcp/core/server.py"
