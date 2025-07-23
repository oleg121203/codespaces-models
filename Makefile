# GitHub Models MCP Server - Makefile
# Автоматизація основних завдань проекту

.PHONY: help install setup test run-server run-gui run-web clean check status

# Кольори для виводу
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
PURPLE := \033[0;35m
CYAN := \033[0;36m
NC := \033[0m # No Color

# Директорії
PROJECT_DIR := $(shell pwd)
SERVER_DIR := $(PROJECT_DIR)/github-models-mcp-server
VENV_DIR := $(PROJECT_DIR)/.venv
PYTHON := $(VENV_DIR)/bin/python

# Перевірка токену
check-token:
	@if [ -z "$$GITHUB_TOKEN" ]; then \
		echo "$(RED)❌ GITHUB_TOKEN не встановлено!$(NC)"; \
		echo "$(YELLOW)Встановіть токен: export GITHUB_TOKEN=your_token_here$(NC)"; \
		exit 1; \
	else \
		echo "$(GREEN)✅ GITHUB_TOKEN встановлено$(NC)"; \
	fi

# Головна команда - показує довідку
help:
	@echo "$(CYAN)🧠 GitHub Models MCP Server - Команди Makefile$(NC)"
	@echo ""
	@echo "$(PURPLE)📦 Встановлення та налаштування:$(NC)"
	@echo "  $(GREEN)make install$(NC)        - Встановити всі залежності"
	@echo "  $(GREEN)make setup$(NC)          - Повне налаштування проекту"
	@echo "  $(GREEN)make venv$(NC)           - Створити віртуальне середовище"
	@echo ""
	@echo "$(PURPLE)🚀 Запуск сервісів:$(NC)"
	@echo "  $(GREEN)make run-server$(NC)     - Запустити MCP сервер"
	@echo "  $(GREEN)make run-web$(NC)        - Запустити веб-інтерфейс"
	@echo "  $(GREEN)make run-gui$(NC)        - Запустити GUI (якщо доступний)"
	@echo "  $(GREEN)make run-demo$(NC)       - Запустити демонстрацію"
	@echo ""
	@echo "$(PURPLE)🔍 Тестування та перевірка:$(NC)"
	@echo "  $(GREEN)make test$(NC)           - Запустити тести"
	@echo "  $(GREEN)make check$(NC)          - Перевірити синтаксис коду"
	@echo "  $(GREEN)make status$(NC)         - Показати статус проекту"
	@echo "  $(GREEN)make diagnose$(NC)       - Діагностика проблем"
	@echo ""
	@echo "$(PURPLE)🧹 Очищення:$(NC)"
	@echo "  $(GREEN)make clean$(NC)          - Очистити кеш та тимчасові файли"
	@echo "  $(GREEN)make clean-all$(NC)      - Повне очищення включно з venv"
	@echo ""
	@echo "$(PURPLE)📊 Моделі:$(NC)"
	@echo "  $(GREEN)make list-models$(NC)    - Показати доступні моделі"
	@echo "  $(GREEN)make test-models$(NC)    - Протестувати підключення до моделей"
	@echo ""
	@echo "$(PURPLE)⚙️ VS Code інтеграція:$(NC)"
	@echo "  $(GREEN)make setup-vscode$(NC)   - Налаштувати VS Code інтеграцію"
	@echo "  $(GREEN)make activate-ext$(NC)   - Активувати розширення"
@echo "Доступні команди:"
@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  $(YELLOW)%-15s$(NC) %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Встановити залежності
@echo "$(GREEN)📦 Встановлення залежностей...$(NC)"
@$(PYTHON) -m venv $(VENV) || echo "Virtual environment already exists"
@$(PIP) install --upgrade pip
@$(PIP) install -r $(PROJECT_DIR)/requirements.txt
@$(PIP) install flask flask-socketio customtkinter
@echo "$(GREEN)✅ Залежності встановлено$(NC)"

check: ## Перевірити конфігурацію
@echo "$(GREEN)🔍 Перевірка конфігурації...$(NC)"
@echo "Python: $$($(PYTHON) --version)"
@echo "Virtual env: $$([ -d $(VENV) ] && echo '✅ Існує' || echo '❌ Не знайдено')"
@echo "GitHub Token: $$([ -n "$$GITHUB_TOKEN" ] && echo '✅ Встановлено' || echo '❌ НЕ встановлено')"
@cd $(PROJECT_DIR) && PYTHONPATH=. $(VENV_PYTHON) -c "import $(MCP_MODULE); print('✅ Пакет OK')" 2>/dev/null || echo "❌ Помилка пакету"

start-server: ## Запустити MCP сервер
@echo "$(GREEN)🚀 Запуск MCP сервера...$(NC)"
@echo "Використовуйте Ctrl+C для зупинки"
@cd $(PROJECT_DIR) && PYTHONPATH=. $(VENV_PYTHON) -m $(MCP_MODULE).core.server

start-gui: ## Запустити GUI (консольний режим)
@echo "$(GREEN)🎨 Запуск GUI...$(NC)"
@cd $(PROJECT_DIR) && PYTHONPATH=. $(VENV_PYTHON) $(MCP_MODULE)/gui/minimal_gui.py

start-web: ## Запустити веб-інтерфейс
@echo "$(GREEN)🌐 Запуск веб-інтерфейсу...$(NC)"
@echo "Відкрийте http://localhost:8080 у браузері"
@cd $(PROJECT_DIR) && PYTHONPATH=. $(VENV_PYTHON) -c "from $(MCP_MODULE).gui.core.app import create_app; app, socketio = create_app(); app.run(host='0.0.0.0', port=8080, debug=True)"

test: ## Запустити тести
@echo "$(GREEN)🧪 Запуск тестів...$(NC)"
@cd $(PROJECT_DIR) && PYTHONPATH=. $(VENV_PYTHON) -c "
print('=== Тест модулів ===')
try:
    import $(MCP_MODULE)
    print('✅ Основний модуль')
    settings = $(MCP_MODULE).get_settings()
    print(f'✅ Налаштування: {len(settings.models.models)} моделей')
    print(f'✅ За замовчуванням: {settings.models.default_model}')
except Exception as e:
    print(f'❌ Помилка: {e}')
"

test-api: ## Тестувати GitHub Models API
@echo "$(GREEN)🔗 Тест GitHub Models API...$(NC)"
@cd $(PROJECT_DIR) && PYTHONPATH=. $(VENV_PYTHON) -c "
import os
if not os.getenv('GITHUB_TOKEN'):
    print('❌ GITHUB_TOKEN не встановлено')
    exit(1)
try:
    from $(MCP_MODULE).models.github_models import GitHubModelsClient
    client = GitHubModelsClient(os.getenv('GITHUB_TOKEN'))
    print('✅ Клієнт створено')
    # Простий тест
    response = client.complete('Test message', model='gpt-4o-mini', max_tokens=10)
    print('✅ API відповідає')
except Exception as e:
    print(f'❌ API помилка: {e}')
"

lint: ## Перевірити код (linting)
@echo "$(GREEN)🔍 Перевірка коду...$(NC)"
@cd $(PROJECT_DIR) && find . -name "*.py" -exec $(PYTHON) -m py_compile {} \; && echo "✅ Синтаксис OK"

clean: ## Очистити кеш та тимчасові файли
@echo "$(GREEN)🧹 Очищення...$(NC)"
@find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
@find . -type f -name "*.pyc" -delete 2>/dev/null || true
@find . -type f -name "*.pyo" -delete 2>/dev/null || true
@echo "✅ Очищено"

setup-token: ## Налаштувати GitHub Token
@echo "$(GREEN)🔑 Налаштування GitHub Token...$(NC)"
@echo "1. Перейдіть на https://github.com/settings/tokens"
@echo "2. Створіть новий token з scope 'copilot'"
@echo "3. Експортуйте токен:"
@echo "   export GITHUB_TOKEN=your_token_here"
@echo "4. Або додайте в ~/.bashrc для постійного використання"

status: ## Показати статус сервісів
@echo "$(GREEN)📊 Статус сервісів...$(NC)"
@echo "MCP Server: $$(ps aux | grep '$(MCP_MODULE).core.server' | grep -v grep | wc -l) процесів"
@echo "GUI процеси: $$(ps aux | grep 'gui' | grep python | grep -v grep | wc -l) процесів"
@echo "Порти:"
@netstat -tlpn 2>/dev/null | grep -E ":(5001|8080|3000)" || echo "Немає активних портів"

stop: ## Зупинити всі процеси
@echo "$(GREEN)🛑 Зупинка процесів...$(NC)"
@pkill -f "$(MCP_MODULE)" 2>/dev/null || true
@pkill -f "gui" 2>/dev/null || true
@echo "✅ Процеси зупинено"

info: ## Показати інформацію про проект
@echo "$(GREEN)ℹ️  Інформація про проект$(NC)"
@echo "Назва: GitHub Models MCP Server"
@echo "Призначення: Інтеграція GitHub Models з VS Code через MCP"
@echo "Директорія: $(PROJECT_DIR)"
@echo "Python модуль: $(MCP_MODULE)"
@echo "Документація: $(PROJECT_DIR)/docs/"
@echo "Конфігурація: $(PROJECT_DIR)/$(MCP_MODULE)/config/"

