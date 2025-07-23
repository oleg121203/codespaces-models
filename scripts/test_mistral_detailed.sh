#!/bin/bash

echo "🧪 Детальний тест Mistral-large-2407"
echo "=================================="

# Перевіряємо токен
if [ -z "$GITHUB_TOKEN" ]; then
    echo "❌ GITHUB_TOKEN не встановлено"
    exit 1
fi

echo "✅ GITHUB_TOKEN встановлено"

# Перевіряємо доступність API
echo "🔍 Перевіряємо доступність API..."
api_status=$(curl -s -w "%{http_code}" -o /dev/null "https://models.inference.ai.azure.com/models" \
    -H "Authorization: Bearer $GITHUB_TOKEN")

echo "📊 API статус код: $api_status"

if [ "$api_status" -ne 200 ]; then
    echo "❌ API недоступний"
    exit 1
fi

# Перевіряємо наявність моделі
echo "🔍 Перевіряємо наявність Mistral-large-2407..."
model_exists=$(curl -s -H "Authorization: Bearer $GITHUB_TOKEN" \
    "https://models.inference.ai.azure.com/models" | \
    grep -c "Mistral-large-2407" || echo "0")

echo "📊 Знайдено моделей з назвою: $model_exists"

if [ "$model_exists" -eq 0 ]; then
    echo "❌ Mistral-large-2407 не знайдено в списку моделей"
    exit 1
fi

echo "✅ Mistral-large-2407 знайдено в списку"

# Тестуємо запит
echo "🧪 Тестуємо запит до моделі..."

response=$(curl -s -m 30 -w "HTTPSTATUS:%{http_code}" \
    -X POST "https://models.inference.ai.azure.com/chat/completions" \
    -H "Authorization: Bearer $GITHUB_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "model": "Mistral-large-2407",
        "messages": [{"role": "user", "content": "Say hello"}],
        "max_tokens": 10,
        "temperature": 0.1
    }')

# Витягуємо HTTP статус
http_code=$(echo "$response" | grep -o "HTTPSTATUS:[0-9]*" | cut -d: -f2)
body=$(echo "$response" | sed 's/HTTPSTATUS:[0-9]*$//')

echo "📊 HTTP статус: $http_code"

if [ "$http_code" -eq 200 ]; then
    echo "✅ Запит успішний!"
    echo "📝 Відповідь:"
    echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
else
    echo "❌ Помилка запиту"
    echo "📄 Відповідь сервера:"
    echo "$body"
fi
