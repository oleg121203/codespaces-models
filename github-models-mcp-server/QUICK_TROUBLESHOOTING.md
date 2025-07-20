# 🚀 GitHub Models MCP Server GUI - Швидкий запуск

## Проблеми та їх вирішення

### ❌ Проблема: "Сервер показує що остановлен"
**Вирішення:**
```bash
# Запустити MCP сервер через API
curl -X POST http://localhost:8080/api/server/start

# Або через веб-інтерфейс: натиснути кнопку "Запустить"
```

### ❌ Проблема: "Не бачу дерева в провіднику"
**Вирішення:**
1. Перевірити, що веб-сервер працює:
```bash
curl http://localhost:8080/api/files
```

2. Відкрити консоль браузера (F12) і перевірити логи JavaScript
3. Оновити сторінку браузера

## 🔧 Швидкі команди

### Запуск веб-інтерфейсу:
```bash
cd /workspaces/codespaces-models/github-models-mcp-server
python gui/web_gui.py
```
Відкрити: http://localhost:8080

### Тестування API:
```bash
# Статус сервера
curl http://localhost:8080/api/server/status

# Список файлів
curl http://localhost:8080/api/files

# Запуск MCP сервера
curl -X POST http://localhost:8080/api/server/start

# Зупинка MCP сервера
curl -X POST http://localhost:8080/api/server/stop
```

### Тестова сторінка:
http://localhost:8080/test - для перевірки API файлів

## ✅ Поточний стан

- ✅ Веб-сервер запущений на порту 8080
- ✅ API працює коректно
- ✅ MCP сервер може запускатися/зупинятися
- ✅ Файловий API повертає дані
- 🔧 Файловий провідник в UI - потребує оновлення браузера або перевірки JavaScript

## 🐛 Відлагодження

### Консоль браузера (F12):
- Перевірити помилки JavaScript
- Переглянути мережеві запити (Network tab)
- Перевірити console.log повідомлення

### Сервер логи:
```bash
# Перевірити процеси
ps aux | grep web_gui
ps aux | grep server.py

# Перевірити порти
netstat -tlpn | grep 8080
```

### Перезапуск:
```bash
# Зупинити всі процеси
pkill -f web_gui.py
pkill -f server.py

# Запустити знову
python gui/web_gui.py
```
