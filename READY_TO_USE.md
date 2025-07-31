# 🎨 Canvas MCP - Готово до використання!

## ✅ Створені інструменти запуску

Створено **3 способи** запуску Canvas MCP одною командою:

### 1. 🔧 Makefile (Рекомендується)
```bash
# Показати всі команди
make help

# Швидкий старт (встановлення + запуск)
make quick-start

# Або покроково:
make install  # Встановити залежності
make dev      # Запустити Canvas API + Frontend

# Інші корисні команди:
make status   # Перевірити статус
make stop     # Зупинити сервіси
make logs     # Показати логи
make restart  # Перезапустити
```

### 2. 🚀 dev.sh Скрипт
```bash
# Запустити Canvas MCP
./dev.sh

# Або з параметрами:
./dev.sh install  # Встановити залежності
./dev.sh dev      # Запустити сервіси
./dev.sh status   # Перевірити статус
./dev.sh stop     # Зупинити
./dev.sh help     # Довідка
```

### 3. 📋 Ручний запуск
```bash
# У двох окремих терміналах:

# Термінал 1 - Canvas API
cd models-mcp-server/canvas-api && npm start

# Термінал 2 - Frontend  
cd canvas-frontend && npm run dev
```

## 🌐 Адреси сервісів

- **Canvas API**: http://localhost:3000
- **React Frontend**: http://localhost:5173 (або 5174)

## 🎯 Що було створено

### Backend (Canvas API)
- ✅ Express.js сервер на порті 3000
- ✅ REST API для Canvas операцій
- ✅ Управління проектами
- ✅ Шаблони Canvas
- ✅ Генерація коду з Canvas

### Frontend (React + Vite)
- ✅ React 18 додаток
- ✅ Vizual Canvas Editor з drag & drop
- ✅ Управління проектами 
- ✅ Галерея шаблонів
- ✅ TailwindCSS стилізація
- ✅ Адаптивний дизайн

### Інструменти розробки
- ✅ **Makefile** з усіма командами
- ✅ **dev.sh** скрипт для автоматизації
- ✅ **CANVAS_QUICK_START.md** з документацією

## ⚡ Швидкий старт ЗАРАЗ

```bash
# Просто виконайте одну з цих команд:
make dev
# АБО
./dev.sh
```

## 🛠 Основні команди Makefile

| Команда | Що робить |
|---------|-----------|
| `make dev` | 🚀 Запустити Canvas API + Frontend |
| `make install` | 📦 Встановити всі залежності |
| `make status` | 📊 Перевірити статус сервісів |
| `make stop` | 🛑 Зупинити всі сервіси |
| `make logs` | 📋 Показати логи |
| `make test-api` | 🧪 Протестувати Canvas API |
| `make restart` | 🔄 Перезапустити сервіси |
| `make clean` | 🧹 Очистити тимчасові файли |
| `make help` | ❓ Показати всі команди |

## 🎨 Функції Canvas Editor

- **Візуальний редактор** з drag & drop
- **Інструменти**: Вибір, Прямокутник, Круг, Текст, Зображення
- **Зумування**: 25% - 400%
- **Панель шарів** для управління елементами
- **Збереження/завантаження** Canvas проектів
- **Генерація коду** з Canvas дизайнів

## 🔧 API Endpoints

- `GET /health` - Здоров'я сервера
- `GET /api/v1/canvas/templates` - Шаблони
- `GET /api/v1/canvas/:id/state` - Стан Canvas
- `PUT /api/v1/canvas/:id/state` - Оновити Canvas
- `POST /api/v1/canvas/:id/generate` - Генерувати код
- `GET /api/v1/projects` - Проекти
- `POST /api/v1/projects` - Створити проект

## 🚨 Усунення неполадок

### Порт зайнятий
```bash
make stop  # Зупинити все
```

### Сервіс не запускається
```bash
make status  # Перевірити статус
make logs    # Переглянути логи
make restart # Перезапустити
```

### Залежності відсутні
```bash
make install  # Встановити залежності
```

---

**Canvas MCP готовий до використання! 🎉**

Просто виконайте `make dev` або `./dev.sh` та відкрийте http://localhost:5173
