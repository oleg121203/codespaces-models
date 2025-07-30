#!/bin/bash
echo "🎯 Installing MCP Extension after rebuild..."

# Чекаємо доступності VS Code
RETRY_COUNT=0
MAX_RETRIES=30

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if command -v code >/dev/null 2>&1; then
        echo "✅ VS Code CLI доступний"
        break
    fi
    echo "⏳ Очікування VS Code CLI... ($((RETRY_COUNT + 1))/$MAX_RETRIES)"
    sleep 2
    RETRY_COUNT=$((RETRY_COUNT + 1))
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo "❌ VS Code CLI недоступний після $MAX_RETRIES спроб"
    echo "💡 Встановіть розширення вручну: code --install-extension /workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-1.0.0.vsix"
    exit 1
fi

# Видалення старих версій
echo "🧹 Видалення старих версій..."
code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced || true

# Встановлення нової версії
echo "📦 Встановлення MCP розширення..."
if code --install-extension "/workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-1.0.0.vsix" --force; then
    echo "✅ MCP Extension успішно встановлено!"
else
    echo "❌ Помилка встановлення розширення"
    exit 1
fi

# Перевірка встановлення
if code --list-extensions | grep -q "mcp-enhanced.copilot-mcp-enhanced"; then
    echo "✅ Розширення підтверджено в списку встановлених"
else
    echo "⚠️  Розширення встановлено, але не відображається в списку"
fi

echo "🎉 Встановлення розширення завершено!"
