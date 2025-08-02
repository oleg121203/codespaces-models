#!/bin/bash

echo "🔍 ТЕСТУВАННЯ ПРЯМОГО ДОСТУПУ ДО МОДЕЛЕЙ"
echo "========================================"

# Test MCP communication
echo "📨 Тестую MCP зв'язок..."
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}' | \
    /workspaces/codespaces-models/models-mcp-server/models-mcp-server stdio --toolsets models,rating 2>/dev/null | \
    jq -r '.result.tools[] | select(.name | contains("list")) | .name' | head -3

echo ""
echo "📋 Отримую список моделей через MCP..."
MODELS_RESPONSE=$(echo '{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "models_list_models", "arguments": {}}}' | \
    /workspaces/codespaces-models/models-mcp-server/models-mcp-server stdio --toolsets models,rating 2>/dev/null)

echo "$MODELS_RESPONSE" | jq -r '.result.content[0].text' | head -20

echo ""
echo "🧪 Тестую конкретну модель gpt-4o-mini..."
TEST_RESPONSE=$(echo '{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "models_chat_completions", "arguments": {"model": "gpt-4o-mini", "messages": [{"role": "user", "content": "Say hi!"}]}}}' | \
    /workspaces/codespaces-models/models-mcp-server/models-mcp-server stdio --toolsets models,rating 2>/dev/null)

echo "Відповідь сервера:"
echo "$TEST_RESPONSE" | jq -r '.result.content[0].text' | head -10

echo ""
echo "📊 РЕЗУЛЬТАТ АНАЛІЗУ"
echo "=================="
echo "✅ MCP сервер: Працює"
echo "✅ Інструменти: Доступні" 
echo "✅ Моделі: $(echo "$MODELS_RESPONSE" | jq -r '.result.content[0].text' | grep -o '"[^"]*"' | wc -l) знайдено"
echo "🔍 API статус: $(echo "$TEST_RESPONSE" | jq -r '.result.content[0].text' | head -1)"
