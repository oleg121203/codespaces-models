# Makefile для GitHub Models MCP Server

.PHONY: help install install-dev test lint format clean build run demo

# Змінні
PYTHON := python3
PIP := pip3
PROJECT_NAME := github-models-mcp-server
PACKAGE_NAME := github_models_mcp

help: ## Показати цю довідку
	@echo "Доступні команди:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Встановити пакет
	$(PIP) install -e .

install-dev: ## Встановити пакет з dev залежностями
	$(PIP) install -e ".[dev,gui,notebook]"
	pre-commit install

test: ## Запустити тести
	pytest tests/ -v --cov=$(PACKAGE_NAME) --cov-report=html

test-integration: ## Запустити інтеграційні тести (потрібен GITHUB_TOKEN)
	pytest tests/ -v -m integration

lint: ## Перевірити код
	ruff check $(PACKAGE_NAME)/ tests/
	mypy $(PACKAGE_NAME)/

format: ## Форматувати код
	black $(PACKAGE_NAME)/ tests/ scripts/
	isort $(PACKAGE_NAME)/ tests/ scripts/
	ruff --fix $(PACKAGE_NAME)/ tests/

format-check: ## Перевірити форматування без змін
	black --check $(PACKAGE_NAME)/ tests/ scripts/
	isort --check-only $(PACKAGE_NAME)/ tests/ scripts/

clean: ## Очистити тимчасові файли
	find . -type f -name "*.pyc" -delete
	find . -type d -name "__pycache__" -delete
	find . -type d -name "*.egg-info" -exec rm -rf {} +
	rm -rf build/ dist/ .coverage htmlcov/ .pytest_cache/ .mypy_cache/

build: clean ## Зібрати пакет
	$(PYTHON) -m build

upload-test: build ## Завантажити на TestPyPI
	twine upload --repository testpypi dist/*

upload: build ## Завантажити на PyPI
	twine upload dist/*

run: ## Запустити MCP сервер
	$(PYTHON) -m $(PACKAGE_NAME).core.server

run-cli: ## Запустити CLI клієнт
	$(PYTHON) -m $(PACKAGE_NAME).cli.client

run-gui: ## Запустити GUI
	$(PYTHON) scripts/launch_gui.py

demo: ## Запустити демонстрацію
	$(PYTHON) demo_refactored.py

setup-env: ## Налаштувати середовище розробки
	@echo "Налаштування середовища розробки..."
	$(PYTHON) -m venv venv
	@echo "Активуйте віртуальне середовище: source venv/bin/activate"

check-env: ## Перевірити середовище
	@echo "Python version: $$($(PYTHON) --version)"
	@echo "Pip version: $$($(PIP) --version)"
	@echo "Virtual env: $${VIRTUAL_ENV:-'Not activated'}"
	@echo "GitHub token: $${GITHUB_TOKEN:+Set}"

pre-commit: ## Запустити pre-commit перевірки
	pre-commit run --all-files

security: ## Перевірка безпеки
	bandit -r $(PACKAGE_NAME)/
	safety check

docs: ## Генерувати документацію
	sphinx-build -b html docs/ docs/_build/

docs-serve: docs ## Запустити локальний сервер документації
	cd docs/_build && $(PYTHON) -m http.server 8080

profile: ## Профілювання продуктивності
	$(PYTHON) -m cProfile -o profile.stats demo_refactored.py
	$(PYTHON) -c "import pstats; pstats.Stats('profile.stats').sort_stats('cumulative').print_stats(20)"

benchmark: ## Бенчмарк API викликів
	$(PYTHON) scripts/benchmark.py

docker-build: ## Зібрати Docker образ
	docker build -t $(PROJECT_NAME) .

docker-run: ## Запустити в Docker
	docker run -e GITHUB_TOKEN=$(GITHUB_TOKEN) -p 8000:8000 $(PROJECT_NAME)

validate: format-check lint test ## Повна валідація коду

release: validate build ## Підготувати реліз
	@echo "Готово до релізу!"
	@echo "Версія: $$(grep version pyproject.toml | cut -d'"' -f2)"

status: ## Показати статус проекту
	@echo "=== Статус проекту ==="
	@echo "Гілка: $$(git branch --show-current 2>/dev/null || echo 'N/A')"
	@echo "Коміти: $$(git rev-list --count HEAD 2>/dev/null || echo 'N/A')"
	@echo "Незафіксовані зміни: $$(git diff --name-only 2>/dev/null | wc -l || echo 'N/A')"
	@echo "Python файлів: $$(find $(PACKAGE_NAME) -name '*.py' | wc -l)"
	@echo "Рядків коду: $$(find $(PACKAGE_NAME) -name '*.py' -exec wc -l {} + | tail -n1 | awk '{print $$1}')"
	@echo "Тести: $$(find tests -name 'test_*.py' | wc -l)"

# Швидкі команди
quick-test: ## Швидкі тести (без покриття)
	pytest tests/ -x --no-cov

quick-check: ## Швидка перевірка (lint + format check)
	ruff check $(PACKAGE_NAME)/
	black --check $(PACKAGE_NAME)/

# Команди для CI/CD
ci-install: ## Встановлення для CI
	$(PIP) install -e ".[dev]"

ci-test: ## Тести для CI
	pytest tests/ --cov=$(PACKAGE_NAME) --cov-report=xml --cov-report=term

ci-validate: ci-install format-check lint ci-test ## Повна валідація для CI

init: ## Ініціалізація нового проекту
	@echo "Ініціалізація проекту..."
	make install-dev
	make pre-commit
	@echo "Проект готовий до роботи!"
