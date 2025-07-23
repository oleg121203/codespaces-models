#!/bin/bash

echo "🚀 Активація Copilot MCP Enhanced..."

# Завантаження змінних середовища
source /workspaces/codespaces-models/.env
export GITHUB_TOKEN

# Перезапуск VS Code з відключенням кешу
echo "🔄 Перезавантаження VS Code..."
echo "Виконайте наступні команди в VS Code:"
echo "1. Ctrl+Shift+P (Command Palette)"
echo "2. Введіть: Developer: Reload Window"
echo "3. Або: Developer: Restart Extension Host"

# Перевірка статусу розширень
echo -e "\n📦 Статус розширень:"
code --list-extensions | grep copilot | while read ext; do
    echo "  ✅ $ext"
done

# Інструкції по використанню
echo -e "\n💡 Як використовувати моделі:"
echo "1. Відкрийте Copilot Chat (Ctrl+Shift+I)"
echo "2. Спробуйте команди:"
echo "   • @mcp-enhanced help"
echo "   • @github-models list models"
echo "   • Або просто введіть питання"
echo ""
echo "3. Або через Command Palette:"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Select AI Model'"
echo "   • Ctrl+Shift+P → 'Copilot MCP: Chat with Agent'"

echo -e "\n✅ Готово! Перезавантажте VS Code для активації."
