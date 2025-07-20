# 🔧 Интеграция GitHub Models MCP Server с VS Code

Это руководство поможет вам настроить и использовать GitHub Models MCP Server внутри VS Code.

## 📋 Оглавление

1. [Требования](#требования)
2. [Установка расширений](#установка-расширений)
3. [Настройка settings.json](#настройка-settingsjson)
4. [Проверка работоспособности](#проверка-работоспособности)
5. [Использование с Copilot Chat](#использование-с-copilot-chat)
6. [Устранение неполадок](#устранение-неполадок)

## 📝 Требования

Перед настройкой MCP сервера в VS Code, убедитесь что у вас есть:

1. **GitHub токен** с доступом к GitHub Models API
2. **Python 3.10+** установлен
3. **VS Code** последней версии

## 🔌 Установка расширений

1. Установите MCP расширение в VS Code:

```bash
code --install-extension automatalabs.copilot-mcp
```

2. Убедитесь, что у вас установлено GitHub Copilot:

```bash
code --install-extension github.copilot
code --install-extension github.copilot-chat
```

## ⚙️ Настройка settings.json

1. Откройте рабочую область VS Code для вашего проекта
2. Создайте папку `.vscode` в корне проекта (если её ещё нет)
3. Создайте или отредактируйте файл `.vscode/settings.json` с такими настройками:

```json
{
    "mcp.servers": {
        "github-models": {
            "command": "python",
            "args": [
                "${workspaceFolder}/src/server.py"
            ],
            "env": {
                "GITHUB_TOKEN": "${env:GITHUB_TOKEN}",
                "PYTHONPATH": "${workspaceFolder}/src"
            },
            "cwd": "${workspaceFolder}"
        }
    },
    "copilot.chat.participants": {
        "github-models": {
            "name": "GitHub Models Assistant",
            "description": "Интеллектуальный помощник с возможностями рассуждения для анализа кода и проектов",
            "icon": "$(robot)",
            "category": "development"
        }
    }
}
```

## ✅ Проверка работоспособности

1. Перезапустите VS Code
2. Откройте Command Palette (Ctrl+Shift+P / Cmd+Shift+P)
3. Введите "MCP: Start All Servers"
4. Проверьте вывод в Output панели (View → Output → MCP)

## 💬 Использование с Copilot Chat

После настройки вы сможете использовать GitHub Models в панели Copilot Chat:

1. Откройте Copilot Chat (View → Copilot)
2. В списке участников выберите "GitHub Models Assistant"
3. Начните общение, например:
   - "Проанализируй структуру этого проекта"
   - "Объясни как работает этот код"
   - "Предложи улучшения для этой функции"

## 🔍 Устранение неполадок

### MCP сервер не запускается

1. Проверьте наличие GITHUB_TOKEN в среде:
   ```bash
   echo $GITHUB_TOKEN
   ```

2. Проверьте логи сервера:
   ```bash
   cd /workspaces/codespaces-models/github-models-mcp-server
   PYTHONPATH=./src python src/server.py
   ```

3. Убедитесь, что все зависимости установлены:
   ```bash
   pip install -r requirements.txt
   ```

### Copilot не видит MCP сервер

1. Перезапустите VS Code
2. Запустите вручную "MCP: Start All Servers" в Command Palette
3. Проверьте, что Copilot MCP расширение установлено и активно

### Проблемы с запросами

1. Проверьте, что ваш GITHUB_TOKEN имеет доступ к GitHub Models API
2. Убедитесь, что функции reasoning_agent.py и github_models.py работают правильно:
   ```bash
   PYTHONPATH=./src python simple_test.py
   ```

## 📚 Дополнительные ресурсы

- [Документация MCP протокола](https://github.com/microsoft/vscode-mcp)
- [GitHub Models API документация](https://docs.github.com/en/rest/copilot/copilot-chat)
- [VS Code API документация](https://code.visualstudio.com/api)
