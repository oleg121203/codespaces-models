# Canvas MCP - Quick Start Guide

## 🚀 Швидкий запуск

### Варіант 1: Використання Makefile (рекомендується)
```bash
# Встановити залежності та запустити
make quick-start

# Або окремими командами:
make install  # Встановити залежності
make dev      # Запустити Canvas API + Frontend
```

### Варіант 2: Використання dev.sh скрипта
```bash
# Запустити Canvas MCP
./dev.sh

# Або з додатковими командами:
./dev.sh install  # Встановити залежності
./dev.sh dev      # Запустити сервіси
./dev.sh status   # Перевірити статус
./dev.sh stop     # Зупинити сервіси
```

### Варіант 3: Ручний запуск
```bash
# Встановити залежності
cd models-mcp-server/canvas-api && npm install
cd ../../canvas-frontend && npm install

# Запустити API сервер (термінал 1)
cd models-mcp-server/canvas-api && npm start

# Запустити Frontend (термінал 2)
cd canvas-frontend && npm run dev
```

## 📍 Адреси сервісів

- **Canvas API**: http://localhost:3000
- **React Frontend**: http://localhost:5174

## 🛠 Команди Makefile

| Команда | Опис |
|---------|------|
| `make help` | Показати всі доступні команди |
| `make install` | Встановити всі залежності |
| `make dev` | Запустити API + Frontend одночасно |
| `make dev-api` | Запустити тільки Canvas API |
| `make dev-frontend` | Запустити тільки Frontend |
| `make dev-bg` | Запустити у фоновому режимі |
| `make stop` | Зупинити всі сервіси |
| `make status` | Перевірити статус сервісів |
| `make logs` | Показати логи |
| `make test-api` | Протестувати Canvas API |
| `make open` | Відкрити у браузері |
| `make clean` | Очистити тимчасові файли |
| `make restart` | Перезапустити всі сервіси |

## 🔧 Налаштування

### Порти
- Canvas API: `3000` (змінити в `Makefile` та `dev.sh`)
- Frontend: `5174` (автоматично обирається Vite)

### Директорії
- Canvas API: `models-mcp-server/canvas-api/`
- Frontend: `canvas-frontend/`

## 📚 API Endpoints

- `GET /health` - Перевірка здоров'я
- `GET /api/v1/canvas/templates` - Шаблони Canvas
- `GET /api/v1/canvas/:id/state` - Стан Canvas
- `PUT /api/v1/canvas/:id/state` - Оновити стан Canvas
- `POST /api/v1/canvas/:id/operations` - Операції Canvas
- `POST /api/v1/canvas/:id/generate` - Генерація коду
- `GET /api/v1/projects` - Проекти
- `POST /api/v1/projects` - Створити проект

## 🎯 Функціональність

### Canvas Editor
- Візуальний редактор з drag & drop
- Інструменти: Вибір, Прямокутник, Круг, Текст, Зображення
- Зумування 25% - 400%
- Панель шарів
- Збереження/завантаження

### Управління проектами
- Створення та управління проектами
- Шаблони для швидкого старту
- Інтеграція з Canvas редактором

## 🚨 Усунення неполадок

### Порт зайнятий
```bash
# Зупинити всі процеси
make stop

# Або вручну
pkill -f "node.*server.js"
pkill -f "vite"
```

### Залежності не встановлено
```bash
make install
# або
./dev.sh install
```

### Сервіс не запускається
```bash
# Перевірити статус
make status

# Переглянути логи
make logs

# Перезапустити
make restart
```
