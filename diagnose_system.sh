#!/bin/bash
echo "🔍 ДІАГНОСТИКА COPILOT ENHANCED MCP СИСТЕМИ"
echo "==========================================="

# 1. Перевірка встановлених розширень
echo "📦 Встановлені розширення:"
code --list-extensions | grep -E "(copilot|mcp|enhanced)" | while read ext; do
    echo "  ✅ $ext"
done

# 2. Перевірка MCP сервера
echo -e "\n🔧 Стан MCP сервера:"
if ps aux | grep -q '[g]ithub_models_mcp'; then
    echo "  ✅ MCP сервер запущено"
    ps aux | grep '[g]ithub_models_mcp' | head -1
else
    echo "  ❌ MCP сервер НЕ запущено"
fi

# 3. Перевірка GitHub токена
echo -e "\n🔐 GitHub токен:"
if [ -n "$GITHUB_TOKEN" ]; then
    echo "  ✅ GITHUB_TOKEN встановлено (${#GITHUB_TOKEN} символів)"
else
    echo "  ❌ GITHUB_TOKEN НЕ встановлено"
fi

# 4. Перевірка файлів конфігурації
echo -e "\n📁 Файли конфігурації:"
if [ -f "/workspaces/codespaces-models/.vscode/settings.json" ]; then
    echo "  ✅ settings.json існує"
    if grep -q "copilot-mcp" /workspaces/codespaces-models/.vscode/settings.json; then
        echo "  ✅ copilot-mcp налаштування знайдено"
    else
        echo "  ❌ copilot-mcp налаштування НЕ знайдено"
    fi
else
    echo "  ❌ settings.json НЕ існує"
fi

# 5. Перевірка портів
echo -e "\n🌐 Мережеві з'єднання:"
if netstat -tlnp 2>/dev/null | grep -q ":3001\|:8000"; then
    echo "  ✅ MCP порти активні:"
    netstat -tlnp 2>/dev/null | grep ":3001\|:8000" | head -2
else
    echo "  ⚠️ MCP порти не активні"
fi

# 6. Тестування доступу до GitHub Models
echo -e "\n🧪 Тест доступу до GitHub Models API:"
if [ -n "$GITHUB_TOKEN" ]; then
    response=$(curl -s -H "Authorization: Bearer $GITHUB_TOKEN" \
        "https://models.inference.ai.azure.com/models" \
        -H "Content-Type: application/json" | head -c 100)
    
    if [[ $response == *"models"* ]] || [[ $response == *"name"* ]]; then
        echo "  ✅ GitHub Models API доступний"
    else
        echo "  ❌ GitHub Models API недоступний або токен невірний"
    fi
else
    echo "  ⚠️ Неможливо протестувати без токена"
fi

echo -e "\n📊 ПІДСУМОК:"
echo "=============="
if code --list-extensions | grep -q "copilot-enhanced-direct"; then
    echo "✅ Розширення: OK"
else
    echo "❌ Розширення: ПОТРІБНА УСТАНОВКА"
fi

if ps aux | grep -q '[g]ithub_models_mcp'; then
    echo "✅ MCP Сервер: OK"
else
    echo "❌ MCP Сервер: ПОТРІБЕН ЗАПУСК"
fi

if [ -n "$GITHUB_TOKEN" ]; then
    echo "✅ GitHub Token: OK"
else
    echo "❌ GitHub Token: ПОТРІБНА УСТАНОВКА"
fi

echo -e "\n💡 Для повного перезапуску виконайте:"
echo "   ./full_reinstall.sh && Reload Window"
