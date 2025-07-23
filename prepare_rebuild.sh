#!/bin/bash

echo "🔄 Підготовка до Rebuild DevContainer"
echo "===================================="

echo "📋 Поточний стан:"
echo "   - MCP Enhanced Extension: $(code --list-extensions | grep mcp-enhanced || echo 'Не встановлено')"
echo "   - GitHub Token: ${GITHUB_TOKEN:+✅ Встановлен}${GITHUB_TOKEN:-❌ Відсутній}"
echo "   - Workspace: $(pwd)"

echo ""
echo "🔧 Що відбудеться після rebuild:"
echo "   1. ✅ Bootstrap скрипт налаштує базове середовище"
echo "   2. ✅ auto_setup_mcp.sh скомпілює MCP Enhanced"
echo "   3. ✅ post_start_install.sh встановить VSIX пакет"
echo "   4. ✅ quick_check.sh перевірить установку"

echo ""
echo "📝 Після rebuild зробіть:"
echo "   1. Перезавантажте VS Code: Ctrl+Shift+P → 'Developer: Reload Window'"
echo "   2. Перевірте розширення: code --list-extensions | grep mcp"
echo "   3. Відкрийте чат і спробуйте @mcp"

echo ""
echo "🚀 Готові до rebuild? Натисніть Ctrl+Shift+P → 'Dev Containers: Rebuild Container'"
echo ""
echo "⚠️  Важливо: .env файл з токеном залишиться, всі налаштування збережуться!"
echo ""

# Створимо бекап поточної конфігурації
echo "💾 Створюємо бекап поточного стану..."
mkdir -p /tmp/mcp_backup
cp -r /workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-1.1.0.vsix /tmp/mcp_backup/ 2>/dev/null || echo "   ⚠️  VSIX файл не знайдено (буде створено після rebuild)"
cp /workspaces/codespaces-models/.env /tmp/mcp_backup/ 2>/dev/null || echo "   ⚠️  .env файл не знайдено"

echo "✅ Підготовка завершена! Можете робити rebuild."
