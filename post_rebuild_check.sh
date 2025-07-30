#!/bin/bash

# Post-Rebuild Verification Script
echo "🔍 Post-Rebuild Verification for Enhanced MCP"
echo "=============================================="

# Функція для перевірки з таймаутом
check_with_timeout() {
    local description="$1"
    local command="$2"
    local timeout_sec="${3:-10}"
    
    echo -n "🔄 $description... "
    
    if timeout "$timeout_sec" bash -c "$command" >/dev/null 2>&1; then
        echo "✅"
        return 0
    else
        echo "❌"
        return 1
    fi
}

# 1. Базові перевірки
echo "📋 Базові перевірки:"
check_with_timeout "VS Code доступний" "code --version"
check_with_timeout "Python доступний" "python3 --version"
check_with_timeout "Node.js доступний" "node --version"
check_with_timeout "NPM доступний" "npm --version"

# 2. Перевірка GitHub токена
echo -e "\n🔐 GitHub Token:"
if [ -n "$GITHUB_TOKEN" ]; then
    echo "✅ GITHUB_TOKEN встановлено (${GITHUB_TOKEN:0:5}...)"
else
    if [ -f "/workspaces/codespaces-models/.env" ]; then
        echo "⚠️  GITHUB_TOKEN не в environment, але .env файл існує"
    else
        echo "❌ GITHUB_TOKEN відсутній"
    fi
fi

# 3. Перевірка MCP Server
echo -e "\n📦 MCP Server:"
if python3 -c "import github_models_mcp" 2>/dev/null; then
    echo "✅ MCP Server модуль доступний"
else
    echo "❌ MCP Server модуль недоступний"
fi

# 4. Перевірка VS Code розширень
echo -e "\n🧩 VS Code Extensions:"
EXTENSIONS=$(code --list-extensions 2>/dev/null || echo "")
if echo "$EXTENSIONS" | grep -q "mcp-enhanced.copilot-mcp-enhanced"; then
    echo "✅ MCP Enhanced розширення встановлено"
else
    echo "❌ MCP Enhanced розширення НЕ встановлено"
fi

if echo "$EXTENSIONS" | grep -q "ms-python.python"; then
    echo "✅ Python розширення встановлено"
else
    echo "❌ Python розширення НЕ встановлено"
fi

# 5. Перевірка VSIX файлів
echo -e "\n📁 VSIX Files:"
VSIX_FILES=(/workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-*.vsix)
if [ -f "${VSIX_FILES[0]}" ]; then
    echo "✅ VSIX файл знайдено: ${VSIX_FILES[0]}"
else
    echo "❌ VSIX файл НЕ знайдено"
fi

# 6. Перевірка VS Code settings
echo -e "\n⚙️  VS Code Settings:"
if [ -f "/workspaces/codespaces-models/.vscode/settings.json" ]; then
    echo "✅ .vscode/settings.json існує"
    if grep -q "copilot-mcp" "/workspaces/codespaces-models/.vscode/settings.json"; then
        echo "✅ MCP налаштування знайдено в settings.json"
    else
        echo "❌ MCP налаштування відсутні в settings.json"
    fi
else
    echo "❌ .vscode/settings.json НЕ існує"
fi

# 7. Тест команд VS Code
echo -e "\n🎯 VS Code Commands Test:"
echo "Доступні команди для тестування:"
echo "  • Ctrl+Shift+P → 'Copilot MCP: Select AI Model'"
echo "  • Ctrl+Shift+P → 'Copilot MCP: Activate Enhanced Chat'"
echo "  • Ctrl+Shift+P → 'Copilot MCP: Configure Extension'"

# 8. Рекомендації
echo -e "\n💡 Рекомендації:"
echo "1. Перезавантажте VS Code: Ctrl+Shift+P → 'Developer: Reload Window'"
echo "2. Спробуйте команди MCP через Command Palette"
echo "3. Якщо команди не працюють, виконайте:"
echo "   ./quick_mcp_test.sh"

# 9. Фінальний статус
echo -e "\n📊 Фінальний статус:"

# Підрахунок успішних перевірок
SUCCESS_COUNT=0
TOTAL_CHECKS=8

# Логіка підрахунку (спрощена)
[ -n "$(command -v code)" ] && ((SUCCESS_COUNT++))
[ -n "$(command -v python3)" ] && ((SUCCESS_COUNT++))
[ -n "$GITHUB_TOKEN" ] || [ -f "/workspaces/codespaces-models/.env" ] && ((SUCCESS_COUNT++))
python3 -c "import github_models_mcp" 2>/dev/null && ((SUCCESS_COUNT++))
echo "$EXTENSIONS" | grep -q "mcp-enhanced.copilot-mcp-enhanced" && ((SUCCESS_COUNT++))
[ -f "${VSIX_FILES[0]}" ] && ((SUCCESS_COUNT++))
[ -f "/workspaces/codespaces-models/.vscode/settings.json" ] && ((SUCCESS_COUNT++))
grep -q "copilot-mcp" "/workspaces/codespaces-models/.vscode/settings.json" 2>/dev/null && ((SUCCESS_COUNT++))

echo "Успішних перевірок: $SUCCESS_COUNT/$TOTAL_CHECKS"

if [ $SUCCESS_COUNT -ge 6 ]; then
    echo "🎉 Система готова до роботи!"
    exit 0
else
    echo "⚠️  Потрібна додаткова налаштування"
    exit 1
fi
