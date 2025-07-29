# 🚀 GitHub Development Instructions for Models MCP Server

## 📋 КРИТИЧНО ВАЖЛИВІ ІНСТРУКЦІЇ

> **⚠️ ОБОВ'ЯЗКОВО ДО ВИКОНАННЯ:** 
> 
> Цей документ містить **ЗАГАЛЬНІ** інструкції для розробників, які працюють з репозиторієм codespaces-models. **КОЖЕН розробник ПОВИНЕН** дотримуватися цих правил.
> 
> **📍 РОЗТАШУВАННЯ:** Це файл інструкцій на рівні репозиторію `/workspaces/codespaces-models/`
> 
> **🎯 ДЛЯ РОБОТИ З MODELS-MCP-SERVER:** Дивіться також специфічні інструкції в `models-mcp-server/.github/DEVELOPMENT_INSTRUCTIONS.md`

---

## 🎯 Основний принцип роботи

### ЗАВЖДИ слідуйте цьому алгоритму:

1. **📖 ПРОЧИТАЙТЕ** весь файл `models-mcp-server/DEVPLAN1.md` перед початком роботи
2. **🔍 ПЕРЕВІРТЕ** Target Project Structure у `models-mcp-server/DEVPLAN1.md`
3. **📝 ВІДМІТЬТЕ** задачі статусом `[🔄]` при початку роботи
4. **✅ ВІДМІТЬТЕ** задачі статусом `[x]` при завершенні
5. **🧪 ПРОТЕСТУЙТЕ** перед позначкою як завершено
6. **💾 ЗАКОМІТЬТЕ** зміни з оновленим `models-mcp-server/DEVPLAN1.md`

---

## 📁 Цільова структура проекту (ЗАВЖДИ ЗВІРЯЙТЕСЯ!)

Перед створенням будь-якого файлу або директорії **ОБОВ'ЯЗКОВО** звіртеся з цією структурою:

```
models-mcp-server/
├── cmd/                                    # Виконувані програми
│   ├── models-mcp-server/                  # 🟢 Існуючий MCP сервер
│   ├── models-api-server/                  # 🔴 НОВИЙ: REST API сервер
│   └── models-worker/                      # 🔴 НОВИЙ: Background job processor
├── internal/                               # Приватний код програми
│   ├── server/                             # 🟢 Існуюча логіка MCP сервера
│   ├── api/                                # 🔴 НОВИЙ: REST API реалізація
│   ├── websocket/                          # 🔴 НОВИЙ: WebSocket сервер
│   ├── worker/                             # 🔴 НОВИЙ: Background job processing
│   └── database/                           # 🔴 НОВИЙ: Database abstraction layer
├── pkg/                                    # Публічний код бібліотек
│   ├── models/                             # 🟡 Покращене управління моделями
│   ├── cache/                              # 🔴 НОВИЙ: Multi-layer caching
│   ├── vectordb/                           # 🔴 НОВИЙ: Vector database integration
│   ├── rating/                             # 🟡 Покращена система рейтингів
│   ├── config/                             # 🔴 НОВИЙ: Configuration management
│   ├── pipeline/                           # 🔴 НОВИЙ: Pipeline system
│   ├── github/                             # 🔴 НОВИЙ: GitHub integration
│   ├── security/                           # 🔴 НОВИЙ: Security layer
│   ├── observability/                      # 🔴 НОВИЙ: Monitoring
│   ├── canvas/                             # 🔴 НОВИЙ: Canvas management
│   └── toolsets/                           # 🟡 Покращені MCP toolsets
├── tests/                                  # 🔴 НОВИЙ: Організація тестів
│   ├── unit/                               # Unit tests
│   ├── integration/                        # Integration tests
│   ├── e2e/                                # End-to-end tests
│   ├── performance/                        # Performance tests
│   └── fixtures/                           # Test data
└── docs/                                   # 🔴 НОВИЙ: Документація
```

### Легенда:
- 🟢 **Існуючий** - Наразі присутній у проекті
- 🟡 **Покращений** - Існуючі файли, які потребують оновлення  
- 🔴 **НОВИЙ** - Нові файли/директорії для створення

---

## 🔄 Робочий процес з задачами

### 1. Початок роботи над задачею

```bash
# 1. Відкрийте models-mcp-server/DEVPLAN1.md
# 2. Знайдіть свою задачу
# 3. Змініть [ ] на [🔄]
```

**Приклад:**
```markdown
- [🔄] Implement `pkg/cache/redis.go`
  - [🔄] Redis cluster client setup
  - [ ] Connection pooling and health checks
```

### 2. Під час роботи

- **ЗАВЖДИ** перевіряйте Target Project Structure
- **НІКОЛИ** не створюйте спрощені версії
- **ЗАВЖДИ** реалізовуйте повноцінні рішення
- **ОБОВ'ЯЗКОВО** створюйте тести в `tests/` директорії

### 3. Завершення задачі

```bash
# 1. Протестуйте код
cd models-mcp-server/
go test ./...
go build ./...

# 2. Відмітьте як завершено в models-mcp-server/DEVPLAN1.md
# Змініть [🔄] на [x]

# 3. Закомітьте зміни
git add .
git commit -m "feat: implement cache redis client - Phase 1.2 complete"
```

---

## 🚨 Статуси задач

| Статус | Значення | Коли використовувати |
|--------|----------|---------------------|
| `[ ]` | Не почато | Задача ще не взята в роботу |
| `[🔄]` | В процесі | Активно працюєте над задачею |
| `[x]` | Завершено | Задача повністю реалізована та протестована |
| `[⚠️]` | Заблоковано | Є проблеми, які блокують виконання |
| `[📝]` | Потребує перевірки | Потрібен code review |

---

## 🎯 Фази розробки

### 📍 Поточна фаза: Phase 1 - Core Infrastructure & API Foundation

**Пріоритетні завдання:**

1. **Структура проекту та залежності** (Phase 1.1)
   - [x] Створення структури директорій для API сервера
   - [x] Оновлення `go.mod` з новими залежностями
   - [🔄] Створення Docker конфігурацій

2. **Redis Caching Layer** (Phase 1.2)
   - [ ] Реалізація `pkg/cache/redis.go`
   - [ ] Створення `pkg/cache/strategy.go`
   - [ ] Реалізація `pkg/cache/memory.go`

3. **Vector Database Integration** (Phase 1.3)
   - [🔄] Реалізація `pkg/vectordb/client.go`
   - [x] Створення `pkg/vectordb/embedder.go`
   - [x] Реалізація `pkg/vectordb/search.go`
   - [x] Створення `pkg/vectordb/collections.go`

4. **REST API Server Foundation** (Phase 1.4)
   - [ ] Створення `internal/api/server.go`
   - [ ] Реалізація middleware
   - [ ] Створення API route структури

---

## 🔧 Команди для перевірки

### Перевірка структури проекту
```bash
# Перевірте, що структура відповідає цільовій
tree models-mcp-server/ -I 'node_modules|.git'
```

### Перевірка компіляції
```bash
# Всі пакети повинні компілюватися
cd models-mcp-server/
go build ./...
```

### Запуск тестів
```bash
# Всі тести повинні проходити
cd models-mcp-server/
go test ./...
```

### Перевірка залежностей
```bash
# Залежності повинні бути актуальними
cd models-mcp-server/
go mod tidy
go mod verify
```

---

## 📝 Правила коміту

### Формат commit message:
```
<type>(<scope>): <description> - <phase> <status>

Приклад:
feat(vectordb): implement Qdrant client - Phase 1.3 complete
fix(api): correct handler configuration - Phase 1.4 in progress
docs(devplan): update progress tracking - Phase 1 status update
```

### Типи комітів:
- `feat`: Нова функціональність
- `fix`: Виправлення помилки
- `docs`: Зміни документації
- `test`: Додавання тестів
- `refactor`: Рефакторинг коду
- `chore`: Технічні зміни

---

## 🆘 Що робити при проблемах

### 1. Помилки компіляції
```bash
# Перевірте залежності
go mod tidy

# Перевірте imports
go mod download
```

### 2. Невідповідність структурі
- Зверніться до Target Project Structure
- Перенесіть файли у відповідні директорії
- Оновіть imports

### 3. Блокуючі проблеми
- Відмітьте задачу як `[⚠️]`
- Опишіть проблему в коментарі
- Створіть GitHub Issue

---

## 🎖️ Критерії якості

### ✅ Код готовий до коміту, якщо:

- [ ] Компілюється без помилок: `cd models-mcp-server/ && go build ./...`
- [ ] Проходить всі тести: `cd models-mcp-server/ && go test ./...`
- [ ] Відповідає Target Project Structure
- [ ] Містить коментарі та документацію
- [ ] Створені відповідні тести в `models-mcp-server/tests/`
- [ ] Оновлений `models-mcp-server/DEVPLAN1.md` зі статусом задачі
- [ ] Дотримується Go стандартів: `go fmt`, `go vet`

### ❌ НЕ комітьте, якщо:

- Код не компілюється
- Тести не проходять
- Порушена структура проекту
- Створені спрощені/неповні версії
- Не оновлений DEVPLAN1.md

---

## 📚 Корисні посилання

- [DEVPLAN1.md](../../models-mcp-server/DEVPLAN1.md) - Головний план розробки
- [Models MCP Server README](../../models-mcp-server/README.md) - Документація проекту
- [Go Style Guide](https://golang.org/doc/effective_go.html)
- [GitHub Models API Documentation](https://docs.github.com/en/github-models)
- [MCP Protocol Specification](https://spec.modelcontextprotocol.io/)

---

## 🔄 Підтримка актуальності

Цей документ має бути оновлений при:
- Зміні структури проекту
- Додаванні нових фаз розробки
- Зміні пріоритетів
- Виявленні нових процедур

**Останнє оновлення:** 29 липня 2025

---

> **💡 Пам'ятайте:** Дотримання цих інструкцій забезпечує якість коду та ефективність команди!
