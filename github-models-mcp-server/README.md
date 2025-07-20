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
# Клонування репозиторію
git clone https://github.com/yourusername/github-models-mcp-server.git
cd github-models-mcp-server

# Встановлення залежностей
pip install -r requirements.txt

# Швидкий запуск
./start_mcp_server.sh
```

## Швидке налаштування у VS Code

1. Встановіть розширення Copilot MCP:
   ```
   code --install-extension automatalabs.copilot-mcp
   ```

2. Настройте `.vscode/settings.json` (деталі в [VSCODE_INTEGRATION.md](VSCODE_INTEGRATION.md))

3. Запустіть сервер через Command Palette: `MCP: Start All Servers`

## Докладні інструкції

- [Інструкції з встановлення](INSTALL.md)
- [Інтеграція з VS Code](VSCODE_INTEGRATION.md)
- [Керівництво користувача](USER_GUIDE.md)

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
