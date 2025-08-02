#!/bin/bash

# Демонстрація повної інтеграції MCP Sentry з Canvas API
# Цей скрипт показує, як MCP Sentry інструменти в чаті
# можуть взаємодіяти з Canvas API для автоматичного виправлення помилок

echo "🚀 Демонстрація MCP Sentry Integration"
echo "======================================"
echo ""

# 1. Створюємо помилку в Canvas API
echo "1️⃣ Генеруємо тестову помилку..."
RESPONSE=$(curl -s http://localhost:3000/api/v1/test/error?type=validation)
echo "   Відповідь: $RESPONSE"
echo ""

# 2. Отримуємо статистику помилок
echo "2️⃣ Отримуємо статистику помилок..."
STATS=$(curl -s http://localhost:3000/api/v1/mcp/sentry/stats)
echo "   Статистика: $STATS"
echo ""

# 3. Генеруємо аналітичний звіт
echo "3️⃣ Генеруємо аналітичний звіт..."
REPORT=$(curl -s http://localhost:3000/api/v1/mcp/sentry/analysis-report)
echo "   Звіт готовий!"
echo ""

# 4. Симулюємо AI виправлення від MCP Sentry
echo "4️⃣ Симулюємо AI виправлення від MCP Sentry..."

# Генеруємо новий ID помилки (імітуємо реальний)
ERROR_ID="error_$(date +%s)_$(openssl rand -hex 4)"

# Створюємо тестову помилку з відомим ID
curl -s http://localhost:3000/api/v1/test/error?type=permission > /dev/null

# Симулюємо відправку AI виправлення через webhook
AI_FIX_RESPONSE=$(curl -s -X POST http://localhost:3000/api/v1/mcp/sentry/webhook/ai-fix \
  -H "Content-Type: application/json" \
  -d "{
    \"errorId\": \"${ERROR_ID}\",
    \"aiAnalysis\": {
      \"rootCause\": \"Missing permission validation middleware\",
      \"impact\": \"medium\",
      \"confidence\": 0.9
    },
    \"recommendedFix\": {
      \"description\": \"Add permission validation middleware\",
      \"code\": \"// Permission validation middleware\\nconst checkPermissions = (requiredRole) => {\\n  return (req, res, next) => {\\n    const userRole = req.user?.role || 'guest';\\n    if (userRole !== requiredRole) {\\n      return res.status(403).json({\\n        success: false,\\n        error: 'Insufficient permissions',\\n        required: requiredRole,\\n        current: userRole\\n      });\\n    }\\n    next();\\n  };\\n};\",
      \"priority\": \"high\"
    },
    \"confidence\": 0.92
  }")

echo "   AI Виправлення: $AI_FIX_RESPONSE"
echo ""

# 5. Отримуємо оновлену статистику
echo "5️⃣ Отримуємо оновлену статистику..."
FINAL_STATS=$(curl -s http://localhost:3000/api/v1/mcp/sentry/stats)
echo "   Фінальна статистика: $FINAL_STATS"
echo ""

echo "✅ Демонстрація завершена!"
echo ""
echo "🔗 Зв'язок MCP Sentry ↔ Canvas API:"
echo "   📊 MCP Sentry (чат) → reads errors → Sentry Cloud ← sends errors ← Canvas API"
echo "   🛠️ MCP Sentry (чат) → sends fixes → Canvas API webhook → applies fixes"
echo "   📈 Canvas API → reports metrics → MCP Sentry (чат) → shows analytics"
echo ""
echo "🎯 Доступні інтеграційні команди:"
echo "   • GET  /api/v1/mcp/sentry/stats - Статистика для MCP Sentry"
echo "   • POST /api/v1/mcp/sentry/webhook/ai-fix - Webhook для AI виправлень"
echo "   • GET  /api/v1/mcp/sentry/analysis-report - Звіт для AI аналізу"
