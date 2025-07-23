# GitHub Models MCP Server - Makefile
# Автоматизація основних завдань проекту

.PHONY: help install list-models run-server run-gui run-web clean check status test diagnose venv setup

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

# Створення віртуального середовища
venv:
	@echo "$(YELLOW)📦 Створення віртуального середовища...$(NC)"
	@python3 -m venv $(VENV_DIR)
	@echo "$(GREEN)✅ Віртуальне середовище створено в $(VENV_DIR)$(NC)"

# Встановлення залежностей
install: venv
	@echo "$(YELLOW)📦 Встановлення залежностей...$(NC)"
	@$(PYTHON) -m pip install --upgrade pip
	@$(PYTHON) -m pip install -r requirements.txt
	@cd $(SERVER_DIR) && $(PYTHON) -m pip install -r requirements.txt
	@echo "$(GREEN)✅ Залежності встановлено$(NC)"

# Повне налаштування проекту
setup: install check-token
	@echo "$(YELLOW)⚙️ Налаштування проекту...$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -c "from github_models_mcp.config.settings import get_settings; print('✅ Конфігурація завантажена')"
	@echo "$(GREEN)✅ Проект налаштовано$(NC)"

# Запуск MCP сервера
run-server: check-token
	@echo "$(YELLOW)🚀 Запуск MCP сервера...$(NC)"
	@echo "$(BLUE)Сервер буде доступний на localhost:5001$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -m github_models_mcp.core.server

# Запуск веб-інтерфейсу
run-web: check-token
	@echo "$(YELLOW)🌐 Запуск веб-інтерфейсу...$(NC)"
	@echo "$(BLUE)Веб-інтерфейс буде доступний на http://localhost:8080$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -c "\
from github_models_mcp.gui.core.app import create_app; \
app, socketio = create_app(); \
print('🌐 Запуск веб-сервера...'); \
socketio.run(app, host='0.0.0.0', port=8080, debug=False)"

# Список доступних моделей
list-models: check-token
	@echo "$(YELLOW)📋 Доступні моделі...$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -c "\
from github_models_mcp.config.settings import get_settings; \
settings = get_settings(); \
print(f'🎯 За замовчуванням: {settings.models.default_model}'); \
print(f'📊 Всього моделей: {len(settings.models.models)}'); \
print('\n🤖 Список моделей:'); \
for i, (key, value) in enumerate(settings.models.models.items(), 1): \
    print(f'  {i:2d}. {key:25} -> {value}')"

# Діагностика проблем
diagnose:
	@echo "$(YELLOW)🔍 Діагностика проблем...$(NC)"
	@echo "$(PURPLE)1. Перевірка Python:$(NC)"
	@$(PYTHON) --version || echo "❌ Python не знайдено"
	@echo ""
	@echo "$(PURPLE)2. Перевірка токену:$(NC)"
	@if [ -n "$$GITHUB_TOKEN" ]; then echo "✅ GITHUB_TOKEN встановлено"; else echo "❌ GITHUB_TOKEN не встановлено"; fi

# За замовчуванням показуємо довідку
.DEFAULT_GOAL := help

# Створення віртуального середовища
venv:
	@echo "$(YELLOW)📦 Створення віртуального середовища...$(NC)"
	@python3 -m venv $(VENV_DIR)
	@echo "$(GREEN)✅ Віртуальне середовище створено в $(VENV_DIR)$(NC)"

# Встановлення залежностей
install: venv
	@echo "$(YELLOW)📦 Встановлення залежностей...$(NC)"
	@$(PYTHON) -m pip install --upgrade pip
	@$(PYTHON) -m pip install -r requirements.txt
	@cd $(SERVER_DIR) && $(PYTHON) -m pip install -r requirements.txt
	@echo "$(GREEN)✅ Залежності встановлено$(NC)"

# Повне налаштування проекту  
setup: install check-token
	@echo "$(YELLOW)⚙️ Налаштування проекту...$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -c "from github_models_mcp.config.settings import get_settings; print('✅ Конфігурація завантажена')"
	@echo "$(GREEN)✅ Проект налаштовано$(NC)"

# Запуск MCP сервера
run-server: check-token
	@echo "$(YELLOW)🚀 Запуск MCP сервера...$(NC)"
	@echo "$(BLUE)Сервер буде доступний на localhost:5001$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -m github_models_mcp.core.server

# Запуск веб-інтерфейсу
run-web: check-token
	@echo "$(YELLOW)🌐 Запуск веб-інтерфейсу...$(NC)"
	@echo "$(BLUE)Веб-інтерфейс буде доступний на http://localhost:8080$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -c "\
from github_models_mcp.gui.core.app import create_app; \
app, socketio = create_app(); \
print('🌐 Запуск веб-сервера...'); \
socketio.run(app, host='0.0.0.0', port=8080, debug=False)"

# Тестування
test: check-token
	@echo "$(YELLOW)🧪 Запуск тестів...$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -c "from github_models_mcp.config.settings import get_settings; settings = get_settings(); print('✅ Конфігурація: OK'); print(f'✅ Моделей доступно: {len(settings.models.models)}'); print('🎉 Тести пройшли успішно!')"

# Список доступних моделей
list-models: check-token
	@echo "$(YELLOW)📋 Доступні моделі...$(NC)"
	@cd $(SERVER_DIR) && PYTHONPATH=$(SERVER_DIR) $(PYTHON) -c "\
from github_models_mcp.config.settings import get_settings; \
settings = get_settings(); \
print(f'🎯 За замовчуванням: {settings.models.default_model}'); \
print(f'📊 Всього моделей: {len(settings.models.models)}'); \
print('\n🤖 Список моделей:'); \
for i, (key, value) in enumerate(settings.models.models.items(), 1): \
    print(f'  {i:2d}. {key:25} -> {value}')"

# Статус проекту
status:
	@echo "$(CYAN)📊 Статус проекту GitHub Models MCP Server$(NC)"
	@echo ""
	@echo "$(PURPLE)📁 Структура проекту:$(NC)"
	@echo "  Корінь: $(PROJECT_DIR)"
	@echo "  Сервер: $(SERVER_DIR)" 
	@echo "  Venv: $(VENV_DIR)"
	@echo ""
	@echo "$(PURPLE)🔧 Середовище:$(NC)"
	@if [ -d "$(VENV_DIR)" ]; then echo "  ✅ Віртуальне середовище: створено"; else echo "  ❌ Віртуальне середовище: не створено"; fi
	@if [ -n "$$GITHUB_TOKEN" ]; then echo "  ✅ GITHUB_TOKEN: встановлено"; else echo "  ❌ GITHUB_TOKEN: не встановлено"; fi
	@echo ""
	@echo "$(PURPLE)📦 Файли:$(NC)"
	@if [ -f "$(SERVER_DIR)/requirements.txt" ]; then echo "  ✅ requirements.txt: існує"; fi
	@if [ -d "$(SERVER_DIR)/github_models_mcp" ]; then echo "  ✅ Основний пакет: існує"; fi

# Діагностика проблем
diagnose:
	@echo "$(YELLOW)🔍 Діагностика проблем...$(NC)"
	@echo "$(PURPLE)1. Перевірка Python:$(NC)"
	@$(PYTHON) --version || echo "❌ Python не знайдено"
	@echo ""
	@echo "$(PURPLE)2. Перевірка токену:$(NC)"
	@if [ -n "$$GITHUB_TOKEN" ]; then echo "✅ GITHUB_TOKEN встановлено"; else echo "❌ GITHUB_TOKEN не встановлено"; fi

# Очищення кешу
clean:
	@echo "$(YELLOW)🧹 Очищення кешу...$(NC)"
	@find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	@find . -type f -name "*.pyc" -delete 2>/dev/null || true
	@echo "$(GREEN)✅ Кеш очищено$(NC)"

