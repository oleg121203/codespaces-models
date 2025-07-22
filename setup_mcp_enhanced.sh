#!/bin/bash
# Скрипт автоматичного налаштування MCP Enhanced після rebuild dev container

set -e

echo "🚀 Налаштування MCP Enhanced розширення..."

# 1. Перевірка .env файлу
if [ ! -f ".env" ]; then
    echo "⚠️  .env файл не знайдено"
    if command -v gh &> /dev/null && gh auth status &> /dev/null; then
        echo "📝 Створення .env з поточним GitHub токеном..."
        echo "GITHUB_TOKEN=$(gh auth token)" > .env
        echo "✅ .env файл створено"
    else
        echo "❌ GitHub CLI не автентифіковано. Виконайте: gh auth login"
        echo "📝 Створення шаблону .env..."
        cp .env.example .env
        echo "⚠️  Встановіть GITHUB_TOKEN в .env файлі"
    fi
fi

# 2. Встановлення залежностей MCP сервера
echo "📦 Встановлення залежностей MCP сервера..."
cd github-models-mcp-server
pip install -e . > /dev/null 2>&1
cd ..

# 3. Компіляція і встановлення MCP Enhanced розширення
echo "🔧 Компіляція MCP Enhanced розширення..."
cd copilot-mcp-extension

# Встановлення npm залежностей
npm install > /dev/null 2>&1

# Компіляція TypeScript
npm run compile > /dev/null 2>&1

# Створення .vsix пакету
npm run package > /dev/null 2>&1

# Встановлення розширення
echo "📦 Встановлення MCP Enhanced розширення..."
code --install-extension ./copilot-mcp-enhanced-1.0.0.vsix --force

cd ..

# 4. Перевірка статусу
echo ""
echo "✅ Налаштування завершено!"
echo ""
echo "📋 Статус:"
echo "  • .env файл: $([ -f .env ] && echo "✅ Створено" || echo "❌ Відсутній")"
echo "  • MCP сервер: $(pip show github-models-mcp-server > /dev/null 2>&1 && echo "✅ Встановлено" || echo "❌ Не встановлено")"
echo "  • MCP Enhanced: $(code --list-extensions | grep -q "mcp-enhanced" && echo "✅ Встановлено" || echo "❌ Не встановлено")"
echo ""
echo "🎯 Для запуску демонстрації: python demo_mcp_replacement.py"
