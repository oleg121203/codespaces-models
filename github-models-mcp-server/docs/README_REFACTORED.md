# GitHub Models MCP Server - Refactored

## 🎯 Огляд

Це повністю рефакторений GitHub Models MCP Server з чистою модульною архітектурою та правильною організацією файлів.

## 📁 Структура проекту

```
github-models-mcp-server/
├── github_models_mcp/           # Основний пакет
│   ├── __init__.py             # Експорт основних компонентів
│   ├── core/                   # Основна логіка сервера
│   │   ├── __init__.py
│   │   └── server.py           # MCP сервер
│   ├── models/                 # Моделі та клієнти
│   │   ├── __init__.py
│   │   └── github_models.py    # GitHub Models клієнт
│   ├── agents/                 # AI агенти
│   │   ├── __init__.py
│   │   └── reasoning_agent.py  # Reasoning агент
│   ├── cli/                    # Командний рядок
│   │   ├── __init__.py
│   │   └── client.py           # CLI клієнт
│   ├── gui/                    # Графічний інтерфейс
│   │   ├── __init__.py
│   │   ├── main.py            # Основний GUI
│   │   ├── components/        # GUI компоненти
│   │   └── static/           # Статичні файли
│   ├── config/                # Конфігурації
│   │   ├── __init__.py
│   │   ├── settings.py        # Налаштування
│   │   └── mcp_config.json    # JSON конфіг
│   └── utils/                 # Утиліти
│       ├── __init__.py
│       └── helpers.py         # Допоміжні функції
├── tests/                     # Тести
│   ├── simple_test.py
│   └── test_server.py
├── examples/                  # Приклади використання
│   ├── demo.py
│   ├── models_demo.py
│   └── run_models_demo.py
├── scripts/                   # Скрипти запуску
│   ├── start_server.py        # Запуск сервера
│   ├── start_cli.py          # Запуск CLI
│   ├── launch_gui.py         # Запуск GUI
│   └── *.sh                  # Shell скрипти
├── docs/                     # Документація
│   ├── INSTALL.md
│   ├── QUICKSTART.md
│   ├── USER_GUIDE.md
│   └── FAQ.md
├── setup.py                  # Інсталяція пакету
├── requirements.txt          # Залежності
├── pyproject.toml           # Конфігурація проекту
└── README.md                # Цей файл
```

## 🚀 Швидкий старт

### 1. Встановлення

```bash
# Клонування репозиторію
git clone <repository_url>
cd github-models-mcp-server

# Встановлення залежностей
pip install -r requirements.txt

# Встановлення пакету
pip install -e .
```

### 2. Налаштування

```bash
# Встановлення GitHub токену
export GITHUB_TOKEN=your_github_token
```

### 3. Запуск

#### MCP Сервер
```bash
# Через скрипт
python scripts/start_server.py

# Або через встановлений пакет
github-models-mcp-server
```

#### CLI Клієнт
```bash
# Через скрипт
python scripts/start_cli.py

# Або через встановлений пакет
github-models-cli
```

#### GUI
```bash
python scripts/launch_gui.py
```

## 📦 Модулі

### Core (`github_models_mcp.core`)
- **server.py**: Основний MCP сервер з обробниками інструментів

### Models (`github_models_mcp.models`)
- **github_models.py**: Клієнт для GitHub Models API

### Agents (`github_models_mcp.agents`)
- **reasoning_agent.py**: AI агент з reasoning capabilities

### CLI (`github_models_mcp.cli`)
- **client.py**: Інтерактивний CLI клієнт

### GUI (`github_models_mcp.gui`)
- **main.py**: Графічний інтерфейс
- **components/**: Модульні GUI компоненти

### Config (`github_models_mcp.config`)
- **settings.py**: Система конфігурації
- **mcp_config.json**: JSON файл налаштувань

### Utils (`github_models_mcp.utils`)
- **helpers.py**: Допоміжні функції та утиліти

## 🔧 Використання як бібліотека

```python
from github_models_mcp import MCPServer, GitHubModelsClient, ReasoningAgent, config

# Використання клієнта
client = GitHubModelsClient(config.github_token)

# Створення reasoning агента
agent = ReasoningAgent(client)

# Запуск сервера
server = MCPServer()
await server.initialize(config.github_token)
await server.run()
```

## 🧪 Тестування

```bash
# Запуск тестів
python -m pytest tests/

# Або окремі тести
python tests/simple_test.py
python tests/test_server.py
```

## 📚 Приклади

Дивіться папку `examples/` для прикладів використання:

- `demo.py` - Базовий приклад
- `models_demo.py` - Робота з моделями
- `run_models_demo.py` - Повний демо-запуск

## 🛠️ Розробка

### Структура модулів
Кожен модуль має чітку відповідальність:

- **Core**: MCP протокол та основна логіка
- **Models**: Інтеграція з AI моделями
- **Agents**: Логіка AI агентів
- **CLI**: Користувацький інтерфейс командного рядка
- **GUI**: Графічний користувацький інтерфейс
- **Config**: Управління конфігурацією
- **Utils**: Загальні утиліти

### Додання нових функцій

1. Визначте відповідний модуль
2. Створіть новий файл або розширте існуючий
3. Оновіть `__init__.py` для експорту
4. Додайте тести в `tests/`
5. Оновіть документацію

## 📄 Ліцензія

MIT License

## 🤝 Сприяння

1. Fork проекту
2. Створіть feature branch
3. Зробіть зміни
4. Додайте тести
5. Створіть Pull Request

---

**Примітка**: Ця версія має чисту модульну архітектуру з правильним розділенням обов'язків та організацією файлів.
