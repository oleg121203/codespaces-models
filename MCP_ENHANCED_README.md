# 🚀 MCP Enhanced - Заміна GitHub Copilot

Автоматичне налаштування та використання MCP Enhanced розширення як повної заміни GitHub Copilot.

## 📋 Що відбувається при rebuild

### ✅ Зберігається автоматично:
- Налаштування VS Code (`.vscode/settings.json`)
- Код MCP Enhanced розширення
- Конфігурація devcontainer

### ⚠️ Потребує відновлення:
- GitHub токен (через .env або gh auth)
- Встановлення скомпільованого розширення

## 🔧 Автоматичне налаштування

### При першому запуску або rebuild:

```bash
# Автоматично виконається postCreateCommand
./setup_mcp_enhanced.sh
```

### Ручне налаштування (якщо потрібно):

```bash
# 1. Встановлення GitHub токену
gh auth login
echo "GITHUB_TOKEN=$(gh auth token)" > .env

# 2. Запуск повного налаштування
./setup_mcp_enhanced.sh

# 3. Демонстрація статусу
python demo_mcp_replacement.py
```

## 📁 Структура файлів

```
/workspaces/codespaces-models/
├── .env                          # GitHub токен (створюється автоматично)
├── .env.example                  # Шаблон для токенів
├── setup_mcp_enhanced.sh         # Скрипт автоналаштування
├── demo_mcp_replacement.py       # Демонстрація статусу
├── .vscode/settings.json         # Налаштування VS Code
├── .devcontainer/
│   ├── devcontainer.json         # Автозапуск setup_mcp_enhanced.sh
│   └── bootstrap                 # Встановлення залежностей
└── copilot-mcp-extension/
    └── copilot-mcp-enhanced-1.0.0.vsix  # Готове розширення
```

## ✨ Функції після налаштування

- ❌ **GitHub Copilot відключено**
- ✅ **MCP Enhanced активовано**
- 🔄 **Автодоповнення через MCP**
- 🤖 **Chat з GitHub Models**
- 🎯 **Спеціалізовані агенти**

## 🎮 Тестування

1. Відкрийте `test-copilot-replacement.js`
2. Спробуйте ввести код
3. Використовуйте `Ctrl+/` для команд MCP
4. Перевірте чат функції

## 🔍 Команди для налагодження

```bash
# Перевірка статусу
python demo_mcp_replacement.py

# Перевірка розширень
code --list-extensions | grep -E "(copilot|mcp)"

# Перевірка MCP сервера
ps aux | grep github_models_mcp

# Перевірка токену
echo ${GITHUB_TOKEN:0:10}...
```
