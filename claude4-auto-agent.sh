#!/bin/bash

# Claude 4 Agent with MCP Playwright Auto-Testing
# Автоматичний агент для перевірки кожного виправлення

set -euo pipefail

# Кольори для виводу
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Конфігурація
CONFIG_FILE="/workspaces/codespaces-models/claude4-playwright-config.json"
TEST_DIR="/workspaces/codespaces-models/e2e-tests"
SCREENSHOTS_DIR="$TEST_DIR/screenshots"
REPORTS_DIR="$TEST_DIR/playwright-report"

echo -e "${BLUE}🤖 Запуск Claude 4 Agent з MCP Playwright Auto-Testing${NC}"
echo "=================================================="

# Функція логування
log() {
    echo -e "${BLUE}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Перевірка залежностей
check_dependencies() {
    log "Перевірка залежностей..."
    
    if ! command -v npx &> /dev/null; then
        error "npx не знайдено. Встановіть Node.js"
        exit 1
    fi
    
    if [ ! -f "$CONFIG_FILE" ]; then
        error "Конфігураційний файл не знайдено: $CONFIG_FILE"
        exit 1
    fi
    
    success "Всі залежності знайдено"
}

# Ініціалізація Playwright
init_playwright() {
    log "Ініціалізація Playwright..."
    
    cd "$TEST_DIR"
    
    if [ ! -d "node_modules" ]; then
        log "Встановлення залежностей..."
        npm install
    fi
    
    # Встановлення браузерів якщо необхідно
    if ! npx playwright list-browsers &> /dev/null; then
        log "Встановлення браузерів Playwright..."
        npx playwright install
    fi
    
    success "Playwright ініціалізовано"
}

# Запуск MCP серверів
start_mcp_servers() {
    log "Запуск MCP серверів..."
    
    # Playwright MCP сервер
    log "Запуск Playwright MCP сервера..."
    npx @modelcontextprotocol/server-playwright &
    PLAYWRIGHT_PID=$!
    
    # Models MCP сервер
    log "Запуск Models MCP сервера..."
    /workspaces/codespaces-models/models-mcp-server/models-mcp-server stdio --toolsets models,rating,testing &
    MODELS_PID=$!
    
    # Збереження PID для cleanup
    echo $PLAYWRIGHT_PID > /tmp/playwright_mcp.pid
    echo $MODELS_PID > /tmp/models_mcp.pid
    
    sleep 3
    success "MCP сервери запущено"
}

# Функція тестування після змін
run_auto_tests() {
    local test_type=${1:-"all"}
    
    log "Запуск автоматичних тестів: $test_type"
    
    cd "$TEST_DIR"
    
    # Створення директорій для звітів
    mkdir -p "$SCREENSHOTS_DIR"
    mkdir -p "$REPORTS_DIR"
    
    case $test_type in
        "functional")
            npx playwright test --project=chromium
            ;;
        "visual")
            npx playwright test --project=chromium --grep="visual"
            ;;
        "accessibility")
            npx playwright test --project=chromium --grep="a11y"
            ;;
        "all")
            npx playwright test
            ;;
    esac
    
    local exit_code=$?
    
    if [ $exit_code -eq 0 ]; then
        success "Всі тести пройшли успішно ✅"
        return 0
    else
        error "Деякі тести не пройшли ❌"
        return 1
    fi
}

# Функція моніторингу змін файлів
monitor_changes() {
    log "Початок моніторингу змін файлів..."
    
    # Використовуємо inotifywait для моніторингу
    if command -v inotifywait &> /dev/null; then
        inotifywait -m -r -e modify,create,delete \
            --exclude '(node_modules|\.git|playwright-report|screenshots)' \
            /workspaces/codespaces-models/ | while read path action file; do
            
            # Ігноруємо деякі типи файлів
            if [[ "$file" =~ \.(log|tmp|lock)$ ]]; then
                continue
            fi
            
            log "Виявлено зміну: $path$file ($action)"
            
            # Запуск тестів після зміни
            sleep 2  # Невелика затримка для завершення запису
            
            if run_auto_tests; then
                success "Автоматичні тести після зміни пройшли ✅"
            else
                warning "Автоматичні тести після зміни не пройшли ⚠️"
                log "Генерація звіту..."
                generate_failure_report
            fi
        done
    else
        warning "inotifywait не знайдено. Моніторинг змін недоступний."
    fi
}

# Генерація звіту про помилки
generate_failure_report() {
    local report_file="$REPORTS_DIR/failure-report-$(date +%Y%m%d-%H%M%S).html"
    
    log "Генерація звіту про помилки: $report_file"
    
    cat > "$report_file" << EOF
<!DOCTYPE html>
<html>
<head>
    <title>Claude 4 Auto-Testing Failure Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f44336; color: white; padding: 10px; }
        .content { padding: 20px; }
        .screenshot { max-width: 100%; border: 1px solid #ddd; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Звіт про невдалі тести - $(date)</h1>
    </div>
    <div class="content">
        <h2>Останній запуск тестів</h2>
        <p>Час: $(date)</p>
        <p>Статус: ❌ Не пройдено</p>
        
        <h2>Рекомендації для виправлення</h2>
        <ul>
            <li>Перевірте консольні помилки</li>
            <li>Перегляньте скріншоти помилок</li>
            <li>Запустіть тести в debug режимі</li>
        </ul>
    </div>
</body>
</html>
EOF
    
    success "Звіт створено: $report_file"
}

# Cleanup функція
cleanup() {
    log "Завершення роботи агента..."
    
    if [ -f /tmp/playwright_mcp.pid ]; then
        kill $(cat /tmp/playwright_mcp.pid) 2>/dev/null || true
        rm /tmp/playwright_mcp.pid
    fi
    
    if [ -f /tmp/models_mcp.pid ]; then
        kill $(cat /tmp/models_mcp.pid) 2>/dev/null || true
        rm /tmp/models_mcp.pid
    fi
    
    success "Cleanup завершено"
}

# Налаштування сигналів для cleanup
trap cleanup EXIT INT TERM

# Основна функція
main() {
    log "Початок роботи Claude 4 Agent з MCP Playwright"
    
    check_dependencies
    init_playwright
    start_mcp_servers
    
    # Початковий запуск тестів
    log "Запуск початкових тестів..."
    if run_auto_tests "all"; then
        success "Початкові тести пройшли успішно"
    else
        warning "Деякі початкові тести не пройшли"
    fi
    
    # Початок моніторингу
    log "Агент готовий до роботи! 🚀"
    log "Моніторинг змін файлів активний..."
    
    # Запуск моніторингу в фоні
    monitor_changes &
    
    # Утримання процесу активним
    while true; do
        sleep 10
        # Перевірка стану MCP серверів
        if ! kill -0 $PLAYWRIGHT_PID 2>/dev/null; then
            warning "Playwright MCP сервер зупинився. Перезапуск..."
            start_mcp_servers
        fi
    done
}

# Додаткові команди
case "${1:-start}" in
    "start")
        main
        ;;
    "test")
        init_playwright
        run_auto_tests "${2:-all}"
        ;;
    "report")
        generate_failure_report
        ;;
    "stop")
        cleanup
        ;;
    *)
        echo "Використання: $0 {start|test|report|stop}"
        echo "  start  - Запуск агента з автоматичним тестуванням"
        echo "  test   - Запуск тестів [functional|visual|accessibility|all]"
        echo "  report - Генерація звіту"
        echo "  stop   - Зупинка всіх процесів"
        exit 1
        ;;
esac
