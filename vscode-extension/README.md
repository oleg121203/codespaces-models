# 🎮 GitHub Models MCP VS Code Extension

**Повний контроль над GitHub Copilot через MCP (Model Context Protocol) сервер**

## 🎯 Що це?

Це VS Code extension, який дає вам **ПОВНИЙ КОНТРОЛЬ** над GitHub Copilot через ваш власний MCP сервер. Ви можете:

- ✨ **Покращувати Copilot suggestions** через GitHub Models API
- 🎮 **Перехоплювати всі запити** до Copilot 
- 📊 **Моніторити та аналізувати** використання AI
- 🔧 **Додавати власний контекст** проекту
- 🛡️ **Фільтрувати чутливі дані** в запитах
- 🤖 **Використовувати різні AI моделі** (GPT-4o, Claude 3.5, тощо)

## 🏗️ Архітектура

```
VS Code IDE → MCP Extension → MCP Server → GitHub Models API
                ↓
        Enhanced Copilot ← Ваша логіка ← AI Models
```

## ⚡ Швидкий старт

### 1. Запуск демо

```bash
# Клонування та запуск повного демо
git clone <your-repo>
cd codespaces-models
python demo_vscode_integration.py
```

### 2. Ручне встановлення

```bash
# 1. Запуск MCP сервера
cd github-models-mcp-server
python -m github_models_mcp.gui.core.app

# 2. Компіляція та встановлення extension
cd ../vscode-extension
npm install
npm run compile
vsce package
code --install-extension github-models-mcp-extension-1.0.0.vsix
```

## 🚀 Функціональність

### 🎮 Copilot Interception
- **Перехоплення inline completions** - всі автодоповнення йдуть через ваш MCP
- **Покращення chat команд** - GitHub Copilot Chat використовує ваші моделі
- **Code actions** - рефакторинг та виправлення через AI
- **Контекстні suggestions** - додавання контексту проекту до запитів

### 📊 Control Panel
- **Real-time статистика** запитів та відповідей
- **Логування** всіх взаємодій з AI
- **Налаштування** фільтрів та правил
- **Моніторинг** продуктивності та використання

### 🤖 Enhanced Chat
- **Прямий доступ** до GitHub Models API
- **Контекстно-залежні** відповіді з урахуванням проекту
- **Streaming responses** для real-time взаємодії
- **Підтримка різних моделей** (GPT-4o, Claude, тощо)

## 🎯 Команди VS Code

| Команда | Опис |
|---------|------|
| `MCP: Open Control Panel` | Відкрити панель управління |
| `MCP: Enhanced Chat` | Покращений AI чат |
| `MCP: Toggle Copilot Interception` | Вкл/викл перехоплення Copilot |
| `MCP: Clear MCP Logs` | Очистити логи |

## 🔧 Налаштування

### VS Code Settings

```json
{
  "mcp.server.url": "http://localhost:8000",
  "mcp.intercept.enabled": true,
  "mcp.enhance.responses": true,
  "mcp.logging.enabled": true,
  "mcp.models.preferred": ["gpt-4o", "claude-3.5-sonnet"]
}
```

### MCP Server Configuration

```python
# github-models-mcp-server/config/mcp_config.json
{
  "github_token": "your_github_token",
  "allowed_models": ["gpt-4o", "claude-3.5-sonnet"],
  "security_filters": {
    "block_sensitive_data": true,
    "patterns": ["password", "secret", "key"]
  },
  "enhancement_rules": {
    "add_project_context": true,
    "max_context_length": 8000
  }
}
```

## 📊 API Endpoints

### Health & Status
- `GET /api/v1/health` - Перевірка здоров'я сервера
- `GET /api/v1/stats` - Статистика використання
- `GET /api/v1/models` - Доступні AI моделі

### Chat & Completion
- `POST /api/v1/chat/enhanced` - Покращений чат
- `POST /api/v1/copilot/intercept` - Перехоплення Copilot

### Management
- `GET /api/v1/logs` - Отримати логи
- `POST /api/v1/config` - Оновити конфігурацію

## 🎮 Як це працює

### 1. Перехоплення Copilot Requests

```typescript
// VS Code Extension перехоплює всі запити
vscode.languages.registerInlineCompletionItemProvider('*', {
  provideInlineCompletionItems: async (document, position, context) => {
    // Відправляємо через MCP замість прямо до Copilot
    const mcpResponse = await mcpClient.interceptCopilotRequest({
      type: 'inline_completion',
      document: document.getText(),
      position: position,
      context: buildProjectContext()
    });
    
    return convertToVSCodeCompletions(mcpResponse);
  }
});
```

### 2. Покращення через GitHub Models

```python
# MCP Server обробляє та покращує запити
@app.route('/api/v1/copilot/intercept', methods=['POST'])
async def intercept_copilot():
    original_request = request.json['original_request']
    
    # Додаємо контекст проекту
    enhanced_prompt = add_project_context(original_request)
    
    # Використовуємо GitHub Models API
    response = await github_models_client.complete({
        'model': 'gpt-4o',
        'prompt': enhanced_prompt,
        'temperature': 0.7
    })
    
    # Повертаємо покращену відповідь
    return enhance_response(response)
```

### 3. Real-time Monitoring

```javascript
// WebSocket для real-time оновлень
const ws = new WebSocket('ws://localhost:8000/ws');
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  updateControlPanel(data);
};
```

## 🛡️ Безпека

- **Фільтрація чутливих даних** перед відправкою до AI
- **Локальне кешування** для швидкості та приватності  
- **Контроль доступу** до різних функцій
- **Логування** всіх операцій для аудиту

## 📈 Статистика

Extension збирає детальну статистику:

- **Requests**: Загальна кількість запитів
- **Intercepted**: Перехоплені Copilot запити  
- **Enhanced**: Покращені через GitHub Models
- **Blocked**: Заблоковані з безпекових причин
- **Performance**: Час відповіді та використання ресурсів

## 🚀 Розширені можливості

### Custom AI Models
Легко додати підтримку нових AI моделей:

```python
# Додати новий model provider
class CustomModelProvider:
    async def complete(self, prompt, model):
        # Ваша логіка для роботи з моделлю
        return response
```

### Context Enhancement  
Покращити контекст для AI:

```python
def build_enhanced_context(request):
    return {
        'project_files': scan_project_files(),
        'git_history': get_recent_commits(),
        'dependencies': parse_package_json(),
        'user_context': request.context
    }
```

### Custom Filters
Додати власні фільтри безпеки:

```python
def custom_security_filter(request):
    # Ваші правила фільтрації
    if contains_sensitive_data(request):
        return block_request()
    return allow_request()
```

## 🎯 Use Cases

1. **Корпоративна розробка** - контроль над AI suggestions в закритих проектах
2. **Навчання** - аналіз того, як розробники використовують AI
3. **Дослідження** - порівняння різних AI моделей на реальних завданнях
4. **Персоналізація** - налаштування AI під специфічні потреби команди

## 📝 Troubleshooting

### Extension не працює
```bash
# Перевірити статус MCP сервера
curl http://localhost:8000/api/v1/health

# Переустановити extension
code --uninstall-extension github-models-mcp
code --install-extension github-models-mcp-extension-1.0.0.vsix
```

### Copilot не перехоплюється
1. Перевірити налаштування `mcp.intercept.enabled: true`
2. Перезапустити VS Code
3. Перевірити логи в Control Panel

### Повільні відповіді
1. Зменшити `max_context_length` в конфігурації
2. Використовувати швидші моделі (gpt-4o-mini)
3. Увімкнути кешування відповідей

## 🤝 Contributing

1. Fork репозиторій
2. Створити feature branch: `git checkout -b feature/amazing-feature`
3. Commit зміни: `git commit -m 'Add amazing feature'`
4. Push до branch: `git push origin feature/amazing-feature`
5. Відкрити Pull Request

## 📄 License

MIT License - див. [LICENSE](LICENSE) файл для деталей.

## 🙏 Подяки

- GitHub Models API team
- VS Code Extension API
- MCP Protocol specification
- Copilot team за надихнення

---

**🎉 Насолоджуйтесь повним контролем над GitHub Copilot! 🎉**

Для питань та підтримки відкрийте [Issue](../../issues) або зв'яжіться з командою розробки.
