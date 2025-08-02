# Canvas MCP Makefile
# Запуск повного Canvas MCP стеку

.PHONY: help install dev dev-api dev-frontend dev-mcp dev-bg stop clean status logs kill-ports check-ports restart force-restart

# Кольори для виводу
GREEN := \033[0;32m
YELLOW := \033[0;33m
RED := \033[0;31m
NC := \033[0m # No Color

# Порти
API_PORT := 3000
FRONTEND_PORT := 5173

# Директорії
API_DIR := models-mcp-server/canvas-api
FRONTEND_DIR := canvas-frontend
MCP_DIR := models-mcp-server
MCP_BINARY := $(MCP_DIR)/models-mcp-server

help: ## Показати цю довідку
	@echo "$(GREEN)Canvas MCP - Команди для розробки$(NC)"
	@echo ""
	@echo "$(YELLOW)Основні команди:$(NC)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Порти:$(NC)"
	@echo "  Canvas API: http://localhost:$(API_PORT)"
	@echo "  Frontend:   http://localhost:$(FRONTEND_PORT)"
	@echo "  MCP Server: stdio protocol (інтегровано в API)"

install: ## Встановити всі залежності
	@echo "$(GREEN)Встановлення залежностей Canvas API...$(NC)"
	cd $(API_DIR) && npm install
	@echo "$(GREEN)Встановлення залежностей Frontend...$(NC)"
	cd $(FRONTEND_DIR) && npm install
	@echo "$(GREEN)✅ Всі залежності встановлено!$(NC)"

kill-ports: ## Вбити всі процеси на Canvas портах
	@echo "$(YELLOW)🔪 Вбивання процесів на портах $(API_PORT) та $(FRONTEND_PORT)...$(NC)"
	@# Знаходимо та вбиваємо процеси на API порту
	@-lsof -ti:$(API_PORT) 2>/dev/null | xargs -r kill -9 2>/dev/null || true
	@# Знаходимо та вбиваємо процеси на Frontend порту
	@-lsof -ti:$(FRONTEND_PORT) 2>/dev/null | xargs -r kill -9 2>/dev/null || true
	@# Додатково вбиваємо по імені процесу
	@-pkill -f "node.*server.js" 2>/dev/null || true
	@-pkill -f "vite" 2>/dev/null || true
	@-pkill -f "canvas-api" 2>/dev/null || true
	@sleep 1
	@echo "$(GREEN)✅ Порти очищено$(NC)"

dev: kill-ports ## Запустити Canvas API + Frontend одночасно (з очищенням портів)
	@echo "$(GREEN)🚀 Запуск Canvas MCP стеку...$(NC)"
	@echo "$(YELLOW)Canvas API буде доступний на: http://localhost:$(API_PORT)$(NC)"
	@echo "$(YELLOW)Frontend буде доступний на: http://localhost:$(FRONTEND_PORT)$(NC)"
	@echo ""
	@$(MAKE) --no-print-directory -j2 dev-api dev-frontend

dev-api: ## Запустити тільки Canvas API сервер (з MCP інтеграцією)
	@echo "$(GREEN)🎨 Запуск Canvas API сервера з MCP інтеграцією...$(NC)"
	@# Перевіряємо наявність MCP бінарного файлу
	@if [ ! -f "$(MCP_BINARY)" ]; then \
		echo "$(RED)❌ MCP бінарний файл не знайдено: $(MCP_BINARY)$(NC)"; \
		echo "$(YELLOW)💡 Спробуйте збудувати його: cd $(MCP_DIR) && go build -o models-mcp-server$(NC)"; \
		exit 1; \
	fi
	@# Перевіряємо наявність GITHUB_TOKEN
	@if [ -z "$$GITHUB_TOKEN" ]; then \
		echo "$(YELLOW)⚠️  GITHUB_TOKEN не встановлено. Деякі моделі можуть бути недоступні.$(NC)"; \
	fi
	cd $(API_DIR) && npm start || node server.cjs

dev-frontend: ## Запустити тільки React фронтенд
	@echo "$(GREEN)⚡ Запуск React фронтенду...$(NC)"
	cd $(FRONTEND_DIR) && npm run dev

dev-mcp: ## Тестувати MCP сервер безпосередньо
	@echo "$(GREEN)🤖 Тестування MCP сервера...$(NC)"
	@if [ ! -f "$(MCP_BINARY)" ]; then \
		echo "$(RED)❌ MCP бінарний файл не знайдено: $(MCP_BINARY)$(NC)"; \
		exit 1; \
	fi
	@echo "$(YELLOW)Запуск MCP сервера в тестовому режимі...$(NC)"
	cd $(MCP_DIR) && echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | ./models-mcp-server

dev-bg: ## Запустити обидва сервери у фоновому режимі
	@echo "$(GREEN)🚀 Запуск Canvas MCP у фоновому режимі...$(NC)"
	@nohup $(MAKE) dev-api > /tmp/canvas-api.log 2>&1 & echo $$! > /tmp/canvas-api.pid
	@nohup $(MAKE) dev-frontend > /tmp/canvas-frontend.log 2>&1 & echo $$! > /tmp/canvas-frontend.pid
	@sleep 3
	@echo "$(GREEN)✅ Сервери запущено у фоновому режимі$(NC)"
	@$(MAKE) status

stop: ## Зупинити всі фонові процеси та очистити порти
	@echo "$(YELLOW)🛑 Зупинка сервісів...$(NC)"
	@if [ -f /tmp/canvas-api.pid ]; then \
		kill `cat /tmp/canvas-api.pid` 2>/dev/null || true; \
		rm -f /tmp/canvas-api.pid; \
		echo "  Canvas API зупинено"; \
	fi
	@if [ -f /tmp/canvas-frontend.pid ]; then \
		kill `cat /tmp/canvas-frontend.pid` 2>/dev/null || true; \
		rm -f /tmp/canvas-frontend.pid; \
		echo "  Frontend зупинено"; \
	fi
	@# Вбиваємо процеси на портах
	@-lsof -ti:$(API_PORT) 2>/dev/null | xargs -r kill -9 2>/dev/null || true
	@-lsof -ti:$(FRONTEND_PORT) 2>/dev/null | xargs -r kill -9 2>/dev/null || true
	@# Вбиваємо по імені процесу
	@-pkill -f "node.*server.js" 2>/dev/null || true
	@-pkill -f "vite" 2>/dev/null || true
	@-pkill -f "canvas-api" 2>/dev/null || true
	@echo "$(GREEN)✅ Всі сервіси зупинено та порти очищено$(NC)"

check-ports: ## Перевірити, які процеси використовують Canvas порти
	@echo "$(GREEN)🔍 Перевірка портів Canvas MCP:$(NC)"
	@echo ""
	@echo "$(YELLOW)Порт $(API_PORT) (Canvas API):$(NC)"
	@lsof -i:$(API_PORT) || echo "  Вільний"
	@echo ""
	@echo "$(YELLOW)Порт $(FRONTEND_PORT) (Frontend):$(NC)"
	@lsof -i:$(FRONTEND_PORT) || echo "  Вільний"

status: ## Перевірити статус сервісів
	@echo "$(GREEN)📊 Статус Canvas MCP сервісів:$(NC)"
	@echo ""
	@echo -n "Canvas API ($(API_PORT)): "
	@if curl -s http://localhost:$(API_PORT)/health > /dev/null 2>&1; then \
		echo "$(GREEN)✅ Працює$(NC)"; \
	else \
		echo "$(RED)❌ Недоступний$(NC)"; \
	fi
	@echo -n "Frontend ($(FRONTEND_PORT)): "
	@if curl -s http://localhost:$(FRONTEND_PORT) > /dev/null 2>&1; then \
		echo "$(GREEN)✅ Працює$(NC)"; \
	else \
		echo "$(RED)❌ Недоступний$(NC)"; \
	fi

logs: ## Показати логи фонових процесів
	@echo "$(GREEN)📋 Логи Canvas MCP:$(NC)"
	@echo ""
	@echo "$(YELLOW)=== Canvas API ====$(NC)"
	@if [ -f /tmp/canvas-api.log ]; then tail -20 /tmp/canvas-api.log; else echo "Логи недоступні"; fi
	@echo ""
	@echo "$(YELLOW)=== Frontend ====$(NC)"
	@if [ -f /tmp/canvas-frontend.log ]; then tail -20 /tmp/canvas-frontend.log; else echo "Логи недоступні"; fi

test-api: ## Протестувати Canvas API
	@echo "$(GREEN)🧪 Тестування Canvas API...$(NC)"
	@echo "Health check:"
	@curl -s http://localhost:$(API_PORT)/health | jq . || curl -s http://localhost:$(API_PORT)/health
	@echo ""
	@echo "Templates:"
	@curl -s http://localhost:$(API_PORT)/api/v1/canvas/templates | jq '.data | length' || echo "API недоступний"

test-mcp: ## Протестувати MCP інтеграцію через API
	@echo "$(GREEN)🤖 Тестування MCP інтеграції...$(NC)"
	@echo "MCP статус:"
	@curl -s http://localhost:$(API_PORT)/api/v1/mcp/status | jq . || curl -s http://localhost:$(API_PORT)/api/v1/mcp/status
	@echo ""
	@echo "Доступні моделі:"
	@curl -s http://localhost:$(API_PORT)/api/v1/models | jq '.data | length' || echo "MCP недоступний"

test-models: ## Протестувати доступність всіх моделей
	@echo "$(GREEN)🔍 Тестування всіх доступних моделей...$(NC)"
	@curl -s http://localhost:$(API_PORT)/api/v1/models | jq '.data[] | .name' || echo "Помилка отримання моделей"

open: ## Відкрити Canvas MCP у браузері
	@echo "$(GREEN)🌐 Відкриття Canvas MCP у браузері...$(NC)"
	@if command -v xdg-open > /dev/null; then \
		xdg-open http://localhost:$(FRONTEND_PORT); \
	elif command -v open > /dev/null; then \
		open http://localhost:$(FRONTEND_PORT); \
	else \
		echo "Відкрийте http://localhost:$(FRONTEND_PORT) у вашому браузері"; \
	fi

clean: ## Очистити логи та тимчасові файли
	@echo "$(YELLOW)🧹 Очищення тимчасових файлів...$(NC)"
	@rm -f /tmp/canvas-*.log /tmp/canvas-*.pid
	@echo "$(GREEN)✅ Очищено$(NC)"

restart: stop dev ## Перезапустити всі сервіси з очищенням портів

force-restart: kill-ports dev ## Примусовий перезапуск з вбиванням всіх процесів на портах

# Docker команди (опціонально)
docker-build: ## Збудувати Docker образи
	@echo "$(GREEN)🐳 Збірка Docker образів...$(NC)"
	cd $(API_DIR) && docker build -t canvas-api .
	cd $(FRONTEND_DIR) && docker build -t canvas-frontend .

docker-dev: ## Запустити через Docker Compose
	@echo "$(GREEN)🐳 Запуск через Docker Compose...$(NC)"
	docker-compose up --build

# Налаштування розробки
setup: install ## Повне налаштування для розробки
	@echo "$(GREEN)🔧 Налаштування Canvas MCP для розробки...$(NC)"
	@echo "$(YELLOW)Перевірка Node.js...$(NC)"
	@node --version || (echo "$(RED)❌ Node.js не встановлено$(NC)" && exit 1)
	@echo "$(YELLOW)Перевірка npm...$(NC)"
	@npm --version || (echo "$(RED)❌ npm не встановлено$(NC)" && exit 1)
	@echo "$(GREEN)✅ Середовище готове для розробки$(NC)"
	@echo ""
	@echo "$(YELLOW)Для запуску використовуйте:$(NC) make dev"

# Швидкий старт
quick-start: setup dev ## Швидкий старт (встановлення + запуск)

# Інформація про проект
info: ## Показати інформацію про проект
	@echo "$(GREEN)Canvas MCP - Visual Development Platform$(NC)"
	@echo ""
	@echo "$(YELLOW)Структура проекту:$(NC)"
	@echo "  📁 $(API_DIR)/ - Canvas API Server (Node.js + Express)"
	@echo "  📁 $(FRONTEND_DIR)/ - React Frontend (Vite + TailwindCSS)"
	@echo "  🤖 $(MCP_DIR)/ - MCP Server (Go) + API Integration"
	@echo ""
	@echo "$(YELLOW)Основні можливості:$(NC)"
	@echo "  🎨 Візуальний редактор Canvas"
	@echo "  📋 Управління проектами"
	@echo "  🎯 Шаблони для швидкого старту"
	@echo "  🔗 REST API для Canvas операцій"
	@echo "  💾 Генерація коду з Canvas дизайнів"
	@echo "  🤖 22 AI моделі через GitHub Models API"
	@echo "  🔌 MCP (Model Context Protocol) інтеграція"
