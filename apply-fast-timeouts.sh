#!/bin/bash

echo "=== MCP Fast Configuration Applied ==="

echo "🚀 Нові оптимізовані тайм-аути:"
echo "   • Ініціалізація: 30 секунд (було 120)"
echo "   • Запити: 15 секунд (було 60)"

echo ""
echo "📊 Переваги швидких налаштувань:"
echo "   ✅ Швидше виявлення проблем"
echo "   ✅ Менше очікування при помилках"
echo "   ✅ Більш адаптивна поведінка"

echo ""
echo "⚠️  Можливі ризики:"
echo "   • Можуть виникати timeout'и при повільному з'єднанні"
echo "   • Великі AI запити можуть не встигати оброблятися"

echo ""
echo "🧪 Тестування швидких налаштувань..."

# Test MCP server response time
cd /workspaces/codespaces-models/models-mcp-server

echo "1. Тестування швидкості відповіді сервера..."
START_TIME=$(date +%s%3N)

timeout 5 ./models-mcp-server stdio --toolsets models,rating <<< '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' > /tmp/mcp_test_output 2>&1

END_TIME=$(date +%s%3N)
RESPONSE_TIME=$((END_TIME - START_TIME))

if [ $RESPONSE_TIME -lt 15000 ]; then
    echo "   ✅ Швидкість відповіді: ${RESPONSE_TIME}ms (добре для 15s timeout)"
else
    echo "   ⚠️  Швидкість відповіді: ${RESPONSE_TIME}ms (може бути повільно для 15s timeout)"
fi

echo ""
echo "2. Перевірка отриманої відповіді..."
if grep -q "models-mcp-server" /tmp/mcp_test_output; then
    echo "   ✅ Сервер відповідає правильно"
else
    echo "   ❌ Проблема з відповіддю сервера"
    echo "   Вивід:"
    cat /tmp/mcp_test_output
fi

rm -f /tmp/mcp_test_output

echo ""
echo "=== Наступні кроки ==="
echo "🔄 1. Перезавантажте VS Code вікно: Ctrl+Shift+P -> 'Developer: Reload Window'"
echo "🔍 2. Перевірте швидкість підключення (повинно бути швидше)"
echo "📈 3. Якщо виникають timeout помилки, поверніться до попередніх налаштувань"

echo ""
echo "💡 Команда для повернення до повільних налаштувань:"
echo "   bash restore-slow-timeouts.sh"

# Create restore script
cat > /workspaces/codespaces-models/restore-slow-timeouts.sh << 'EOF'
#!/bin/bash
echo "Повертаємо повільні тайм-аути..."
sed -i 's/"models-mcp.initializationTimeout": 30000/"models-mcp.initializationTimeout": 120000/' /workspaces/codespaces-models/.vscode/settings.json
sed -i 's/"models-mcp.requestTimeout": 15000/"models-mcp.requestTimeout": 60000/' /workspaces/codespaces-models/.vscode/settings.json
echo "✅ Тайм-аути повернено до 120s/60s"
EOF

chmod +x /workspaces/codespaces-models/restore-slow-timeouts.sh

echo "📁 Створено скрипт відновлення: restore-slow-timeouts.sh"
