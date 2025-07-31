#!/bin/bash

# Canvas MCP Development Server
# Запуск Canvas API і Frontend одночасно

set -e

# Кольори для виводу
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Конфігурація
API_PORT=3000
FRONTEND_PORT=5174
API_DIR="models-mcp-server/canvas-api"
FRONTEND_DIR="canvas-frontend"

# Функції
print_logo() {
    echo -e "${BLUE}"
    echo "  ██████╗ █████╗ ███╗   ██╗██╗   ██╗ █████╗ ███████╗"
    echo " ██╔════╝██╔══██╗████╗  ██║██║   ██║██╔══██╗██╔════╝"
    echo " ██║     ███████║██╔██╗ ██║██║   ██║███████║███████╗"
    echo " ██║     ██╔══██║██║╚██╗██║╚██╗ ██╔╝██╔══██║╚════██║"
    echo " ╚██████╗██║  ██║██║ ╚████║ ╚████╔╝ ██║  ██║███████║"
    echo "  ╚═════╝╚═╝  ╚═╝╚═╝  ╚═══╝  ╚═══╝  ╚═╝  ╚═╝╚══════╝"
    echo -e "${NC}"
    echo -e "${GREEN}Visual Development Platform${NC}"
    echo ""
}

check_dependencies() {
    echo -e "${YELLOW}🔍 Перевірка залежностей...${NC}"
    
    # Перевірка Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js не встановлено${NC}"
        exit 1
    fi
    
    # Перевірка npm
    if ! command -v npm &> /dev/null; then
        echo -e "${RED}❌ npm не встановлено${NC}"
        exit 1
    fi
    
    # Перевірка директорій
    if [ ! -d "$API_DIR" ]; then
        echo -e "${RED}❌ Директорія API не знайдена: $API_DIR${NC}"
        exit 1
    fi
    
    if [ ! -d "$FRONTEND_DIR" ]; then
        echo -e "${RED}❌ Директорія Frontend не знайдена: $FRONTEND_DIR${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Всі залежності в порядку${NC}"
}

install_dependencies() {
    echo -e "${YELLOW}📦 Встановлення залежностей...${NC}"
    
    echo -e "${BLUE}Встановлення Canvas API залежностей...${NC}"
    cd "$API_DIR" && npm install
    cd - > /dev/null
    
    echo -e "${BLUE}Встановлення Frontend залежностей...${NC}"
    cd "$FRONTEND_DIR" && npm install
    cd - > /dev/null
    
    echo -e "${GREEN}✅ Залежності встановлено${NC}"
}

start_api() {
    echo -e "${BLUE}🎨 Запуск Canvas API на порті $API_PORT...${NC}"
    cd "$API_DIR"
    node server.js &
    API_PID=$!
    echo $API_PID > /tmp/canvas-api.pid
    cd - > /dev/null
}

start_frontend() {
    echo -e "${BLUE}⚡ Запуск Frontend на порті $FRONTEND_PORT...${NC}"
    cd "$FRONTEND_DIR"
    npm run dev &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > /tmp/canvas-frontend.pid
    cd - > /dev/null
}

wait_for_service() {
    local port=$1
    local name=$2
    local max_attempts=30
    local attempt=1
    
    echo -e "${YELLOW}⏳ Очікування запуску $name...${NC}"
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s http://localhost:$port/health > /dev/null 2>&1 || \
           curl -s http://localhost:$port > /dev/null 2>&1; then
            echo -e "${GREEN}✅ $name запущено успішно${NC}"
            return 0
        fi
        
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo -e "${RED}❌ $name не вдалося запустити за відведений час${NC}"
    return 1
}

show_status() {
    echo ""
    echo -e "${GREEN}🚀 Canvas MCP запущено!${NC}"
    echo ""
    echo -e "${YELLOW}📡 Сервіси:${NC}"
    echo -e "  Canvas API: ${BLUE}http://localhost:$API_PORT${NC}"
    echo -e "  Frontend:   ${BLUE}http://localhost:$FRONTEND_PORT${NC}"
    echo ""
    echo -e "${YELLOW}📋 Корисні команди:${NC}"
    echo -e "  Статус:     ${GREEN}make status${NC}"
    echo -e "  Зупинити:   ${GREEN}make stop${NC}"
    echo -e "  Логи:       ${GREEN}make logs${NC}"
    echo -e "  Тестувати:  ${GREEN}make test-api${NC}"
    echo ""
}

cleanup() {
    echo -e "${YELLOW}🧹 Очищення...${NC}"
    if [ -f /tmp/canvas-api.pid ]; then
        kill $(cat /tmp/canvas-api.pid) 2>/dev/null || true
        rm -f /tmp/canvas-api.pid
    fi
    if [ -f /tmp/canvas-frontend.pid ]; then
        kill $(cat /tmp/canvas-frontend.pid) 2>/dev/null || true
        rm -f /tmp/canvas-frontend.pid
    fi
    exit 0
}

# Обробка сигналів
trap cleanup SIGINT SIGTERM

# Головна функція
main() {
    case "${1:-dev}" in
        "install")
            print_logo
            check_dependencies
            install_dependencies
            ;;
        "dev")
            print_logo
            check_dependencies
            
            # Встановлення залежностей якщо потрібно
            if [ ! -d "$API_DIR/node_modules" ] || [ ! -d "$FRONTEND_DIR/node_modules" ]; then
                install_dependencies
            fi
            
            # Запуск сервісів
            start_api
            sleep 3
            start_frontend
            
            # Очікування запуску
            wait_for_service $API_PORT "Canvas API"
            wait_for_service $FRONTEND_PORT "Frontend"
            
            show_status
            
            # Очікування сигналу завершення
            echo -e "${YELLOW}Натисніть Ctrl+C для зупинки...${NC}"
            wait
            ;;
        "stop")
            echo -e "${YELLOW}🛑 Зупинка Canvas MCP...${NC}"
            cleanup
            ;;
        "status")
            echo -e "${GREEN}📊 Статус Canvas MCP:${NC}"
            echo ""
            if curl -s http://localhost:$API_PORT/health > /dev/null 2>&1; then
                echo -e "Canvas API: ${GREEN}✅ Працює${NC}"
            else
                echo -e "Canvas API: ${RED}❌ Недоступний${NC}"
            fi
            
            if curl -s http://localhost:$FRONTEND_PORT > /dev/null 2>&1; then
                echo -e "Frontend:   ${GREEN}✅ Працює${NC}"
            else
                echo -e "Frontend:   ${RED}❌ Недоступний${NC}"
            fi
            ;;
        "help"|*)
            print_logo
            echo -e "${YELLOW}Використання:${NC}"
            echo "  ./dev.sh [команда]"
            echo ""
            echo -e "${YELLOW}Команди:${NC}"
            echo "  dev      - Запустити Canvas MCP (за замовчуванням)"
            echo "  install  - Встановити залежності"
            echo "  stop     - Зупинити сервіси"
            echo "  status   - Показати статус"
            echo "  help     - Показати цю довідку"
            echo ""
            echo -e "${YELLOW}Або використовуйте Makefile:${NC}"
            echo "  make dev     - Запустити Canvas MCP"
            echo "  make install - Встановити залежності"
            echo "  make status  - Показати статус"
            echo "  make help    - Показати всі команди"
            ;;
    esac
}

# Запуск
main "$@"
