# GitHub Models MCP Server GUI

Сучасний графічний інтерфейс для управління GitHub Models MCP Server з розширеними можливостями редагування коду та управління workflow.

## 🚀 Основні можливості

### 🎯 Управління MCP Сервером
- Запуск/зупинка/перезапуск сервера
- Моніторинг в реальному часі
- Перегляд логів та метрик
- Налаштування конфігурації

### 📝 Редактор Коду
- Багатовкладочний редактор як у VS Code
- Підсвічування синтаксису для різних мов
- Автозавершення та підказки
- Міні-карта коду
- Пошук і заміна
- Складання/розкладання блоків коду

### 🤖 Інтеграція з GitHub Models
- Вибір та тестування моделей
- Чат-інтерфейс для спілкування з AI
- Порівняння моделей
- Генерація та аналіз коду

### 📁 Файловий Провідник
- Навігація по проектах
- Створення/редагування файлів
- Контекстні меню
- Пошук файлів
- Керування проектами

### ⚡ Workflow Manager
- Створення та редагування workflow
- Виконання в реальному часі
- Шаблони workflow
- Експорт/імпорт

### 🎨 Сучасний Інтерфейс
- Темна/світла тема
- Адаптивний дизайн
- Налаштування зовнішнього вигляду
- Прозорість вікон

## 📦 Установка

### Системні вимоги
- Python 3.8+
- tkinter (зазвичай включений в Python)
- GitHub Token для роботи з моделями

### Крок 1: Клонування репозиторію
```bash
git clone https://github.com/your-repo/github-models-mcp-server.git
cd github-models-mcp-server
```

### Крок 2: Установка залежностей GUI
```bash
pip install -r gui/requirements.txt
```

### Крок 3: Налаштування GitHub Token
1. Створіть GitHub Personal Access Token
2. Встановіть змінну середовища:
```bash
export GITHUB_TOKEN="your_token_here"
```

## 🎮 Запуск

### Простий запуск
```bash
python launch_gui.py
```

### Запуск з параметрами
```bash
python gui/main.py
```

## 🎯 Швидкий старт

1. **Запустіть GUI**: `python launch_gui.py`
2. **Налаштуйте GitHub Token**: Меню → Файл → Налаштування → GitHub
3. **Запустіть MCP Server**: Натисніть "▶ Запустити сервер"
4. **Створіть проект**: Навігація → Проект → Новий проект
5. **Почніть кодити**: Відкрийте файли в редакторі

## 📁 Структура GUI

```
gui/
├── main.py                 # Головне вікно додатку
├── requirements.txt        # Залежності
├── config/                 # Конфігурація
├── logs/                   # Логи
├── assets/                 # Ресурси (іконки, зображення)
├── themes/                 # Теми оформлення
└── components/             # Компоненти GUI
    ├── editor.py          # Редактор коду
    ├── chat_interface.py  # Чат з AI
    ├── model_selector.py  # Вибір моделей
    ├── workflow_manager.py # Менеджер workflow
    ├── server_monitor.py  # Моніторинг сервера
    ├── file_explorer.py   # Провідник файлів
    └── settings_window.py # Вікно налаштувань
```

## ⚙️ Налаштування

### Зовнішній вигляд
- **Тема**: Світла/Темна/Системна
- **Кольорова схема**: Blue/Green/Red/Orange тощо
- **Шрифт**: Сімейство та розмір
- **Прозорість**: 30%-100%

### Редактор
- **Розмір табуляції**: 2-8 пробілів
- **Автовідступи**: Увімкнути/Вимкнути
- **Нумерація рядків**: Показувати/Приховати
- **Автозбереження**: Інтервал 30-3600 сек

### GitHub
- **Token**: Персональний токен доступу
- **Модель за замовчуванням**: gpt-4o, gpt-4o-mini тощо
- **Таймаут API**: 10-300 секунд
- **Повтори**: 1-10 спроб

### Сервер
- **Хост**: localhost або IP
- **Порт**: 1000-65535
- **Автозапуск**: При старті програми
- **Рівень логування**: DEBUG/INFO/WARNING/ERROR

## 🔧 Функціонал

### Редактор коду
- **Синтаксис**: Підтримка Python, JavaScript, TypeScript, HTML, CSS, JSON, YAML, Markdown
- **Автозавершення**: Контекстні підказки
- **Складання коду**: Згортання функцій та класів
- **Міні-карта**: Візуальний огляд файлу
- **Багато вкладок**: Одночасна робота з кількома файлами

### Чат з AI
- **Моделі**: GPT-4o, GPT-4o-mini, O1-preview, O1-mini
- **Контекст**: Автоматична передача коду
- **Markdown**: Форматування відповідей
- **Історія**: Збереження діалогів

### Workflow Manager
- **Шаблони**: Готові workflow для різних завдань
- **Редактор**: Візуальне створення workflow
- **Виконання**: Покрокове відстеження
- **Логи**: Детальний вивід

## 🐛 Відлагодження

### Логи
Логи зберігаються в:
- `gui/logs/gui.log` - Основні логи GUI
- `gui/logs/server.log` - Логи MCP сервера

### Часті проблеми

**GUI не запускається:**
```bash
# Перевірте залежності
pip list | grep customtkinter
pip install customtkinter

# Перевірте Python версію
python --version
```

**Сервер не запускається:**
```bash
# Перевірте GitHub token
echo $GITHUB_TOKEN

# Перевірте порт
netstat -an | grep 3000
```

**Проблеми з імпортом:**
```bash
# Перевірте PYTHONPATH
export PYTHONPATH="${PYTHONPATH}:$(pwd)/src"
```

## 🔌 Розширення

### Додавання нових тем
1. Створіть файл в `gui/themes/your_theme.json`
2. Визначте кольори та стилі
3. Додайте в список тем в налаштуваннях

### Додавання нових мов програмування
1. Додайте підтримку в Pygments
2. Оновіть конфігурацію редактора
3. Додайте іконки для файлів

### Створення плагінів
1. Створіть папку `gui/plugins/your_plugin/`
2. Реалізуйте інтерфейс плагіна
3. Зареєструйте в системі плагінів

## 📚 API

### События
```python
# Слухач подій файлів
def on_file_changed(file_path):
    print(f"Файл змінено: {file_path}")

# Слухач подій сервера
def on_server_status(status):
    print(f"Статус сервера: {status}")
```

### Хуки
```python
# Хук для обробки коду
def process_code_hook(code, language):
    # Ваша логіка обробки
    return processed_code

# Хук для AI відповідей
def ai_response_hook(response, model):
    # Ваша логіка обробки відповіді
    return enhanced_response
```

## 🤝 Внесок у розробку

1. Форкніть репозиторій
2. Створіть гілку для фічі (`git checkout -b feature/AmazingFeature`)
3. Зробіть коміт (`git commit -m 'Add some AmazingFeature'`)
4. Пушніть в гілку (`git push origin feature/AmazingFeature`)
5. Створіть Pull Request

## 📄 Ліцензія

Цей проект ліцензовано під MIT License - див. файл [LICENSE](LICENSE) для деталей.

## 🙏 Подяки

- [CustomTkinter](https://github.com/TomSchimansky/CustomTkinter) - Сучасний GUI фреймворк
- [Pygments](https://pygments.org/) - Підсвічування синтаксису
- [GitHub Models](https://docs.github.com/en/models) - AI моделі
- [VS Code](https://code.visualstudio.com/) - Інспірація для редактора

## 📞 Підтримка

- 📧 Email: support@github-models-gui.com
- 💬 Discord: [GitHub Models Community](https://discord.gg/github-models)
- 🐛 Issues: [GitHub Issues](https://github.com/your-repo/issues)
- 📖 Docs: [Повна документація](https://docs.github-models-gui.com)

---

Made with ❤️ by GitHub Models Team
