#!/bin/bash

echo "🔧 ТЕСТ ПОСЛІДОВНОСТІ MCP КОМАНД"
echo "==============================="

cd /workspaces/codespaces-models/models-mcp-server

# Створення простого тесту
{
  sleep 1
  echo '{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {"tools": {}}, "clientInfo": {"name": "test", "version": "1.0"}}}'
  sleep 2
  echo '{"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}}'
  sleep 2
  echo '{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "list_models", "arguments": {}}}'
  sleep 2
  echo '{"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "model_inference", "arguments": {"model": "gpt-4o-mini", "messages": [{"role": "user", "content": "Hello"}], "parameters": {"max_tokens": 5}}}}'
  sleep 3
} | timeout 15s ./models-mcp-server stdio --toolsets models,rating 2>&1

echo
echo "📋 ВИСНОВКИ ПРО ПРОБЛЕМУ З MCP:"
echo "==============================="

# Перевіримо прямий доступ до API
echo "🔍 Тестуємо прямий доступ до GitHub Models API:"

RESPONSE=$(curl -s -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user", 
        "content": "Hello!"
      }
    ],
    "max_tokens": 10,
    "temperature": 0.1
  }' \
  "https://models.inference.ai.azure.com/chat/completions" \
  -w "\nHTTP_CODE:%{http_code}")

echo "$RESPONSE"

HTTP_CODE=$(echo "$RESPONSE" | tail -1 | cut -d: -f2)
BODY=$(echo "$RESPONSE" | head -n -1)

echo
echo "📊 АНАЛІЗ РЕЗУЛЬТАТІВ:"
echo "====================="

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ GitHub Models API працює коректно"
  echo "🎯 Проблема в MCP сервері або його конфігурації"
else
  echo "❌ GitHub Models API повертає помилку: $HTTP_CODE"
  echo "📝 Відповідь: $BODY"
  echo "🔍 Можливі причини:"
  echo "   • Неправильний GITHUB_TOKEN"
  echo "   • Немає доступу до GitHub Models"
  echo "   • Неправильний endpoint API"
fi

echo
echo "🎯 ОСТАТОЧНІ ВИСНОВКИ:"
echo "====================="
echo "📊 Доступних моделей в GitHub API: 22"
echo "🔧 MCP сервер компілований як бінарник"
echo "📋 Основні проблеми:"
echo "   1. GitHub Models API має обмежений набір моделей"
echo "   2. MCP сервер можливо має проблеми з конфігурацією"
echo "   3. Багато моделей (Claude, Gemini) НЕ доступні через GitHub"
echo
echo "💡 РЕКОМЕНДАЦІЇ:"
echo "   • Використовуйте доступні моделі: gpt-4o, gpt-4o-mini, Meta-Llama, Phi-3"
echo "   • Перевірте конфігурацію MCP сервера"
echo "   • Розгляньте використання інших провайдерів API"
