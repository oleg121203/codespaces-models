# 🧠 GitHub Models MCP Server - Керівництво користувача

Цей документ містить повні інструкції з налаштування та використання GitHub Models MCP Server у VS Code.

## 📋 Зміст

1. [Швидкий старт](#швидкий-старт)
2. [Детальне налаштування](#детальне-налаштування)
3. [Використання у VS Code](#використання-у-vs-code)
4. [CLI інтерфейс](#cli-інтерфейс)
5. [Приклади використання](#приклади-використання)
6. [Troubleshooting](#troubleshooting)

## 🚀 Швидкий старт

### 1. Встановлення MCP розширення

Встановіть одне з MCP розширень у VS Code:

```vscode-extensions
automatalabs.copilot-mcp
```

### 2. Перевірка GitHub токена

```bash
# Перевірте, що у вас є GitHub токен
echo $GITHUB_TOKEN

# Якщо токена немає, створіть його:
python /workspaces/codespaces-models/scripts/github_token_setup.py
```

### 3. Запуск тесту

```bash
cd /workspaces/codespaces-models/github-models-mcp-server
PYTHONPATH=./src python simple_test.py
```

### 4. Налаштування VS Code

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

## 🔧 Детальне налаштування

### Системні вимоги

- Python 3.8+
- VS Code з MCP розширенням
- GitHub токен з доступом до Models API

### Встановлення залежностей

```bash
cd /workspaces/codespaces-models/github-models-mcp-server
pip install -r requirements.txt
```

### Налаштування змінних середовища

```bash
# У вашому .bashrc або .zshrc
export GITHUB_TOKEN="your_github_token_here"
export PYTHONPATH="/workspaces/codespaces-models/github-models-mcp-server/src:$PYTHONPATH"
```

## 💻 Використання у VS Code

### MCP команди

Після налаштування ви можете використовувати наступні команди в чаті VS Code:

#### 1. Аналіз коду

```
@github-models analyze this code for performance issues:

function fibonacci(n) {
    return n <= 1 ? n : fibonacci(n-1) + fibonacci(n-2);
}
```

#### 2. Reasoning діалоги

```
@github-models Explain the best architecture for a microservices system
```

#### 3. Генерація коду

```
@github-models Generate a REST API for user management with authentication
```

#### 4. Аналіз проекту

```
@github-models Analyze this project structure and suggest improvements
```

### Chat Participants

Наш сервер реєструється як chat participant `@github-models`, який ви можете використовувати у чаті VS Code.

## 🖥️ CLI інтерфейс

Для тестування та розробки використовуйте CLI інтерфейс:

```bash
cd /workspaces/codespaces-models/github-models-mcp-server
PYTHONPATH=./src python cli.py
```

### CLI команди

```
🤖 mcp> help                                    # Довідка
🤖 mcp> analyze python                          # Аналіз коду
🤖 mcp> reasoning Як покращити цей алгоритм?    # Reasoning
🤖 mcp> generate REST API for users             # Генерація коду
🤖 mcp> project /path/to/project                # Аналіз проекту
🤖 mcp> history                                 # Історія команд
🤖 mcp> clear                                   # Очистити історію
🤖 mcp> exit                                    # Вихід
```

## 📝 Приклади використання

### 1. Аналіз продуктивності

**Введення:**
```python
def slow_function(data):
    result = []
    for i in range(len(data)):
        for j in range(len(data)):
            if data[i] > data[j]:
                result.append((i, j))
    return result
```

**Команда:** `@github-models analyze this Python code for performance`

**Результат:** Детальний аналіз з O(n²) складності та рекомендаціями по оптимізації.

### 2. Архітектурні рішення

**Питання:** `@github-models What's the best way to implement caching in a web application?`

**Результат:** Багатоетапний аналіз різних типів кешування (Redis, in-memory, CDN) з рекомендаціями.

### 3. Автоматична генерація

**Запит:** `@github-models Generate a Python class for managing user sessions with Redis backend`

**Результат:** Повний код класу з тестами та документацією.

### 4. Code Review

**Команда:** `@github-models Review this function for security vulnerabilities`

**Результат:** Детальний security аудит з рекомендаціями.

## 🛠️ Можливості сервера

### Reasoning Agent

- **Multi-step reasoning**: Розбиває складні завдання на етапи
- **Context awareness**: Запам'ятовує контекст розмови
- **Code understanding**: Глибоко розуміє код та архітектуру

### Типи аналізу

1. **Structure**: Архітектура та організація коду
2. **Performance**: Аналіз продуктивності та оптимізація
3. **Security**: Пошук вразливостей та security best practices
4. **Readability**: Поради щодо читабельності та maintainability
5. **All**: Комплексний аналіз всіх аспектів

### Підтримувані мови

- Python
- JavaScript/TypeScript
- Java
- C/C++
- Go
- Rust
- та інші популярні мови

## 🐛 Troubleshooting

### Поширені проблеми

#### 1. ModuleNotFoundError

```bash
# Рішення
export PYTHONPATH="/workspaces/codespaces-models/github-models-mcp-server/src:$PYTHONPATH"
```

#### 2. GitHub Token не працює

```bash
# Перевірте токен
curl -H "Authorization: Bearer $GITHUB_TOKEN" https://api.github.com/user

# Оновіть токен якщо потрібно
python /workspaces/codespaces-models/scripts/github_token_setup.py
```

#### 3. MCP сервер не підключається

1. Перевірте конфігурацію у `.vscode/settings.json`
2. Перезапустіть VS Code
3. Перевірте логи у Output → MCP

#### 4. Помилки імпорту

```bash
# Встановіть залежності
cd /workspaces/codespaces-models/github-models-mcp-server
pip install -r requirements.txt
```

### Логування

Для детального логування додайте у змінні середовища:

```bash
export MCP_LOG_LEVEL=DEBUG
export PYTHONPATH="/workspaces/codespaces-models/github-models-mcp-server/src"
```

### Перевірка стану

```bash
# Тест основного функціоналу
cd /workspaces/codespaces-models/github-models-mcp-server
PYTHONPATH=./src python test_server.py

# Простий тест
PYTHONPATH=./src python simple_test.py

# Демо
PYTHONPATH=./src python demo.py
```

## 🎯 Наступні кроки

1. **Розширення функціоналу**: Додайте власні інструменти
2. **Інтеграція з іншими сервісами**: API інтеграції
3. **Налаштування під команду**: Custom reasoning workflows
4. **Автоматизація**: CI/CD інтеграція

## 📚 Додаткові ресурси

- [Model Context Protocol Documentation](https://modelcontextprotocol.io/)
- [GitHub Models API Reference](https://docs.github.com/en/rest/models)
- [VS Code MCP Extensions](https://marketplace.visualstudio.com/search?term=mcp)

---

**Автор:** GitHub Models MCP Server Team  
**Версія:** 1.0.0  
**Дата:** 2024  
