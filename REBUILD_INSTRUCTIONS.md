# 🔄 Rebuild DevContainer для автоналаштування MCP

## Інструкції для rebuild контейнера

### 1. **Підготовка до rebuild**
```bash
# Переконайтеся, що файл .env існує з GitHub токеном
cat /workspaces/codespaces-models/.env
```

### 2. **Запуск rebuild**
1. Відкрийте Command Palette: `Ctrl+Shift+P`
2. Введіть: `Dev Containers: Rebuild Container`
3. Виберіть опцію `Rebuild Container`
4. Дочекайтеся завершення (може зайняти 5-10 хвилин)

### 3. **Що відбувається автоматично після rebuild:**

#### 📦 **onCreateCommand** (bootstrap)
- Встановлення Node.js залежностей
- Встановлення Python залежностей
- Установка MCP сервера
- Підготовка MCP розширення

#### 🔧 **postCreateCommand** (auto_setup_mcp.sh)
- Завантаження .env файлу
- Компіляція MCP розширення
- Створення VSIX пакету
- Встановлення розширення в VS Code
- Налаштування VS Code settings
- Створення швидкого тесту

#### ⚡ **postStartCommand**
- Швидка перевірка системи

### 4. **Очікувані результати:**

✅ MCP сервер встановлено і налаштовано  
✅ VS Code розширення скомпільовано і встановлено  
✅ Налаштування VS Code автоматично застосовано  
✅ Швидкий тест доступний: `./quick_mcp_test.sh`  

### 5. **Перевірка після rebuild:**

```bash
# Перевірка встановлених розширень
code --list-extensions | grep copilot

# Запуск швидкого тесту
./quick_mcp_test.sh

# Тестування команд у VS Code
# Ctrl+Shift+P → "Copilot MCP: Select AI Model"
```

### 6. **Якщо команди все ще не працюють:**

```bash
# Перезавантажте вікно VS Code
# Ctrl+Shift+P → "Developer: Reload Window"

# Або повна переустановка розширення
cd /workspaces/codespaces-models/copilot-mcp-extension
code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced
code --install-extension copilot-mcp-enhanced-*.vsix --force
```

### 7. **Логи та діагностика:**

```bash
# Перегляд логів setup скрипту
cat /tmp/devcontainer-setup.log

# Перевірка статусу MCP сервера
ps aux | grep github_models_mcp

# Тестування API
curl -s http://localhost:5001/ || echo "API not available"
```

---

## 🎯 Команди для тестування після rebuild:

1. `Copilot MCP: Select AI Model`
2. `Copilot MCP: Activate Enhanced Chat`  
3. `Copilot MCP: Configure Extension`
4. `Copilot MCP: List All Available Models`

---

**💡 Підказка:** Весь процес автоматизовано, тому після rebuild вам потрібно лише перезавантажити вікно VS Code і команди мають працювати відразу!
