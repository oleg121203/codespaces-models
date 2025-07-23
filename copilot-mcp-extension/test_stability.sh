#!/bin/bash

echo "🧪 Тестування стабільності Copilot Enhanced Extension..."
echo "======================================================="

echo "1️⃣ Перевірка активації розширення..."
timeout 30s code --list-extensions | grep copilot-enhanced-direct
if [ $? -eq 0 ]; then
    echo "✅ Розширення встановлено"
else
    echo "❌ Розширення не знайдено"
    exit 1
fi

echo ""
echo "2️⃣ Перевірка команд..."
# Цей тест можна запустити тільки коли VS Code повністю завантажений

echo ""
echo "3️⃣ Моніторинг процесів (30 секунд)..."
for i in {1..6}; do
    echo "[$i/6] Процеси VS Code: $(ps aux | grep -E 'vscode|code' | grep -v grep | wc -l)"
    echo "[$i/6] Пам'ять найбільшого процесу: $(ps aux | grep -E "(node|vscode)" | grep -v grep | awk '{print $4}' | sort -nr | head -1)%"
    sleep 5
done

echo ""
echo "4️⃣ Фінальна діагностика..."
./diagnose.sh

echo ""
echo "🎯 Результат тесту:"
PROCESS_COUNT=$(ps aux | grep -E 'vscode|code' | grep -v grep | wc -l)
if [ $PROCESS_COUNT -lt 80 ]; then
    echo "✅ Кількість процесів в нормі ($PROCESS_COUNT)"
else
    echo "⚠️ Забагато процесів ($PROCESS_COUNT) - можливі проблеми зі стабільністю"
fi
