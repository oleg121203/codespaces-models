# Migration Guide: GitHub Models MCP Server Refactoring

## 🎯 Мета рефакторингу

Цей рефакторинг створює чисту модульну архітектуру з правильною організацією файлів та розділенням обов'язків.

## 📋 Виконані зміни

### 1. Структура файлів

#### До рефакторингу:
```
github-models-mcp-server/
├── src/                    # Основні модулі
├── gui/                    # GUI файли
├── config/                 # Конфігурації
├── cli.py                  # CLI у корені
├── demo.py                 # Демо у корені
├── test_server.py          # Тести у корені
├── launch_gui.py           # Лаунчери у корені
└── багато інших файлів у корені
```

#### Після рефакторингу:
```
github-models-mcp-server/
├── github_models_mcp/      # Основний пакет
│   ├── core/              # Логіка сервера
│   ├── models/            # AI моделі
│   ├── agents/            # AI агенти
│   ├── cli/               # CLI
│   ├── gui/               # GUI
│   ├── config/            # Конфігурації
│   └── utils/             # Утиліти
├── tests/                 # Всі тести
├── examples/              # Всі приклади
├── scripts/               # Скрипти запуску
├── docs/                  # Документація
└── чистий корінь з конфігами
```

### 2. Переміщені файли

| Старе місце | Нове місце | Опис |
|-------------|------------|------|
| `src/server.py` | `github_models_mcp/core/server.py` | Основний сервер |
| `src/github_models.py` | `github_models_mcp/models/github_models.py` | GitHub Models клієнт |
| `src/reasoning_agent.py` | `github_models_mcp/agents/reasoning_agent.py` | Reasoning агент |
| `cli.py` | `github_models_mcp/cli/client.py` | CLI клієнт |
| `gui/*` | `github_models_mcp/gui/` | GUI компоненти |
| `config/*` | `github_models_mcp/config/` | Конфігурації |
| `*test*.py` | `tests/` | Тести |
| `*demo*.py` | `examples/` | Приклади |
| `*.sh` | `scripts/` | Shell скрипти |
| `launch_*.py` | `scripts/` | Лаунчери |
| `*.md` | `docs/` | Документація |

### 3. Нові модулі

| Модуль | Файл | Призначення |
|--------|------|-------------|
| Config | `github_models_mcp/config/settings.py` | Управління конфігурацією |
| Utils | `github_models_mcp/utils/helpers.py` | Допоміжні функції |
| Entry Points | `scripts/start_*.py` | Точки входу |

### 4. Оновлені імпорти

#### До:
```python
from github_models import GitHubModelsClient
from reasoning_agent import ReasoningAgent
from server import main
```

#### Після:
```python
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.agents.reasoning_agent import ReasoningAgent
from github_models_mcp.core.server import main
```

#### Або простіше:
```python
from github_models_mcp import GitHubModelsClient, ReasoningAgent, MCPServer
```

### 5. Оновлені точки входу

#### setup.py entry points:
```python
entry_points={
    "console_scripts": [
        "github-models-mcp-server=github_models_mcp.core.server:main",
        "github-models-cli=github_models_mcp.cli.client:main",
    ],
}
```

## 🚀 Як використовувати після рефакторингу

### 1. Запуск сервера
```bash
# Через скрипт
python scripts/start_server.py

# Через встановлений пакет
github-models-mcp-server

# Через модуль
python -m github_models_mcp.core.server
```

### 2. Запуск CLI
```bash
# Через скрипт
python scripts/start_cli.py

# Через встановлений пакет
github-models-cli

# Через модуль
python -m github_models_mcp.cli.client
```

### 3. Запуск GUI
```bash
python scripts/launch_gui.py
```

### 4. Використання як бібліотека
```python
from github_models_mcp import MCPServer, GitHubModelsClient, ReasoningAgent

# Створення клієнта
client = GitHubModelsClient(token)

# Створення агента
agent = ReasoningAgent(client)

# Запуск сервера
server = MCPServer()
await server.initialize(token)
```

## 🔧 Переваги нової структури

### 1. Модульність
- Кожен модуль має чітку відповідальність
- Легко додавати нові функції
- Краща тестованість

### 2. Організація
- Чистий корінь проекту
- Логічне групування файлів
- Зрозуміла структура

### 3. Розповсюдження
- Правильна структура Python пакету
- Entry points для консольних команд
- Можливість встановлення через pip

### 4. Розробка
- Чіткі імпорти
- Кращий IDE support
- Легша навігація

### 5. Підтримка
- Модульні тести
- Централізована конфігурація
- Відокремлена документація

## 📚 Наступні кроки

1. ✅ Створена нова модульна структура
2. ✅ Переміщені всі файли
3. ✅ Оновлені імпорти
4. ✅ Створені точки входу
5. ✅ Додана система конфігурації
6. ⏳ Тестування нової структури
7. ⏳ Оновлення CI/CD
8. ⏳ Фінальна валідація

## 🐛 Відомі проблеми

1. **Імпорти**: Деякі відносні імпорти можуть потребувати коригування
2. **Шляхи**: Абсолютні шляхи в конфігураціях можуть потребувати оновлення
3. **Залежності**: Перевірити всі залежності між модулями

## 🛠️ Як вирішити проблеми

### Проблеми з імпортами:
```bash
# Встановити пакет в режимі розробки
pip install -e .

# Або додати PYTHONPATH
export PYTHONPATH="${PYTHONPATH}:/workspaces/codespaces-models/github-models-mcp-server"
```

### Проблеми з конфігурацією:
```bash
# Перевірити GitHub токен
echo $GITHUB_TOKEN

# Перевірити конфігурацію
python -c "from github_models_mcp.config import config; print(config.github_token)"
```

---

**Результат**: Повністю рефакторений проект з чистою модульною архітектурою та правильною організацією файлів.
