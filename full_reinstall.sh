#!/bin/bash
echo "🔄 Повна реінсталяція MCP Enhanced..."

# Видалення старої версії
echo "🧹 Видалення старих версій..."
code --uninstall-extension copilot-enhanced-direct.copilot-enhanced-direct-chat 2>/dev/null || true
code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced 2>/dev/null || true
rm -rf ~/.vscode-server/extensions/copilot-enhanced-direct.copilot-enhanced-direct-chat-*
rm -rf ~/.vscode-server/extensions/mcp-enhanced.copilot-mcp-enhanced-*

# Перейти до папки розширення
cd /workspaces/codespaces-models/copilot-mcp-extension

# Очистити та перебудувати
echo "🔧 Перебудова розширення..."
rm -rf node_modules out
npm install
npm run compile

# Встановити нову версію
echo "📦 Встановлення copilot-enhanced-direct-chat-4.1.0.vsix..."
code --install-extension copilot-enhanced-direct-chat-4.1.0.vsix --force

echo -e "\n✅ Готово! Виконайте:"
echo "1. Ctrl+Shift+P → 'Developer: Reload Window'"
echo "2. Після перезавантаження відкрийте Copilot Chat"
echo "3. Перевірте випадаючий список моделей в інтерфейсі чату"
