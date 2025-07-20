# Інструкції з встановлення GitHub Models MCP Server

## Передумови

1. **Python 3.8+** встановлений
2. **VS Code** з розширенням MCP
3. **GitHub токен** з доступом до GitHub Models
4. **Git** для клонування репозиторію

## Крок 1: Встановлення залежностей

```bash
cd /workspaces/codespaces-models/github-models-mcp-server
pip install -r requirements.txt
```

## Крок 2: Налаштування токена

Ваш GitHub токен вже налаштований через `.env` файл в кореневому каталозі.

Перевірити можна командою:
```bash
echo $GITHUB_TOKEN
```

## Крок 3: Тестування сервера

```bash
# Запуск демонстрації
python3 demo.py

# Тестування основних компонентів (коли буде встановлено MCP)
python3 test_server.py
```

## Крок 4: Налаштування VS Code

### 4.1 Встановлення MCP розширення

1. Відкрийте VS Code
2. Перейдіть до Extensions (Ctrl+Shift+X)
3. Шукайте "Model Context Protocol" або "MCP"
4. Встановіть розширення

### 4.2 Конфігурація settings.json

Додайте до вашого `settings.json` в VS Code:

```json
{
  "mcp.servers": {
    "github-models": {
      "command": "python",
      "args": ["/workspaces/codespaces-models/github-models-mcp-server/src/server.py"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      }
    }
  }
}
```

### 4.3 Альтернативний спосіб конфігурації

Скопіюйте готову конфігурацію:
```bash
cp config/mcp_config.json ~/.vscode/settings.json
```

## Крок 5: Запуск сервера

### Автоматичний запуск через VS Code
Сервер запуститься автоматично при першому звертанні до MCP команд в VS Code.

### Ручний запуск для тестування
```bash
cd src
python3 server.py
```

## Крок 6: Тестування в VS Code

1. Відкрийте будь-який код файл в VS Code
2. Відкрийте Command Palette (Ctrl+Shift+P)
3. Введіть команди:
   - `@github-models analyze code`
   - `@github-models reasoning conversation`
   - `@github-models generate code`
   - `@github-models project analysis`

## Приклади команд

### Аналіз коду
```
@github-models analyze this function for performance issues:

function fibonacci(n) {
    return n <= 1 ? n : fibonacci(n-1) + fibonacci(n-2);
}
```

### Reasoning діалог
```
@github-models reasoning conversation: 
Як найкраще організувати архітектуру для e-commerce додатку з мікросервісами?
```

### Генерація коду
```
@github-models generate code:
Створити REST API для управління задачами (TODO list) з аутентифікацією JWT
```

### Аналіз проекту
```
@github-models analyze project structure in /workspaces/codespaces-models
```

## Налагодження

### Проблема: Сервер не запускається
```bash
# Перевірте наявність токена
echo $GITHUB_TOKEN

# Перевірте залежності
pip list | grep -E "(openai|mcp|pydantic)"

# Перевірте логи
python3 src/server.py --debug
```

### Проблема: VS Code не бачить команди
1. Перевірте settings.json
2. Перезапустіть VS Code
3. Перевірте що MCP розширення встановлено і активне

### Проблема: GitHub Models API не відповідає
```bash
# Тест підключення
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     https://models.github.ai/inference/chat/completions \
     -d '{"model":"openai/gpt-4o-mini","messages":[{"role":"user","content":"test"}]}'
```

## Розширення функціональності

### Додавання нових інструментів

Редагуйте `src/reasoning_agent.py`:

```python
async def your_new_tool(self, input_data: str) -> str:
    """Ваш новий інструмент."""
    # Ваша логіка
    response = await self.client.chat_completion([
        {"role": "user", "content": f"Процес: {input_data}"}
    ])
    return response.choices[0].message.content
```

Додайте до `src/server.py` в `handle_list_tools()`:

```python
types.Tool(
    name="your_new_tool",
    description="Опис вашого інструменту",
    inputSchema={
        "type": "object",
        "properties": {
            "input_data": {"type": "string", "description": "Вхідні дані"}
        },
        "required": ["input_data"]
    }
)
```

## Статус проекту

✅ Базова архітектура MCP сервера  
✅ GitHub Models клієнт  
✅ Reasoning Agent з багатоетапним мірюванням  
✅ Аналіз коду та проектів  
✅ Function calling підтримка  
⏳ MCP протокол інтеграція (потребує встановлення MCP бібліотек)  
⏳ Повне тестування з VS Code  

## Наступні кроки

1. Встановіть актуальну MCP бібліотеку
2. Протестуйте інтеграцію з VS Code
3. Додайте додаткові інструменти за потребою
4. Налаштуйте автозапуск сервера
