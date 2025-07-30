# 🔄 Rebuild DevContainer для автоналаштування MCP

## ⚠️ ВИПРАВЛЕНА ВЕРСІЯ після помилки з `code` CLI

### 🔧 **Що виправлено:**
- VS Code CLI недоступний під час `postCreateCommand` 
- Розширення тепер встановлюється через `postStartCommand`
- Додано fallback скрипти для ручного встановлення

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
- Встановлення Node.js та Python залежностей
- Установка MCP сервера
- Підготовка MCP розширення

#### 🔧 **postCreateCommand** (auto_setup_mcp.sh) 
- Завантаження .env файлу
- Компіляція MCP розширення (TypeScript → JavaScript)
- Створення VSIX пакету
- Налаштування VS Code settings
- **НЕ встановлює розширення** (VS Code CLI недоступний)
- Створення скриптів для відкладеного встановлення

#### ⚡ **postStartCommand** (post_start_install.sh)
- **Встановлення розширення в VS Code** (коли CLI доступний)
- Фінальна перевірка встановлення

### 4. **Очікувані результати після rebuild:**

✅ MCP сервер встановлено і налаштовано  
✅ VS Code розширення скомпільовано  
✅ VSIX файл створено  
✅ Налаштування VS Code автоматично застосовано  
✅ **Розширення автоматично встановлено через postStartCommand**  
✅ Швидкий тест доступний: `./quick_mcp_test.sh`  

### 5. **Перевірка після rebuild:**

```bash
# Перевірка встановлених розширень (має показати mcp-enhanced)
code --list-extensions | grep copilot

# Запуск швидкого тесту
./quick_mcp_test.sh

# Запуск post-rebuild перевірки
./post_rebuild_check.sh
```

### 6. **Якщо розширення НЕ встановилося автоматично:**

```bash
# Варіант 1: Використайте готовий скрипт
./install_extension_after_rebuild.sh

# Варіант 2: Встановіть вручну
code --install-extension ./copilot-mcp-extension/copilot-mcp-enhanced-*.vsix --force

# Варіант 3: Перезапустіть post-start команду
./.devcontainer/post_start_install.sh
```

### 7. **Тестування команд у VS Code:**

1. **Ctrl+Shift+P** → `Developer: Reload Window` (рекомендовано)
2. **Ctrl+Shift+P** → `Copilot MCP: Select AI Model`
3. **Ctrl+Shift+P** → `Copilot MCP: Activate Enhanced Chat`
4. **Ctrl+Shift+P** → `Copilot MCP: Configure Extension`

### 8. **Діагностика та логи:**

```bash
# Перевірка статусу після rebuild
./post_rebuild_check.sh

# Перегляд логів post-start команди
# (доступні в VS Code Terminal після rebuild)

# Ручна перевірка VSIX файлу
ls -la ./copilot-mcp-extension/copilot-mcp-enhanced-*.vsix

# Перевірка settings.json
cat .vscode/settings.json | grep -A 10 "copilot-mcp"
```

---

## 🎯 Автоматизований процес rebuild:

```
Rebuild → onCreateCommand → postCreateCommand → VS Code запускається → postStartCommand → Розширення встановлено ✅
```

### 🔄 **Порядок виконання:**
1. **Bootstrap** - залежності
2. **Auto Setup** - компіляція + VSIX + settings  
3. **VS Code стартує** - CLI стає доступним
4. **Post Start** - встановлення розширення
5. **Готово!** - команди працюють

---

**💡 Підказка:** Тепер процес повністю автоматизовано з урахуванням обмежень VS Code CLI під час rebuild!
