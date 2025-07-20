# Модульний веб-інтерфейс GitHub Models MCP Server

Ця модульна структура веб-інтерфейсу забезпечує кращу організацію коду, простіше розуміння і легше розширення функціональності.

## Структура модулів

```
github_models_mcp/gui/
├── core/                    # Основні модулі
│   ├── __init__.py         # Експорти модуля
│   ├── app.py             # Фабрика Flask застосунку
│   ├── config.py          # Конфігурація
│   └── logger.py          # Система логування
├── routes/                 # Маршрути (endpoints)
│   ├── __init__.py        # Експорти маршрутів
│   ├── agents.py          # Маршрути для агентів
│   └── api.py             # API маршрути
├── agents/                 # Управління агентами
│   ├── __init__.py        # Експорти агентів
│   ├── manager.py         # Менеджер агентів
│   ├── executor.py        # Виконання агентів
│   └── status.py          # Статуси агентів
├── websockets/            # WebSocket обробники
│   ├── __init__.py        # Експорти WebSocket
│   └── handlers.py        # Обробники подій
├── templates/             # HTML шаблони
│   ├── errors/           # Сторінки помилок
│   │   ├── 404.html      # Сторінка не знайдена
│   │   └── 500.html      # Внутрішня помилка
│   ├── index.html        # Головна сторінка
│   └── agents.html       # Сторінка агентів
├── static/               # Статичні файли
│   ├── css/              # CSS стилі
│   └── js/               # JavaScript файли
├── main.py               # Оригінальний монолітний лаунчер
└── modular_main.py       # Модульний лаунчер
```

## Основні компоненти

### Core (Основа)

- **app.py**: Фабрика для створення Flask застосунку з усіма необхідними налаштуваннями
- **config.py**: Централізована конфігурація з підтримкою різних середовищ
- **logger.py**: Система логування з підтримкою файлів і консолі

### Routes (Маршрути)

- **agents.py**: Маршрути для управління агентами (список, статус, можливості)
- **api.py**: RESTful API для взаємодії з агентами

### Agents (Агенти)

- **manager.py**: Центральний менеджер для координації всіх агентів
- **executor.py**: Виконання агентів у фонових потоках
- **status.py**: Відстеження статусів виконання агентів

### WebSockets

- **handlers.py**: Обробники WebSocket подій для взаємодії в реальному часі

## Запуск

### Модульний веб-інтерфейс (рекомендовано)
```bash
cd /workspaces/codespaces-models/github-models-mcp-server
python -m github_models_mcp.gui.modular_main
```

### Оригінальний веб-інтерфейс
```bash
cd /workspaces/codespaces-models/github-models-mcp-server
python -m github_models_mcp.gui.main
```

## Переваги модульної структури

1. **Розділення відповідальності**: Кожен модуль має свою чітко визначену роль
2. **Легкість розширення**: Нові функції можна додавати без порушення існуючого коду
3. **Краще тестування**: Модулі можна тестувати незалежно один від одного
4. **Простіше розуміння**: Код організовано логічно і легко орієнтуватися
5. **Повторне використання**: Модулі можна використовувати в інших проектах

## API Endpoints

### Агенти
- `GET /agents/` - Головна сторінка агентів
- `GET /agents/list` - Список доступних агентів
- `GET /agents/status/<agent_name>` - Статус конкретного агента
- `GET /agents/capabilities/<agent_name>` - Можливості агента
- `GET /agents/models` - Доступні моделі

### API
- `POST /api/reasoning/analyze` - Reasoning аналіз
- `POST /api/ultra-deep/analyze` - Ultra Deep аналіз
- `POST /api/behavior/model` - Behavior Modeling
- `POST /api/code/generate` - Генерація коду
- `POST /api/integrated/analyze` - Інтегрований аналіз
- `POST /api/multimodal/analyze` - Мультимодальний аналіз
- `GET /api/system/health` - Здоров'я системи

### WebSocket Events
- `start_reasoning_agent` - Запуск reasoning агента
- `start_ultra_deep_analysis` - Запуск ultra deep аналізу
- `start_behavior_modeling` - Запуск behavior modeling
- `start_code_generation` - Запуск генерації коду
- `start_integrated_analysis` - Запуск інтегрованого аналізу
- `start_multimodal_analysis` - Запуск мультимодального аналізу
- `get_agent_status` - Отримання статусу агента
- `stop_agent` - Зупинка агента

## Конфігурація

Модульна система підтримує конфігурацію через змінні середовища:

- `GITHUB_TOKEN` - Токен для GitHub Models API
- `FLASK_ENV` - Середовище (development/production)
- `DEBUG` - Режим відладки
- `LOG_LEVEL` - Рівень логування

## Логування

Система логування записує логи у папку `logs/`:
- `gui_YYYYMMDD.log` - Основні логи веб-інтерфейсу
- `websocket_YYYYMMDD.log` - Логи WebSocket з'єднань
- `agents/AGENT_NAME_YYYYMMDD.log` - Логи конкретних агентів

## Розширення

Щоб додати новий агент:

1. Створіть агент у папці `github_models_mcp/agents/`
2. Додайте конфігурацію в `core/config.py`
3. Оновіть `agents/manager.py` для підтримки нового агента
4. Додайте API маршрути в `routes/api.py`
5. Додайте WebSocket обробники в `websockets/handlers.py`

## Статус

✅ **Модульна структура створена та працює**
✅ **Всі агенти підключені та функціонують**
✅ **WebSocket комунікація налаштована**
✅ **Система логування активна**
✅ **API endpoints доступні**

Веб-інтерфейс доступний за адресою: http://localhost:8080
