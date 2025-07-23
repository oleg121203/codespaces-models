#!/bin/bash
# run.sh - Єдиний скрипт для запуску компонентів GitHub Models MCP Server
# Автор: GitHub Models MCP Team
# Дата: 23 липня 2025 року

# Кольори для виводу
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Перевірка токену
check_token() {
    if [ -z "$GITHUB_TOKEN" ]; then
        echo -e "${RED}❌ GITHUB_TOKEN не встановлено!${NC}"
        echo -e "${YELLOW}Встановіть токен: export GITHUB_TOKEN=your_token_here${NC}"
        echo -e "${YELLOW}Або виконайте: gh auth login${NC}"
        return 1
    else
        echo -e "${GREEN}✅ GITHUB_TOKEN встановлено${NC}"
        return 0
    fi
}

# Перевірка віртуального середовища
check_venv() {
    if [ ! -d ".venv" ]; then
        echo -e "${YELLOW}⚠️ Віртуальне середовище не знайдено. Створюю...${NC}"
        make install
    fi
    
    # Активація віртуального середовища
    if [ -f ".venv/bin/activate" ]; then
        source .venv/bin/activate
        echo -e "${GREEN}✅ Віртуальне середовище активовано${NC}"
    else
        echo -e "${RED}❌ Помилка активації віртуального середовища${NC}"
        exit 1
    fi
}

# Функція для запуску MCP сервера
run_server() {
    echo -e "${YELLOW}🚀 Запуск MCP сервера...${NC}"
    echo -e "${BLUE}Сервер буде доступний на localhost:5001${NC}"
    python -m github_models_mcp.core.server
}

# Функція для запуску веб-інтерфейсу
run_web() {
    echo -e "${YELLOW}🌐 Запуск веб-інтерфейсу...${NC}"
    echo -e "${BLUE}Веб-інтерфейс буде доступний на http://localhost:8080${NC}"
    python -m github_models_mcp.gui.core.app
}

# Функція для запуску графічного інтерфейсу
run_gui() {
    echo -e "${YELLOW}🖥️ Запуск графічного інтерфейсу...${NC}"
    python -m github_models_mcp.gui.app
}

# Функція для запуску CLI
run_cli() {
    echo -e "${YELLOW}💻 Запуск CLI...${NC}"
    python -m github_models_mcp.cli.client
}

# Функція для запуску демонстрації
run_demo() {
    echo -e "${YELLOW}🎮 Запуск демонстрації...${NC}"
    python -m github_models_mcp.demo.comprehensive_demo
}

# Функція для відображення списку моделей
list_models() {
    echo -e "${YELLOW}📊 Список доступних моделей...${NC}"
    python -m github_models_mcp.utils.list_models
}

# Функція для запуску тестів
run_tests() {
    echo -e "${YELLOW}🧪 Запуск тестів...${NC}"
    python -m pytest
}

# Функція для відображення допомоги
show_help() {
    echo -e "${CYAN}🧠 GitHub Models MCP Server - Команди запуску${NC}"
    echo ""
    echo -e "${PURPLE}Використання:${NC} ./run.sh [команда]"
    echo ""
    echo -e "${PURPLE}Доступні команди:${NC}"
    echo -e "  ${GREEN}server${NC}     - Запустити MCP сервер"
    echo -e "  ${GREEN}web${NC}        - Запустити веб-інтерфейс"
    echo -e "  ${GREEN}gui${NC}        - Запустити графічний інтерфейс"
    echo -e "  ${GREEN}cli${NC}        - Запустити CLI"
    echo -e "  ${GREEN}demo${NC}       - Запустити демонстрацію"
    echo -e "  ${GREEN}models${NC}     - Показати доступні моделі"
    echo -e "  ${GREEN}test${NC}       - Запустити тести"
    echo -e "  ${GREEN}help${NC}       - Показати цю довідку"
    echo ""
    echo -e "${PURPLE}Приклад:${NC}"
    echo -e "  ${GREEN}./run.sh server${NC} - Запустити MCP сервер"
}

# Головна функція
main() {
    # Перевірка параметрів
    if [ $# -eq 0 ]; then
        show_help
        exit 0
    fi

    # Обробка команд
    case "$1" in
        server)
            check_token && check_venv && run_server
            ;;
        web)
            check_token && check_venv && run_web
            ;;
        gui)
            check_token && check_venv && run_gui
            ;;
        cli)
            check_token && check_venv && run_cli
            ;;
        demo)
            check_token && check_venv && run_demo
            ;;
        models)
            check_venv && list_models
            ;;
        test)
            check_venv && run_tests
            ;;
        help)
            show_help
            ;;
        *)
            echo -e "${RED}❌ Невідома команда: $1${NC}"
            show_help
            exit 1
            ;;
    esac
}

# Виклик головної функції з усіма параметрами
main "$@"
