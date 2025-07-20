# 🧠 GitHub Models MCP Server

**Інтелектуальний reasoning agent для VS Code з інтеграцією GitHub Models через Model Context Protocol**

[![Python](https://img.shields.io/badge/Python-3.8%2B-blue)](https://www.python.org/)
[![MCP](https://img.shields.io/badge/MCP-Protocol-green)](https://modelcontextprotocol.io/)
[![GitHub Models](https://img.shields.io/badge/GitHub-Models-black)](https://github.com/marketplace/models)
[![VS Code](https://img.shields.io/badge/VS%20Code-Extension-blue)](https://code.visualstudio.com/)

## 🚀 Швидкий старт

### 1. Перевірка системи

```bash
cd /workspaces/codespaces-models/github-models-mcp-server
bash launcher.sh check
```

### 2. Запуск тестів

```bash
bash launcher.sh test
```

### 3. CLI демо

```bash
bash launcher.sh cli
```

### 4. Налаштування VS Code

```bash
# Встановіть MCP розширення
# Додайте конфігурацію до .vscode/settings.json
```

## 🎯 Можливості

### 📝 Аналіз коду
- Структурний аналіз та архітектурні паттерни
- Оптимізація продуктивності  
- Security audit та best practices
- Code quality та maintainability

### 💭 Reasoning діалоги
- Багатоетапне міркування над складними завданнями
- Контекстна пам'ять та adaptive відповіді
- Архітектурні рішення та планування

### 🏗️ Генерація коду
- Планування архітектури проектів
- Автоматичне створення тестів
- Документація та коментарі
- Дотримання coding standards

### 📁 Аналіз проектів
- Сканування структури та організації
- Виявлення technical debt
- Рекомендації по refactoring
- Best practices compliance

## 🛠️ Архітектура

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   VS Code       │────│ MCP Protocol     │────│ GitHub Models   │
│   (Client)      │    │ (Communication)  │    │ (AI Backend)    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│ User Interface  │    │ Reasoning Agent  │    │ GPT-4o/4o-mini  │
│ - Commands      │    │ - Multi-step     │    │ - Function Call │
│ - Chat          │    │ - Context        │    │ - Code Analysis │
│ - Code Actions  │    │ - Memory         │    │ - Generation    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 💻 Використання у VS Code

### MCP Chat Integration

```
@github-models analyze this function for performance issues
@github-models explain the architecture of this project  
@github-models generate comprehensive tests for this module
@github-models refactor this code using modern patterns
@github-models review this PR for security vulnerabilities
```

### Supported Languages

- Python, JavaScript/TypeScript, Java, C/C++, Go, Rust
- Architecture analysis для будь-яких проектів
- Universal reasoning для всіх технологій

## 🖥️ CLI інтерфейс

```bash
# Запуск інтерактивного режиму
bash launcher.sh cli

# Доступні команди
🤖 mcp> analyze python          # Аналіз коду  
🤖 mcp> reasoning How to optimize this algorithm?
🤖 mcp> generate REST API for user management
🤖 mcp> project ./src           # Аналіз проекту
🤖 mcp> help                    # Довідка
```

## 📋 Команди launcher

```bash
bash launcher.sh test      # Автотести
bash launcher.sh cli       # CLI режим
bash launcher.sh demo      # Демонстрація  
bash launcher.sh server    # MCP сервер для VS Code
bash launcher.sh check     # Перевірка системи
bash launcher.sh install   # Встановлення залежностей
bash launcher.sh help      # Довідка
```

## ⚙️ Встановлення

### Передумови

- Python 3.8+
- GitHub токен з доступом до Models API
- VS Code з MCP розширенням

### 1. Налаштування GitHub токена

```bash
# Якщо токена немає
python /workspaces/codespaces-models/scripts/github_token_setup.py

# Перевірка токена
echo $GITHUB_TOKEN
```

### 2. Встановлення залежностей

```bash
cd /workspaces/codespaces-models/github-models-mcp-server
bash launcher.sh install
```

### 3. VS Code конфігурація

Додайте до `.vscode/settings.json`:

```json
{
  "mcp.servers": {
    "github-models": {
      "command": "python",
      "args": [
        "/workspaces/codespaces-models/github-models-mcp-server/src/server.py"
      ],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}",
        "PYTHONPATH": "/workspaces/codespaces-models/github-models-mcp-server/src"
      },
      "cwd": "/workspaces/codespaces-models/github-models-mcp-server"
    }
  }
}
```

### 4. MCP розширення

Встановіть одне з MCP розширень:

```vscode-extensions
automatalabs.copilot-mcp
```

## 📊 Статус проекту

### ✅ Готові функції

- **GitHub Models Integration** - ✅ Working
- **Reasoning Agent Core** - ✅ Working
- **Code Analysis Engine** - ✅ Working  
- **Project Structure Analysis** - ✅ Working
- **CLI Interface** - ✅ Working
- **MCP Server Protocol** - ✅ Implemented
- **Test Suite** - ✅ 3/3 tests passing
- **Documentation** - ✅ Complete

### 🧪 Результати тестування

```
📊 ПІДСУМКИ ТЕСТУВАННЯ:
  GitHub Models Client: ✅ ПРОЙДЕНО
  Reasoning Agent: ✅ ПРОЙДЕНО  
  Project Analysis: ✅ ПРОЙДЕНО

🎯 Результат: 3/3 тестів пройдено
```

## 📚 Документація

- [USER_GUIDE.md](./USER_GUIDE.md) - Детальне керівництво користувача
- [INSTALL.md](./INSTALL.md) - Інструкції з встановлення
- [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) - Підсумок проекту

## 🔧 Розробка

### Структура проекту

```
github-models-mcp-server/
├── src/                    # Основний код
│   ├── server.py          # MCP сервер
│   ├── github_models.py   # GitHub Models клієнт  
│   └── reasoning_agent.py # Reasoning агент
├── config/                # Конфігурація
├── tests/                 # Тести
├── docs/                  # Документація
└── launcher.sh           # Універсальний launcher
```

### Додавання нових інструментів

```python
# У server.py
@server.call_tool()
async def handle_my_tool(name: str, arguments: dict):
    # Ваш код тут
    pass
```

## 🤝 Contributing

1. Fork проект
2. Створіть feature branch
3. Додайте тести
4. Запустіть `bash launcher.sh test`
5. Створіть Pull Request

## 📄 Ліцензія

MIT License - див. [LICENSE](./LICENSE) файл

## 🙏 Подяки

- [Model Context Protocol](https://modelcontextprotocol.io/) - за протокол
- [GitHub Models](https://github.com/marketplace/models) - за безкоштовний доступ до AI
- [VS Code](https://code.visualstudio.com/) - за платформу

---

**⭐ Зірочка проекту, якщо він корисний!**
