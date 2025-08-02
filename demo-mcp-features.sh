#!/bin/bash

echo "🚀 Демонстрація MCP функціональності"
echo "======================================"

echo
echo "1. 📋 Список доступних AI моделей:"
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_models","arguments":{"type":"text","limit":5}}}' | \
/workspaces/codespaces-models/models-mcp-server/models-mcp-server stdio --toolsets models,rating 2>/dev/null | \
grep -o '{"jsonrpc.*}' | jq -r '.result.content[0].text' 2>/dev/null || echo "Можна отримати список через VS Code"

echo
echo "2. 🏆 Топ AI моделей за рейтингом:"
echo '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_top_models","arguments":{"criteria":"rating","limit":3}}}' | \
/workspaces/codespaces-models/models-mcp-server/models-mcp-server stdio --toolsets models,rating 2>/dev/null | \
grep -o '{"jsonrpc.*}' | jq -r '.result.content[0].text' 2>/dev/null || echo "Можна отримати топ моделей через VS Code"

echo
echo "3. 🔍 Що ви можете робити в VS Code:"
echo
echo "   📝 Генерація коду:"
echo "   • Автоматично вибрати найкращу модель для вашого завдання"
echo "   • Порівняти різні моделі для генерації коду"
echo "   • Оптимізувати швидкість vs якість"
echo
echo "   🖼️ Робота з зображеннями:"
echo "   • Аналіз скріншотів коду"
echo "   • Генерація діаграм та схем"
echo "   • Розпізнавання тексту на зображеннях"
echo
echo "   📊 Аналітика:"
echo "   • Відстежувати які моделі працюють найкраще"
echo "   • Експортувати дані для аналізу"
echo "   • Тренди використання AI"
echo
echo "   💰 Оптимізація витрат:"
echo "   • Вибір економічних моделей для простих завдань"
echo "   • Дорогі моделі тільки для складних завдань"
echo "   • Моніторинг витрат на AI"

echo
echo "4. 🎮 Як почати:"
echo "   1. Натисніть Ctrl+Shift+P у VS Code"
echo "   2. Введіть 'MCP' або 'Models'"
echo "   3. Оберіть потрібну функцію"
echo "   4. Насолоджуйтеся!"

echo
echo "5. 📋 Корисні команди VS Code:"
echo "   • 'MCP: List Models' - всі доступні моделі"
echo "   • 'MCP: Auto Select Model' - автовибір"
echo "   • 'MCP: Compare Models' - порівняння"
echo "   • 'MCP: Run Inference' - запуск AI"
echo "   • 'MCP: Get Analytics' - аналітика"

echo
echo "✅ Ваше MCP розширення готове до роботи!"
echo "🚀 Спробуйте Command Palette (Ctrl+Shift+P) прямо зараз!"
