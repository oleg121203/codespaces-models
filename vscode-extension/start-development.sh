#!/bin/bash

# VS Code Extension Development Script
# Скрипт для розробки та тестування VS Code Extension

set -e

echo "🚀 Starting GitHub Models MCP VS Code Extension Development"

# Колори для виводу
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функція для виводу кольорового тексту
print_color() {
    printf "${1}${2}${NC}\n"
}

# Перевірка наявності VS Code
if ! command -v code &> /dev/null; then
    print_color $RED "❌ VS Code не знайдено. Встановіть VS Code для продовження."
    exit 1
fi

# Перевірка наявності Node.js
if ! command -v npm &> /dev/null; then
    print_color $RED "❌ Node.js/npm не знайдено. Встановіть Node.js для продовження."
    exit 1
fi

# Перевірка наявності Python
if ! command -v python3 &> /dev/null; then
    print_color $RED "❌ Python 3 не знайдено. Встановіть Python 3 для продовження."
    exit 1
fi

print_color $BLUE "📦 Встановлення залежностей..."

# Встановлення залежностей для VS Code extension
cd /workspaces/codespaces-models/vscode-extension
if [ ! -d "node_modules" ]; then
    print_color $YELLOW "Installing npm dependencies..."
    npm install
fi

# Компіляція TypeScript
print_color $YELLOW "Компіляція TypeScript..."
npm run compile

# Перевірка чи запущений MCP сервер
MCP_SERVER_URL="http://localhost:8000"
if curl -s "$MCP_SERVER_URL/api/v1/health" > /dev/null 2>&1; then
    print_color $GREEN "✅ MCP Server вже запущений на $MCP_SERVER_URL"
else
    print_color $YELLOW "🔄 Запуск MCP Server..."
    
    # Запуск MCP сервера в фоні
    cd /workspaces/codespaces-models/github-models-mcp-server
    python -m github_models_mcp.gui.core.app &
    MCP_PID=$!
    
    # Збереження PID для можливості зупинки
    echo $MCP_PID > /tmp/mcp_server.pid
    
    # Чекаємо поки сервер запуститься
    print_color $YELLOW "Очікування запуску MCP Server..."
    for i in {1..30}; do
        if curl -s "$MCP_SERVER_URL/api/v1/health" > /dev/null 2>&1; then
            print_color $GREEN "✅ MCP Server успішно запущений!"
            break
        fi
        sleep 1
        echo -n "."
    done
    
    if ! curl -s "$MCP_SERVER_URL/api/v1/health" > /dev/null 2>&1; then
        print_color $RED "❌ Не вдалося запустити MCP Server"
        exit 1
    fi
fi

# Створення .vsix файлу
print_color $YELLOW "📦 Створення VS Code Extension package..."
cd /workspaces/codespaces-models/vscode-extension

# Встановлення vsce якщо не встановлено
if ! command -v vsce &> /dev/null; then
    print_color $YELLOW "Встановлення vsce..."
    npm install -g @vscode/vsce
fi

# Створення .vsix файлу
vsce package --out mcp-extension.vsix

print_color $GREEN "✅ Extension package створено: mcp-extension.vsix"

# Встановлення extension в VS Code
print_color $YELLOW "🔧 Встановлення extension в VS Code..."
code --install-extension mcp-extension.vsix --force

print_color $GREEN "✅ Extension встановлено в VS Code!"

# Відкриття VS Code з тестовим workspace
print_color $YELLOW "🚀 Відкриття VS Code..."

# Створення тестового workspace
mkdir -p /tmp/mcp-test-workspace
cd /tmp/mcp-test-workspace

# Створення тестових файлів
cat > test.py << 'EOF'
# Test file for MCP VS Code Extension
def hello_world():
    """Test function for AI completion"""
    print("Hello from MCP!")
    
def calculate_sum(a, b):
    """Calculate sum of two numbers"""
    return a + b

# Try typing here and test MCP completion
EOF

cat > test.js << 'EOF'
// Test JavaScript file for MCP
function greet(name) {
    console.log(`Hello, ${name}!`);
}

// Try typing here and test MCP completion
EOF

cat > README.md << 'EOF'
# MCP VS Code Extension Test Workspace

This workspace is for testing the GitHub Models MCP VS Code Extension.

## Features to test:

1. **Enhanced Chat**: Use the MCP chat panel in the sidebar
2. **Copilot Interception**: Try using GitHub Copilot - it will be enhanced by MCP
3. **Context-aware completions**: Type code and see enhanced suggestions
4. **Control Panel**: Open Command Palette and run "MCP: Open Control Panel"

## Commands:

- `Ctrl+Shift+P` → "MCP: Enhanced Chat with GitHub Models"
- `Ctrl+Shift+P` → "MCP: Open Control Panel" 
- `Ctrl+Shift+P` → "MCP: Toggle Copilot Interception"

Enjoy testing! 🚀
EOF

# Відкриття VS Code
code . --new-window

print_color $GREEN "🎉 VS Code Extension готовий до тестування!"
print_color $BLUE "📋 Інструкції:"
print_color $NC "1. Відкрийте Command Palette (Ctrl+Shift+P)"
print_color $NC "2. Введіть 'MCP: Open Control Panel' для відкриття панелі управління"
print_color $NC "3. Спробуйте Enhanced Chat в sidebar"
print_color $NC "4. Тестуйте Copilot interception"
print_color $NC ""
print_color $YELLOW "📊 MCP Server доступний на: $MCP_SERVER_URL"
print_color $YELLOW "🎮 Control Panel: $MCP_SERVER_URL"

# Функція для зупинки сервера
cleanup() {
    print_color $YELLOW "🛑 Зупинка MCP Server..."
    if [ -f /tmp/mcp_server.pid ]; then
        kill $(cat /tmp/mcp_server.pid) 2>/dev/null || true
        rm /tmp/mcp_server.pid
    fi
}

# Встановлення обробника сигналів
trap cleanup EXIT

print_color $GREEN "✨ Все готово! Натисніть Ctrl+C для зупинки."

# Очікування сигналу зупинки
read -p "Натисніть Enter для зупинки MCP Server..."
