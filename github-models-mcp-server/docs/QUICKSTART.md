# 🚀 Быстрый старт GitHub Models MCP Server

## 1. Установка зависимостей

```bash
# Клонируйте репозиторий (если еще не сделано)
git clone https://github.com/yourusername/github-models-mcp-server.git
cd github-models-mcp-server

# Установите зависимости
pip install -r requirements.txt
```

## 2. Настройка GitHub токена

```bash
# Проверьте наличие токена
echo $GITHUB_TOKEN

# Если токена нет, установите его
export GITHUB_TOKEN=your_token_here
```

## 3. Запуск MCP сервера

```bash
# Запустите сервер
./start_mcp_server.sh
```

## 4. Настройка VS Code

1. Установите необходимые расширения:
   ```bash
   code --install-extension automatalabs.copilot-mcp
   code --install-extension github.copilot
   code --install-extension github.copilot-chat
   ```

2. Настройте `.vscode/settings.json`:
   ```json
   {
     "mcp.servers": {
       "github-models": {
         "command": "python",
         "args": ["${workspaceFolder}/src/server.py"],
         "env": {
           "GITHUB_TOKEN": "${env:GITHUB_TOKEN}",
           "PYTHONPATH": "${workspaceFolder}/src"
         }
       }
     },
     "copilot.chat.participants": {
       "github-models": {
         "name": "GitHub Models Assistant",
         "description": "Интеллектуальный помощник с возможностями рассуждения",
         "icon": "$(robot)",
         "category": "development"
       }
     }
   }
   ```

## 5. Использование в Copilot Chat

1. Откройте Copilot Chat в VS Code (View → Copilot)
2. Выберите "GitHub Models Assistant" из выпадающего меню
3. Или используйте префикс `@github-models` в любом ассистенте

## 6. Примеры запросов

```
Проанализируй этот код и предложи улучшения
```

```
Объясни архитектуру этого проекта
```

```
Сгенерируй тесты для этой функции
```

## 7. Проверка интеграции

```bash
# Проверьте настройку VS Code
python check_vscode_integration.py
```

## Документация

- [Полное руководство по установке](INSTALL.md)
- [Интеграция с VS Code](VSCODE_INTEGRATION.md)
- [Использование в Copilot Chat](COPILOT_CHAT_USAGE.md)
- [Руководство пользователя](USER_GUIDE.md)
- [Часто задаваемые вопросы](FAQ.md)
