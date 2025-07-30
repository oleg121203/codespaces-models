#!/bin/bash

echo "🔧 Manual MCP Enhanced Setup"
echo "============================"

echo "🔍 Виявлено проблему з автоматичною установкою після rebuild."
echo "Запускаємо ручну установку..."

# Перехід до робочої директорії
cd /workspaces/codespaces-models

# Завантаження токена
if [ -f ".env" ]; then
    export $(grep -v '^#' .env | xargs)
    echo "✅ Токен завантажено з .env"
fi

# Встановлення залежностей для MCP Extension
echo ""
echo "📦 Встановлення залежностей..."
cd copilot-mcp-extension
npm install

# Компіляція TypeScript
echo ""
echo "🔨 Компіляція TypeScript..."
npm run compile

# Створення VSIX пакету
echo ""
echo "📦 Створення VSIX пакету..."
npm run package

# Встановлення розширення
echo ""
echo "🔧 Встановлення розширення..."
if [ -f "copilot-mcp-enhanced-1.1.0.vsix" ]; then
    code --install-extension ./copilot-mcp-enhanced-1.1.0.vsix --force
    echo "✅ Розширення встановлено успішно!"
else
    echo "❌ VSIX файл не знайдено"
    exit 1
fi

# Перевірка встановлення
echo ""
echo "🔍 Перевірка встановлення..."
code --list-extensions | grep mcp-enhanced || echo "❌ Розширення не знайдено"

echo ""
echo "✅ Ручна установка завершена!"
echo ""
echo "🚀 Наступні кроки:"
echo "   1. Перезавантажте VS Code: Ctrl+Shift+P → 'Developer: Reload Window'"
echo "   2. Відкрийте чат і спробуйте: @mcp Привіт!"
echo ""
