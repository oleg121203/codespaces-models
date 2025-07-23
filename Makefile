# GitHub Models MCP Server - Makefile
# Оптимізований робочий процес

.PHONY: help install run-server run-web run-gui run-cli test check format lint clean clean-all status diagnose setup-vscode list-models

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
VENV_DIR := $(PROJECT_DIR)/.venv
PYTHON := $(VENV_DIR)/bin/python

# Перевірка токену
check-token:
	@if [ -z "$$GITHUB_TOKEN" ]; then \
		echo "$(RED)❌ GITHUB_TOKEN не встановлено!$(NC)"; \
		echo "$(YELLOW)Встановіть токен: export GITHUB_TOKEN=your_token_here$(NC)"; \
		echo "$(YELLOW)Або виконайте: gh auth login$(NC)"; \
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
	@echo "  $(GREEN)make install-dev$(NC)    - Встановити залежності для розробки"
	@echo "  $(GREEN)make install-gui$(NC)    - Встановити залежності для GUI"
	@echo "  $(GREEN)make setup-vscode$(NC)   - Налаштувати VS Code"
	@echo ""
	@echo "$(PURPLE)🚀 Запуск сервісів:$(NC)"
	@echo "  $(GREEN)make run-server$(NC)     - Запустити MCP сервер"
	@echo "  $(GREEN)make run-web$(NC)        - Запустити веб-інтерфейс"
	@echo "  $(GREEN)make run-gui$(NC)        - Запустити графічний інтерфейс"
	@echo "  $(GREEN)make run-cli$(NC)        - Запустити CLI"
	@echo ""
	@echo "$(PURPLE)🔍 Тестування та перевірка:$(NC)"
	@echo "  $(GREEN)make test$(NC)           - Запустити тести"
	@echo "  $(GREEN)make check$(NC)          - Перевірити синтаксис коду (linting)"
	@echo "  $(GREEN)make format$(NC)         - Форматувати код"
	@echo "  $(GREEN)make lint$(NC)           - Лише lint без форматування"
	@echo ""
	@echo "$(PURPLE)📊 Інформація:$(NC)"
	@echo "  $(GREEN)make list-models$(NC)    - Показати доступні моделі"
	@echo "  $(GREEN)make status$(NC)         - Показати статус проекту"
	@echo "  $(GREEN)make diagnose$(NC)       - Діагностика проблем"
	@echo ""
	@echo "$(PURPLE)🧹 Очищення:$(NC)"
	@echo "  $(GREEN)make clean$(NC)          - Очистити кеш та тимчасові файли"
	@echo "  $(GREEN)make clean-all$(NC)      - Повне очищення включно з venv"

# Встановлення залежностей
install:
	@echo "$(YELLOW)📦 Створення віртуального середовища та встановлення залежностей...$(NC)"
	@python3 -m venv $(VENV_DIR)
	@$(PYTHON) -m pip install --upgrade pip
	@$(PYTHON) -m pip install -e .
	@echo "$(GREEN)✅ Проект успішно встановлено в режимі редагування.$(NC)"

# Встановлення залежностей для розробки
install-dev: install
	@echo "$(YELLOW)📦 Встановлення залежностей для розробки...$(NC)"
	@$(PYTHON) -m pip install -e ".[dev]"
	@echo "$(GREEN)✅ Залежності для розробки встановлено.$(NC)"

# Встановлення залежностей для GUI
install-gui: install
	@echo "$(YELLOW)📦 Встановлення залежностей для GUI...$(NC)"
	@$(PYTHON) -m pip install -e ".[gui]"
	@echo "$(GREEN)✅ Залежності для GUI встановлено.$(NC)"

# Встановлення залежностей для Notebook
install-notebook: install
	@echo "$(YELLOW)📦 Встановлення залежностей для Notebook...$(NC)"
	@$(PYTHON) -m pip install -e ".[notebook]"
	@echo "$(GREEN)✅ Залежності для Notebook встановлено.$(NC)"

# Запуск MCP сервера
run-server: check-token
	@echo "$(YELLOW)🚀 Запуск MCP сервера...$(NC)"
	@echo "$(BLUE)Сервер буде доступний на localhost:5001$(NC)"
	@$(PYTHON) -m github_models_mcp.core.server

# Запуск веб-інтерфейсу
run-web: check-token
	@echo "$(YELLOW)🌐 Запуск веб-інтерфейсу...$(NC)"
	@echo "$(BLUE)Веб-інтерфейс буде доступний на http://localhost:8080$(NC)"
	@$(PYTHON) -m github_models_mcp.gui.core.app

# Запуск графічного інтерфейсу
run-gui: check-token
	@echo "$(YELLOW)🖥️ Запуск графічного інтерфейсу...$(NC)"
	@$(PYTHON) -m github_models_mcp.gui.app

# Запуск CLI
run-cli: check-token
	@echo "$(YELLOW)💻 Запуск CLI...$(NC)"
	@$(PYTHON) -m github_models_mcp.cli.client

# Список доступних моделей
list-models: check-token
	@echo "$(YELLOW)📊 Список доступних моделей...$(NC)"
	@$(PYTHON) -m github_models_mcp.utils.list_models

# Тестування
test:
	@echo "$(YELLOW)🔍 Запуск тестів...$(NC)"
	@$(PYTHON) -m pytest

# Перевірка коду
check: lint format
	@echo "$(GREEN)✅ Перевірка коду успішно завершена.$(NC)"

# Лінтинг
lint:
	@echo "$(YELLOW)🎨 Перевірка стилю коду з ruff...$(NC)"
	@$(PYTHON) -m ruff check .
	@echo "$(YELLOW)🔒 Перевірка типів з mypy...$(NC)"
	@$(PYTHON) -m mypy .

# Форматування коду
format:
	@echo "$(YELLOW)🎨 Форматування коду з ruff...$(NC)"
	@$(PYTHON) -m ruff --fix .
	@echo "$(YELLOW)🎨 Форматування коду з black...$(NC)"
	@$(PYTHON) -m black .

# Очищення
clean:
	@echo "$(YELLOW)🧹 Очищення кешу...$(NC)"
	@find . -type f -name '*.pyc' -delete
	@find . -type d -name '__pycache__' -delete
	@rm -rf .mypy_cache .pytest_cache .ruff_cache
	@echo "$(GREEN)✅ Кеш очищено$(NC)"

clean-all: clean
	@echo "$(YELLOW)🧹 Повне очищення...$(NC)"
	@rm -rf $(VENV_DIR) build dist *.egg-info
	@echo "$(GREEN)✅ Проект повністю очищено$(NC)"

# Налаштування VS Code
setup-vscode:
	@echo "$(YELLOW)⚙️ Налаштування VS Code...$(NC)"
	@mkdir -p .vscode
	@echo '{
    "python.defaultInterpreterPath": "${workspaceFolder}/.venv/bin/python",
    "python.linting.enabled": true,
    "python.linting.pylintEnabled": false,
    "python.linting.flake8Enabled": false,
    "python.linting.mypyEnabled": true,
    "python.linting.ruffEnabled": true,
    "python.formatting.provider": "black",
    "editor.formatOnSave": true,
    "editor.codeActionsOnSave": {
        "source.organizeImports": true,
        "source.fixAll": true
    },
    "python.testing.pytestEnabled": true,
    "python.testing.unittestEnabled": false,
    "python.testing.nosetestsEnabled": false,
    "python.testing.pytestArgs": [
        "tests"
    ]
}' > .vscode/settings.json
	@echo "$(GREEN)✅ VS Code налаштовано$(NC)"

# Діагностика проблем
diagnose:
	@echo "$(YELLOW)🔍 Діагностика проблем...$(NC)"
	@echo "$(PURPLE)1. Системна інформація:$(NC)"
	@echo "  📅 Дата: $(shell date)"
	@echo "  💻 ОС: $(shell uname -a)"
	@echo ""
	@echo "$(PURPLE)2. Перевірка Python:$(NC)"
	@$(PYTHON) --version || echo "❌ Python не знайдено"
	@echo "  🐍 Шлях до Python: $(shell which $(PYTHON))"
	@echo ""
	@echo "$(PURPLE)3. Перевірка залежностей:$(NC)"
	@$(PYTHON) -m pip list | grep -E "mcp|openai|azure|fastapi" || echo "❌ Основні залежності не знайдені"
	@echo ""
	@echo "$(PURPLE)4. Перевірка токену:$(NC)"
	@if [ -n "$$GITHUB_TOKEN" ]; then \
		echo "  ✅ GITHUB_TOKEN встановлено"; \
		TOKEN_LENGTH=$${#GITHUB_TOKEN}; \
		echo "  📏 Довжина токену: $$TOKEN_LENGTH символів"; \
		if [ $$TOKEN_LENGTH -lt 30 ]; then \
			echo "  ⚠️ Токен занадто короткий, можливо, неправильний"; \
		fi; \
	else \
		echo "  ❌ GITHUB_TOKEN не встановлено"; \
	fi
	@echo ""
	@echo "$(PURPLE)5. Перевірка доступу до сервера:$(NC)"
	@curl -s --connect-timeout 5 https://api.github.com > /dev/null && echo "  ✅ Доступ до GitHub API: OK" || echo "  ❌ Проблеми з доступом до GitHub API"

# Статус проекту
status:
	@echo "$(CYAN)📊 Статус проекту GitHub Models MCP Server$(NC)"
	@echo ""
	@echo "$(PURPLE)📁 Структура проекту:$(NC)"
	@echo "  Корінь: $(PROJECT_DIR)"
	@echo "  Venv: $(VENV_DIR)"
	@echo ""
	@echo "$(PURPLE)📦 Встановлені пакети:$(NC)"
	@$(PYTHON) -m pip list | grep -E "mcp|openai|azure|fastapi|flask"
	@echo ""
	@echo "$(PURPLE)🧰 Інструменти розробки:$(NC)"
	@$(PYTHON) -m pip list | grep -E "black|ruff|mypy|pytest"
	@echo ""
	@echo "$(PURPLE)🔧 Системна інформація:$(NC)"
	@echo "  Python: $(shell $(PYTHON) --version 2>&1)"
	@echo "  Pip: $(shell $(PYTHON) -m pip --version | cut -d ' ' -f 2)"
	@echo "  OS: $(shell uname -s) $(shell uname -r)"

# За замовчуванням показуємо довідку
.DEFAULT_GOAL := help
	@echo ""
	@echo "$(PURPLE)🔧 Середовище:$(NC)"
	@if [ -d "$(VENV_DIR)" ]; then echo "  ✅ Віртуальне середовище: створено"; else echo "  ❌ Віртуальне середовище: не створено"; fi
	@if [ -n "$$GITHUB_TOKEN" ]; then echo "  ✅ GITHUB_TOKEN: встановлено"; else echo "  ❌ GITHUB_TOKEN: не встановлено"; fi
	@echo ""
	@echo "$(PURPLE)📦 Файли:$(NC)"
	@if [ -f "$(SERVER_DIR)/requirements.txt" ]; then echo "  ✅ requirements.txt: існує"; fi
	@if [ -d "$(SERVER_DIR)/github_models_mcp" ]; then echo "  ✅ Основний пакет: існує"; fi

# Очищення кешу
clean:
	@echo "$(YELLOW)🧹 Очищення кешу...$(NC)"
	@find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	@find . -type f -name "*.pyc" -delete 2>/dev/null || true
	@echo "$(GREEN)✅ Кеш очищено$(NC)"

