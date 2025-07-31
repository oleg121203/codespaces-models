# Canvas MCP - Visual Development Platform

Повноцінна канвас система для візуальної розробки мультимодальних AI агентів та воркфлоу, схожа на n8n.

## 🚀 Огляд

Canvas MCP надає два основних режими роботи:

### 1. Agent Builder (Розробка Агентів)
- **AI Model Integration** - Інтеграція з різними AI моделями (OpenAI, Anthropic, GitHub)
- **Custom Prompts & Templates** - Створення та налаштування промптів
- **Memory & Context Management** - Управління контекстом та пам'яттю
- **Tool & Function Calling** - Інтеграція зовнішніх інструментів
- **Conditional Logic & Loops** - Умовна логіка та цикли

### 2. Workflow Builder (Розробка Воркфлоу)
- **Agent Orchestration** - Оркестрація створених агентів
- **API Integrations** - Інтеграція з зовнішніми API
- **Data Transformations** - Трансформація даних
- **Parallel Processing** - Паралельна обробка
- **Event-Driven Triggers** - Тригери на основі подій

## 📋 Вимоги

- **Node.js** >= 18.0.0
- **npm** >= 8.0.0
- **Browser** з підтримкою ES2020+

## 🛠️ Встановлення та Запуск

### Швидкий старт

```bash
# Клонувати репозиторій
git clone <repository-url>
cd codespaces-models

# Встановити залежності та запустити
make quick-start
```

### Покрокове встановлення

```bash
# 1. Встановити залежності
make install

# 2. Запустити розробницький сервер
make dev

# 3. Відкрити в браузері
make open
```

## 🔧 Make команди

| Команда | Опис |
|---------|------|
| `make help` | Показати всі доступні команди |
| `make install` | Встановити всі залежності |
| `make dev` | Запустити Canvas API + Frontend |
| `make dev-api` | Запустити тільки Canvas API сервер |
| `make dev-frontend` | Запустити тільки React фронтенд |
| `make dev-bg` | Запустити у фоновому режимі |
| `make status` | Перевірити статус сервісів |
| `make stop` | Зупинити всі фонові процеси |
| `make logs` | Показати логи |
| `make test-api` | Протестувати Canvas API |
| `make open` | Відкрити в браузері |
| `make clean` | Очистити тимчасові файли |

## 🌐 Порти

- **Frontend**: http://localhost:5174
- **Canvas API**: http://localhost:3000

## 📁 Структура проекту

```
codespaces-models/
├── canvas-frontend/          # React фронтенд
│   ├── src/
│   │   ├── components/       # React компоненти
│   │   ├── contexts/         # React контексти
│   │   ├── pages/           # Сторінки додатку
│   │   └── services/        # API сервіси
│   └── package.json
├── models-mcp-server/       # MCP сервер
│   ├── canvas-api/          # Canvas API сервер
│   └── ...
└── Makefile                 # Make команди
```

## 🎨 Використання

### Створення нового агента

1. Відкрийте http://localhost:5174
2. Виберіть "Agent Builder"
3. Перетягніть компоненти з палітри на канвас:
   - **Input/Output** - для вводу/виводу даних
   - **AI Model** - для обробки мовними моделями
   - **Prompt** - для створення промптів
   - **Function** - для користувацького коду
   - **Memory** - для збереження контексту
4. З'єднайте компоненти лініями
5. Налаштуйте властивості кожного компонента
6. Запустіть агента для тестування

### Створення воркфлоу

1. Виберіть "Workflow Builder"
2. Додайте компоненти:
   - **Start/End** - точки входу та виходу
   - **Agent** - виконання створених агентів
   - **API Call** - HTTP запити
   - **Transform** - обробка даних
   - **Decision** - умовні розгалуження
3. З'єднайте компоненти для створення логіки
4. Запустіть воркфлоу

## 🔗 API Endpoints

### Canvas API (порт 3000)

```
GET  /health                     # Health check
GET  /api/v1/canvas/templates    # Шаблони канваса
GET  /api/v1/canvas/:id/state    # Стан канваса
PUT  /api/v1/canvas/:id/state    # Оновити стан канваса
POST /api/v1/canvas/:id/operations # Операції канваса
POST /api/v1/canvas/:id/generate # Генерація коду
GET  /api/v1/projects            # Всі проекти
POST /api/v1/projects            # Створити проект
GET  /api/v1/projects/:id/canvas # Канвас проекту
```

## 🎯 Основні можливості

### Візуальний редактор
- Перетягування компонентів (drag & drop)
- З'єднання компонентів лініями
- Масштабування та навігація по канвасу
- Сітка для точного позиціонування

### Управління проектами
- Створення та збереження проектів
- Шаблони для швидкого старту
- Експорт/імпорт проектів
- Історія змін (undo/redo)

### Інтеграції
- **AI моделі**: OpenAI, Anthropic, GitHub Models
- **API**: REST API інтеграції
- **Tools**: Користувацькі інструменти
- **Data**: Різні формати даних

## 🔧 Налаштування

### Конфігурація API ключів

1. Створіть файл `.env` в `models-mcp-server/`
2. Додайте ваші API ключі:

```env
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
GITHUB_TOKEN=your_github_token
```

### Налаштування Canvas

- **Grid Size**: Розмір сітки (10-50px)
- **Auto Save**: Автоматичне збереження
- **Snap to Grid**: Прив'язка до сітки
- **Parallel Execution**: Паралельне виконання

## 🧪 Тестування

```bash
# Тестування API
make test-api

# Перевірка здоров'я системи
curl http://localhost:3000/health

# Отримання шаблонів
curl http://localhost:3000/api/v1/canvas/templates
```

## 📝 Логування

```bash
# Переглянути логи
make logs

# Логи API сервера
tail -f /tmp/canvas-api.log

# Логи фронтенду
tail -f /tmp/canvas-frontend.log
```

## 🐛 Troubleshooting

### Порт зайнятий
```bash
# Знайти процес на порту
lsof -ti:3000

# Зупинити процес
kill -9 <PID>

# Або використати make команду
make stop
```

### Залежності не встановлюються
```bash
# Очистити кеш npm
npm cache clean --force

# Видалити node_modules та перевстановити
rm -rf node_modules package-lock.json
npm install
```

### Фронтенд не відкривається
```bash
# Перевірити статус
make status

# Перезапустити
make restart

# Переглянути логи
make logs
```

## 🤝 Розробка

### Додавання нових компонентів

1. Створіть компонент в `canvas-frontend/src/components/`
2. Додайте тип вузла в `WorkflowContext.jsx`
3. Оновіть `NodePalette.jsx` для відображення
4. Додайте логіку обробки в `Node.jsx`

### Додавання нових API endpoints

1. Оновіть `models-mcp-server/canvas-api/server.js`
2. Додайте методи в `canvas-frontend/src/services/workflowService.js`
3. Оновіть компоненти для використання нових API

## 📚 Документація

- [API Documentation](./models-mcp-server/docs/api.md)
- [Component Guide](./canvas-frontend/docs/components.md)
- [Architecture Overview](./docs/architecture.md)

## 🔄 Оновлення

```bash
# Оновити залежності
npm update

# Перебудувати після оновлень
make clean
make install
make dev
```

## 📞 Підтримка

Якщо у вас виникли проблеми:

1. Перевірте [Issues](../../issues) на GitHub
2. Запустіть `make status` для діагностики
3. Переглянути логи через `make logs`
4. Створіть новий Issue з детальним описом проблеми

---

**Canvas MCP** - Візуальна платформа для розробки інтелектуальних додатків 🚀
