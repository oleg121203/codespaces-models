#!/bin/bash

echo "🔄 Безпечне перезавантаження Copilot Enhanced Extension..."

# Видаляємо старе розширення
echo "🗑️ Видаляємо старе розширення..."
code --uninstall-extension copilot-enhanced-direct.copilot-enhanced-direct-chat

# Чекаємо трохи
echo "⏳ Чекаємо завершення деінсталяції..."
sleep 3

# Перебудовуємо розширення
echo "🔨 Перебудовуємо розширення..."
cd /workspaces/codespaces-models/copilot-mcp-extension
npm run compile

# Пакуємо розширення
echo "📦 Пакуємо розширення..."
vsce package --out copilot-enhanced-direct-chat-4.0.1.vsix

# Встановлюємо нове розширення
echo "⬇️ Встановлюємо нове розширення..."
code --install-extension copilot-enhanced-direct-chat-4.0.1.vsix

echo "✅ Перезавантаження завершено!"
echo "💡 Рекомендується перезапустити VS Code для повного застосування змін"
