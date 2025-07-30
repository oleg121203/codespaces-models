# Швидкий старт - Copilot MCP Enhanced

## 🚀 Інсталяція

### Метод 1: Через VS Code
```bash
code --install-extension copilot-mcp-enhanced-1.0.0.vsix
```

### Метод 2: Через UI VS Code
1. Відкрийте VS Code
2. Перейдіть до Extensions (Ctrl+Shift+X)
3. Натисніть "..." → "Install from VSIX..."
4. Виберіть файл `copilot-mcp-enhanced-1.0.0.vsix`

## ⚙️ Базова конфігурація

### 1. Налаштування GitHub Token
```bash
export GITHUB_TOKEN="your_github_token_here"
```

### 2. Налаштування VS Code
Додайте до `settings.json`:
```json
{
  "copilot-mcp.mcpServers": {
    "github-models": {
      "name": "GitHub Models MCP",
      "command": "python",
      "args": ["/path/to/github-models-mcp-server/src/server.py"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      },
      "endpoint": "http://localhost:8000",
      "enabled": true
    }
  },
  "copilot-mcp.aiModels": {
    "github-gpt-4o": {
      "name": "GPT-4o (GitHub)",
      "provider": "github",
      "model": "gpt-4o",
      "maxTokens": 128000,
      "temperature": 0.7,
      "enabled": true
    }
  }
}
```

## 🎯 Перші кроки

### 1. Активація розширення
- Перезапустіть VS Code після інсталяції
- Розширення автоматично активується при відкритті файлу

### 2. Перевірка роботи
- Відкрийте будь-який код файл
- Розширення почне надавати покращені автодоповнення
- Використайте чат: `@mcp-enhanced hello`

### 3. Налаштування MCP серверів
1. Відкрийте панель "MCP Servers" в sidebar
2. Додайте свої MCP сервери
3. Перевірте статус підключення

### 4. Вибір AI моделей
1. Відкрийте панель "AI Models"
2. Виберіть активну модель
3. Налаштуйте параметри

## 🔥 Основні можливості

### Автодоповнення з контекстом
- Просто почніть вводити код
- Розширення автоматично використовує MCP сервери та AI моделі

### Розумний чат
```
@mcp-enhanced проаналізуй цей код на помилки
@mcp-enhanced спроектуй архітектуру для цієї функції
@mcp-enhanced допоможи відладити цю помилку
```

### Спеціалізовані агенти
- **Code Reviewer**: Аналіз коду на помилки
- **Software Architect**: Проектування архітектури
- **Debug Specialist**: Допомога з відладженням
- **Performance Optimizer**: Оптимізація продуктивності

### Швидкі команди
- **Ctrl+Shift+M**: Вибір AI моделі
- **Ctrl+Shift+A**: Вибір агента
- **Right-click → Analyze Code with MCP**: Контекстне меню

## 🛠️ Розширені налаштування

### Власні агенти
```json
{
  "copilot-mcp.agents": {
    "my-specialist": {
      "name": "My Custom Agent",
      "model": "github-gpt-4o",
      "systemPrompt": "You are an expert in...",
      "temperature": 0.5,
      "enabled": true
    }
  }
}
```

### Множинні AI провайдери
```json
{
  "copilot-mcp.aiModels": {
    "openai-gpt-4": {
      "name": "GPT-4 (OpenAI)",
      "provider": "openai",
      "model": "gpt-4",
      "apiKey": "${env:OPENAI_API_KEY}",
      "enabled": true
    },
    "anthropic-claude": {
      "name": "Claude 3.5 Sonnet",
      "provider": "anthropic",
      "model": "claude-3-5-sonnet-20241022",
      "apiKey": "${env:ANTHROPIC_API_KEY}",
      "enabled": true
    }
  }
}
```

## 🐛 Вирішення проблем

### MCP сервер не підключається
```bash
# Перевірте логи сервера
tail -f ~/.copilot-mcp/logs/server.log

# Перевірте endpoint
curl http://localhost:8000/health
```

### Проблеми з GitHub токеном
```bash
# Перевірте токен
curl -H "Authorization: Bearer $GITHUB_TOKEN" https://api.github.com/user
```

### Розширення не завантажується
1. Перевірте Developer Console (Help → Toggle Developer Tools)
2. Переконайтеся, що розширення увімкнено
3. Перезапустіть VS Code

## 📊 Моніторинг продуктивності

Увімкніть debug логування:
```json
{
  "copilot-mcp.logLevel": "debug"
}
```

## 🔄 Оновлення

Для оновлення розширення:
1. Завантажте нову версію .vsix
2. Встановіть через VS Code
3. Перезапустіть VS Code

---

**🎉 Готово! Тепер у вас є потужний AI асистент з MCP інтеграцією!**

Для детальної документації див. [README.md](README.md)
