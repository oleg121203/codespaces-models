#!/bin/bash

echo "🔍 Діагностика Copilot Extensions..."
echo "=================================="

echo "📋 Встановлені Copilot розширення:"
code --list-extensions --show-versions | grep -i copilot

echo ""
echo "🔧 Перевірка конфліктів..."

# Перевіряємо кількість Copilot розширень
COPILOT_COUNT=$(code --list-extensions | grep -i copilot | wc -l)
echo "Знайдено Copilot розширень: $COPILOT_COUNT"

if [ $COPILOT_COUNT -gt 3 ]; then
    echo "⚠️ УВАГА: Занадто багато Copilot розширень може викликати конфлікти!"
fi

echo ""
echo "💾 Використання пам'яті Node.js процесів:"
ps aux | grep -E "(node|vscode)" | grep -v grep | awk '{print $11, $4}' | sort -k2 -nr | head -10

echo ""
echo "🏃 Активні VS Code процеси:"
ps aux | grep -E "code|vscode" | grep -v grep | wc -l

echo ""
echo "📊 Загальна статистика системи:"
echo "Memory usage: $(free -h | grep Mem | awk '{print $3 "/" $2}')"
echo "CPU load: $(uptime | awk '{print $10}' | sed 's/,//')"

echo ""
echo "🎯 Рекомендації:"
echo "1. Якщо Remote Extension Host падає, спробуйте ./reload_extension.sh"
echo "2. Перевірте чи не встановлено дублікатів розширень"
echo "3. Перезапустіть VS Code якщо проблема триває"
