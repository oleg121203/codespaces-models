#!/bin/bash
echo "🔧 Швидке виправлення MCP Extension..."

# 1. Перевірка файлів
if [ ! -f "copilot-mcp-extension/out/extension.js" ]; then
    echo "⚠️ Extension не скомпільований"
    cd copilot-mcp-extension
    npm run compile
    cd ..
fi

# 2. Перевірка VSIX
VSIX_FILE=$(ls copilot-mcp-extension/copilot-mcp-enhanced-*.vsix 2>/dev/null | head -1)
if [ -z "$VSIX_FILE" ]; then
    echo "�� Створення VSIX..."
    cd copilot-mcp-extension
    npm run package
    cd ..
fi

# 3. Встановлення
echo "🔧 Встановлення розширення..."
code --install-extension copilot-mcp-extension/copilot-mcp-enhanced-*.vsix --force

echo "✅ Готово! Перезавантажте VS Code (Ctrl+Shift+P → Reload Window)"
