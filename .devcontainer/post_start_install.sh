#!/bin/bash

# Post-Start Command для встановлення MCP розширення
echo "🚀 Post-Start: Installing MCP Extension..."

ROOT_DIR="/workspaces/codespaces-models"
cd "$ROOT_DIR"

# Завантаження .env файлу
if [ -f "$ROOT_DIR/.env" ] && [ -z "$GITHUB_TOKEN" ]; then
    set -a
    source "$ROOT_DIR/.env"
    set +a
    echo "✅ .env файл завантажено"
fi

# Перевірка доступності VS Code CLI
if ! command -v code >/dev/null 2>&1; then
    echo "⚠️  VS Code CLI недоступний - пропускаємо встановлення розширення"
    exit 0
fi

# Перевірка наявності VSIX файлу
VSIX_FILES=("$ROOT_DIR/copilot-mcp-extension/copilot-mcp-enhanced-"*.vsix)
if [ ! -f "${VSIX_FILES[0]}" ]; then
    echo "⚠️  VSIX файл не знайдено - розширення не скомпільовано"
    exit 0
fi

VSIX_FILE="${VSIX_FILES[0]}"

# Перевірка чи розширення вже встановлено
if code --list-extensions 2>/dev/null | grep -q "mcp-enhanced.copilot-mcp-enhanced"; then
    echo "✅ MCP розширення вже встановлено"
    exit 0
fi

# Встановлення розширення
echo "📦 Встановлення MCP розширення..."
if code --install-extension "$VSIX_FILE" --force; then
    echo "✅ MCP Extension успішно встановлено: $VSIX_FILE"
else
    echo "❌ Помилка встановлення розширення"
    echo "💡 Спробуйте встановити вручну: code --install-extension $VSIX_FILE"
    exit 1
fi

# Фінальна перевірка
if code --list-extensions | grep -q "mcp-enhanced.copilot-mcp-enhanced"; then
    echo "✅ Розширення підтверджено в списку встановлених"
    echo "🎉 MCP Enhanced готовий до використання!"
    echo ""
    echo "📋 Доступні команди:"
    echo "   • Ctrl+Shift+P → 'Copilot MCP: Select AI Model'"
    echo "   • Ctrl+Shift+P → 'Copilot MCP: Activate Enhanced Chat'"
    echo "   • Ctrl+Shift+P → 'Copilot MCP: Configure Extension'"
else
    echo "⚠️  Розширення встановлено, але не відображається в списку"
fi
