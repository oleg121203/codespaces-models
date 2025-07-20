#!/bin/bash

# 🚀 GitHub Models MCP Server Launcher
# Універсальний скрипт для запуску різних режимів сервера

set -e

# Кольори для виводу
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Функція для виводу кольорового тексту
print_color() {
    echo -e "${1}${2}${NC}"
}

# Функція для перевірки GitHub токена
check_github_token() {
    if [ -z "$GITHUB_TOKEN" ]; then
        print_color $RED "❌ GITHUB_TOKEN не знайдено в змінних середовища"
        print_color $YELLOW "💡 Для налаштування токена запустіть:"
        print_color $CYAN "   python /workspaces/codespaces-models/scripts/github_token_setup.py"
        return 1
    else
        print_color $GREEN "✅ GitHub токен знайдено"
        return 0
    fi
}

# Функція для налаштування Python path
setup_python_path() {
    local script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
    export PYTHONPATH="${script_dir}/src:${PYTHONPATH}"
    print_color $BLUE "📁 PYTHONPATH: ${script_dir}/src"
}

# Функція для перевірки залежностей
check_dependencies() {
    print_color $BLUE "🔍 Перевірка залежностей..."
    
    # Перевірка Python
    if ! command -v python &> /dev/null; then
        print_color $RED "❌ Python не знайдено"
        return 1
    fi
    
    # Перевірка pip packages
    local missing_packages=()
    
    if ! python -c "import mcp" &> /dev/null; then
        missing_packages+=("mcp")
    fi
    
    if ! python -c "import openai" &> /dev/null; then
        missing_packages+=("openai")
    fi
    
    if [ ${#missing_packages[@]} -gt 0 ]; then
        print_color $YELLOW "⚠️  Відсутні пакети: ${missing_packages[*]}"
        print_color $BLUE "📦 Встановлюємо залежності..."
        pip install -r requirements.txt
        print_color $GREEN "✅ Залежності встановлено"
    else
        print_color $GREEN "✅ Всі залежності присутні"
    fi
}

# Функція для запуску тестів
run_tests() {
    print_color $PURPLE "🧪 Запуск тестів..."
    echo
    
    if python simple_test.py; then
        print_color $GREEN "✅ Всі тести пройдені успішно!"
        return 0
    else
        print_color $RED "❌ Тести провалилися"
        return 1
    fi
}

# Функція для запуску CLI
run_cli() {
    print_color $CYAN "🖥️  Запуск CLI інтерфейсу..."
    print_color $YELLOW "💡 Введіть 'help' для списку команд або 'exit' для виходу"
    echo
    python cli.py
}

# Функція для запуску демо
run_demo() {
    print_color $PURPLE "🎭 Запуск демонстрації..."
    echo
    python demo.py
}

# Функція для запуску MCP сервера
run_server() {
    print_color $BLUE "🚀 Запуск MCP сервера..."
    print_color $YELLOW "💡 Сервер працюватиме в режимі stdio для інтеграції з VS Code"
    print_color $YELLOW "💡 Для зупинки натисніть Ctrl+C"
    echo
    python github_models_mcp/core/server.py
}

# Функція для показу допомоги
show_help() {
    cat << EOF
$(print_color $CYAN "🧠 GitHub Models MCP Server Launcher")
$(print_color $CYAN "=========================================")

$(print_color $YELLOW "📋 Доступні команди:")

  $(print_color $GREEN "test")     - Запустити автотести
  $(print_color $GREEN "cli")      - Інтерактивний CLI режим  
  $(print_color $GREEN "demo")     - Демонстрація можливостей
  $(print_color $GREEN "server")   - Запуск MCP сервера для VS Code
  $(print_color $GREEN "check")    - Перевірка системи та налаштувань
  $(print_color $GREEN "install")  - Встановлення залежностей
  $(print_color $GREEN "help")     - Ця довідка

$(print_color $YELLOW "📝 Приклади використання:")

  $(print_color $CYAN "./launcher.sh test")        # Перевірити, що все працює
  $(print_color $CYAN "./launcher.sh cli")         # Інтерактивний режим
  $(print_color $CYAN "./launcher.sh demo")        # Подивитися демо
  $(print_color $CYAN "./launcher.sh server")      # Запустити для VS Code

$(print_color $YELLOW "⚙️  Налаштування VS Code:")

Додайте до .vscode/settings.json:
$(print_color $CYAN '{
  "mcp.servers": {
    "github-models": {
      "command": "python",
      "args": ["'$(pwd)'/github_models_mcp/core/server.py"],
      "env": {"GITHUB_TOKEN": "${env:GITHUB_TOKEN}"}
    }
  }
}')

EOF
}

# Функція для перевірки системи
check_system() {
    print_color $BLUE "🔍 Перевірка системи..."
    echo
    
    # Перевірка Python
    print_color $BLUE "Python версія: $(python --version)"
    
    # Перевірка поточної директорії
    print_color $BLUE "Поточна директорія: $(pwd)"
    
    # Перевірка структури проекту
    print_color $BLUE "📁 Структура проекту:"
    if [ -d "github_models_mcp/core" ] && [ -f "github_models_mcp/core/server.py" ]; then
        print_color $GREEN "  ✅ github_models_mcp/core/server.py"
    else
        print_color $RED "  ❌ github_models_mcp/core/server.py"
    fi
    
    if [ -f "requirements.txt" ]; then
        print_color $GREEN "  ✅ requirements.txt"
    else
        print_color $RED "  ❌ requirements.txt"
    fi
    
    # Перевірка GitHub токена
    echo
    check_github_token
    
    # Перевірка залежностей
    echo
    check_dependencies
    
    print_color $GREEN "🎉 Перевірка завершена!"
}

# Функція для встановлення
install_dependencies() {
    print_color $BLUE "📦 Встановлення залежностей..."
    
    if [ -f "requirements.txt" ]; then
        pip install -r requirements.txt
        print_color $GREEN "✅ Залежності встановлено"
    else
        print_color $RED "❌ Файл requirements.txt не знайдено"
        return 1
    fi
}

# Головна функція
main() {
    # Встановлення Python path
    setup_python_path
    
    # Переключення в директорію скрипта
    cd "$(dirname "${BASH_SOURCE[0]}")"
    
    print_color $CYAN "🧠 GitHub Models MCP Server"
    print_color $CYAN "=========================="
    echo
    
    case "${1:-help}" in
        "test")
            check_github_token && check_dependencies && run_tests
            ;;
        "cli")
            check_github_token && check_dependencies && run_cli
            ;;
        "demo")
            check_github_token && check_dependencies && run_demo
            ;;
        "server")
            check_github_token && check_dependencies && run_server
            ;;
        "check")
            check_system
            ;;
        "install")
            install_dependencies
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Запуск головної функції
main "$@"
