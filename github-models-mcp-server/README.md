# GitHub Models MCP Server

Модульний сервер Model Context Protocol для інтеграції GitHub Models з VS Code та іншими MCP клієнтами.

## 🎯 Особливості

- 🧠 **Reasoning AI**: Інтелектуальний агент з багатоетапним мисленням
- 🔧 **MCP Protocol**: Повна підтримка Model Context Protocol
- 💻 **CLI Interface**: Інтерактивний командний рядок
- 🎨 **GUI Interface**: Сучасний графічний інтерфейс
- ⚙️ **Конфігурація**: Централізована система налаштувань
- 🧪 **Тестування**: Повне покриття тестами

## 📁 Структура проекту

```
github-models-mcp-server/
├── github_models_mcp/          # Основний Python пакет
│   ├── core/                  # MCP сервер
│   ├── models/                # AI моделі та клієнти
│   ├── agents/                # Reasoning агенти
│   ├── cli/                   # CLI інтерфейс
│   ├── gui/                   # Графічний інтерфейс
│   ├── config/                # Система конфігурації
│   └── utils/                 # Утиліти
├── scripts/                   # Скрипти запуску
├── tests/                     # Тести
├── examples/                  # Приклади використання
├── docs/                      # Документація
├── setup.py                   # Встановлення пакету
└── requirements.txt           # Залежності
```

## 🚀 Швидкий старт

### 1. Встановлення

```bash
# Клонування
git clone <repository-url>
cd github-models-mcp-server

# Встановлення залежностей
pip install -r requirements.txt

# Встановлення пакету
pip install -e .
```

### 2. Налаштування

```bash
# Встановіть GitHub токен
export GITHUB_TOKEN=your_github_token
```

### 3. Запуск

#### MCP Сервер
```bash
github-models-mcp-server
# або
python scripts/start_server.py
```

#### CLI Клієнт
```bash
github-models-cli
# або  
python scripts/start_cli.py
```

#### GUI
```bash
python scripts/launch_gui.py
```

## 💻 Використання

### Як бібліотека
```python
from github_models_mcp import MCPServer, GitHubModelsClient, ReasoningAgent

# Створення клієнта
client = GitHubModelsClient(token)

# Створення reasoning агента
agent = ReasoningAgent(client)

# Аналіз коду
result = await agent.analyze_code(code, "python", "all")
```

### CLI команди
```bash
# Аналіз коду
> analyze python

# Reasoning діалог  
> reasoning Як покращити цей алгоритм?

# Моделювання поведінки
> behavior-model analyze path/to/model.json
```

### 🧪 Використання моделювання поведінки

```bash
# Створення моделі поведінки на основі аналізу проекту
python examples/behavior_model_example.py

# Аналіз моделі поведінки
python scripts/behavior_model_cli.py analyze ultra_deep_storage/behavior_model_*.json

# Застосування моделі до файлу
python scripts/behavior_model_cli.py apply ultra_deep_storage/behavior_model_*.json path/to/file.py -t refactoring
```

Детальніше про [моделювання поведінки](docs/BEHAVIOR_MODELING.md)

# Генерація коду
> generate REST API для користувачів

# Аналіз проекту
> project /path/to/project
```

## 🧪 Тестування

```bash
# Валідація структури
python tests/test_refactoring.py

# Інші тести
python tests/simple_test.py
python tests/test_server.py
```

## 📚 Документація

- [Керівництво по встановленню](docs/INSTALL.md)
- [Швидкий старт](docs/QUICKSTART.md)
- [Посібник користувача](docs/USER_GUIDE.md)
- [FAQ](docs/FAQ.md)
- [Міграційний гід](MIGRATION_GUIDE.md)

## 🛠️ Розробка

### Додання нових модулів
1. Створіть новий модуль у відповідній папці
2. Оновіть `__init__.py` для експорту
3. Додайте тести
4. Оновіть документацію

### Архітектура
- **Core**: MCP протокол та сервер
- **Models**: Інтеграція з AI моделями
- **Agents**: Логіка AI агентів
- **CLI/GUI**: Користувацькі інтерфейси
- **Config**: Централізована конфігурація
- **Utils**: Загальні утиліти

## 📄 Ліцензія

MIT License

## 🤝 Внесок

1. Fork проекту
2. Створіть feature branch
3. Зробіть зміни
4. Додайте тести
5. Створіть Pull Request

---

**Проект має чисту модульну архітектуру з правильним розділенням обов'язків та організацією файлів.**
