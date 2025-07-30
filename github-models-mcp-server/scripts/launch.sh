#!/bin/bash
# Launcher для GitHub Models MCP Server

echo "🚀 GitHub Models MCP Server Launcher"
echo "===================================="

# Перевірка Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 не знайдено!"
    exit 1
fi

echo "✅ Python: $(python3 --version)"

# Перевірка токена
if [ -z "$GITHUB_TOKEN" ]; then
    echo "❌ GITHUB_TOKEN не встановлено!"
    echo "Встановіть токен: export GITHUB_TOKEN=your_token"
    exit 1
fi

echo "✅ GitHub Token: встановлено"

# Перевірка залежностей
echo "📦 Перевірка залежностей..."
if ! python3 -c "import openai, asyncio" 2>/dev/null; then
    echo "⚠️ Встановлення залежностей..."
    pip install -r requirements.txt
fi

echo "✅ Залежності: встановлено"

# Вибір режиму запуску
echo ""
echo "Виберіть режим запуску:"
echo "1) 🎮 Демонстрація можливостей"
echo "2) 🧪 Тестування компонентів" 
echo "3) 🖥️ Запуск MCP сервера"
echo "4) 📖 Показати інструкції"

read -p "Ваш вибір (1-4): " choice

case $choice in
    1)
        echo "🎮 Запуск демонстрації..."
        python3 demo.py
        ;;
    2)
        echo "🧪 Запуск тестів..."
        python3 test_server.py
        ;;
    3)
        echo "🖥️ Запуск MCP сервера..."
        cd src && python3 server.py
        ;;
    4)
        echo "📖 Показ інструкцій..."
        cat INSTALL.md
        ;;
    *)
        echo "❌ Невірний вибір!"
        exit 1
        ;;
esac
