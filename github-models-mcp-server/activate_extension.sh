#!/bin/bash

echo "🚀 Активація Copilot MCP Enhanced..."

# Завантаження змінних середовища
source /workspaces/codespaces-models/.env
export GITHUB_TOKEN

echo -e "\n📦 Статус розширень:"
code --list-extensions | grep copilot | while read ext; do
    echo "  ✅ $ext"
done

echo -e "\n💡 Як використовувати моделі:"
echo "1. Відкрийте Copilot Chat (Ctrl+Shift+I)"
echo "2. Спробуйте команди:"
echo "   • @mcp-enhanced help"
echo "   • @github-models list models"
echo ""
echo "3. Через Command Palette (Ctrl+Shift+P):"
echo "   • 'Copilot MCP: Select AI Model'"
echo "   • 'Copilot MCP: Chat with Agent'"

echo -e "\n✅ Готово! Перезавантажте VS Code для активації."
