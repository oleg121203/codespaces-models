# GitHub Models MCP Server

Цей проект створює Model Context Protocol (MCP) сервер для інтеграції GitHub Models з VS Code та іншими MCP-сумісними додатками.

## Особливості

- 🧠 **Reasoning Agent**: Багатоетапне міркування над завданнями
- 🔧 **Function Calling**: Підтримка викликів функцій через GitHub Models
- 📝 **Code Analysis**: Інтелектуальний аналіз коду
- 🚀 **GitHub Models Integration**: Повна інтеграція з GitHub Models API
- 🛠️ **VS Code Compatible**: Працює як MCP сервер в VS Code

## Архітектура

```
github-models-mcp-server/
├── src/
│   ├── server.py           # Основний MCP сервер
│   ├── github_models.py    # Клієнт для GitHub Models
│   ├── reasoning_agent.py  # Логіка reasoning агента
│   ├── tools/             # Інструменти для function calling
│   │   ├── code_analyzer.py
│   │   ├── project_scanner.py
│   │   └── documentation_generator.py
│   └── utils/
│       └── prompts.py     # Системні промпти
├── config/
│   └── mcp_config.json   # Конфігурація MCP
├── requirements.txt
├── setup.py
└── README.md
```

## Можливості Reasoning Agent

1. **Code Analysis & Reasoning**: 
   - Аналізує структуру проекту
   - Розуміє архітектурні паттерни
   - Виявляє потенційні проблеми

2. **Multi-step Problem Solving**:
   - Розбиває складні завдання на кроки
   - Планує реалізацію features
   - Генерує код поетапно

3. **Context-Aware Responses**:
   - Враховує весь контекст проекту
   - Пам'ятає попередні взаємодії
   - Адаптує відповіді під стиль проекту

## Встановлення

```bash
cd github-models-mcp-server
pip install -r requirements.txt
python setup.py install
```

## Налаштування в VS Code

Додайте до settings.json:

```json
{
  "mcp.servers": {
    "github-models": {
      "command": "python",
      "args": ["/path/to/github-models-mcp-server/src/server.py"],
      "env": {
        "GITHUB_TOKEN": "your_github_token"
      }
    }
  }
}
```

## Використання

Після налаштування в VS Code ви зможете:

- Задавати складні питання про ваш код
- Отримувати багатоетапні плани рефакторингу  
- Генерувати документацію автоматично
- Аналізувати архітектуру проекту
- Отримувати code review від AI

## Приклади команд

- `@github-models analyze project structure`
- `@github-models refactor this function to use async/await`
- `@github-models generate comprehensive tests for this module`
- `@github-models explain the architecture and suggest improvements`
