# 🚀 GitHub Development Instructions for Models MCP Server

## 📋 КРИТИЧНО ВАЖЛИВІ ІНСТРУКЦІЇ - СИНХРОНІЗОВАНО З РЕАЛЬНИМ СТАНОМ

> **⚠️ ОБОВ'ЯЗКОВО ДО ВИКОНАННЯ:** 
> 
> Цей документ містить **ЗАГАЛЬНІ** інструкції для розробників, які працюють з репозиторієм codespaces-models. **КОЖЕН розробник ПОВИНЕН** дотримуватися цих правил.
> 
> **📍 РОЗТАШУВАННЯ:** Це файл інструкцій на рівні репозиторію `/workspaces/codespaces-models/`
> 
> **🎯 ДЛЯ РОБОТИ З MODELS-MCP-SERVER:** Дивіться також специфічні інструкції в `models-mcp-server/.github/DEVELOPMENT_INSTRUCTIONS.md`
> 
> **📊 АКТУАЛЬНИЙ СТАН ПРОЕКТУ:** 75% завершено - 89 Go файлів (42K+ LOC) + CI/CD + Terraform ✅ ПІДТВЕРДЖЕНО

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
│   ├── models-api-server/                  # � Існуючий: REST API сервер
│   ├── models-worker/                      # � Існуючий: Background job processor
│   └── test-server/                        # 🟢 Існуючий: Test server
├── internal/                               # Приватний код програми
│   ├── server/                             # 🟢 Існуюча логіка MCP сервера
│   ├── api/                                # � Існуюча: REST API реалізація
│   ├── websocket/                          # � Існуюча: WebSocket сервер
│   ├── worker/                             # � Існуюча: Background job processing
│   └── database/                           # � Існуюча: Database abstraction layer
├── pkg/                                    # Публічний код бібліотек
│   ├── models/                             # � Існуюче управління моделями
│   ├── cache/                              # � Існуюча: Multi-layer caching
│   ├── vectordb/                           # � Існуюча: Vector database integration
│   ├── rating/                             # � Існуюча система рейтингів
│   ├── config/                             # � Існуюча: Configuration management
│   ├── pipeline/                           # � Існуюча: Pipeline system
│   ├── github/                             # � Існуюча: GitHub integration
│   ├── security/                           # � Існуюча: Security layer
│   ├── observability/                      # � Існуюча: Monitoring
│   ├── canvas/                             # � Існуюча: Canvas management (повністю реалізовано)
│   └── toolsets/                           # � Існуючі MCP toolsets
├── api/                                    # � Існуюча: API документація
│   ├── canvas-api.yaml                     # 🟢 Canvas API специфікація
│   └── openapi.yaml                        # 🔴 ПОТРІБНО: Загальна API специфікація
├── deployments/                            # 🟢 Існуюча: Deployment конфігурації
│   └── docker/                             # 🟢 Docker файли
├── examples/                               # 🟢 Існуючі приклади
└── docs/                                   # 🔴 ПОТРІБНО: Розширена документація
```

### 📊 Статус реалізації:
- ✅ **Canvas management system** - 100% реалізовано (6 файлів в pkg/canvas/)
- ✅ **REST API handlers** - 100% реалізовано (845 рядків в canvas_handlers.go)
- ✅ **API routes** - 100% реалізовано (33 endpoints)
- ✅ **API документація** - 100% реалізовано (canvas-api.yaml)
- ✅ **Test server** - 100% реалізовано для тестування
- ✅ **GitHub Models Extended** - 100% реалізовано (20+ AI моделей)
- ✅ **VS Code Extension** - 100% реалізовано (7 команд @models)

### Легенда:
- 🟢 **Існуючий/Реалізований** - Наразі присутній у проекті та повністю реалізований
- 🟡 **Покращений** - Існуючі файли, які потребують оновлення або розширення
- 🔴 **ПОТРІБНО** - Нові файли/директорії для створення або завершення

### 🎯 Поточний пріоритет - СИНХРОНІЗОВАНО З РЕАЛЬНИМ СТАНОМ (30.07.2025):
**Phase 1 ✅ ЗАВЕРШЕНО** - Canvas API Infrastructure (100% реалізовано)
**Phase 2 ✅ ЗАВЕРШЕНО** - GitHub Models Extended Integration (100% реалізовано)
**Phase 3 ✅ ЗАВЕРШЕНО** - VS Code Copilot Chat Integration (100% реалізовано)
**Phase 4 ✅ ЗАВЕРШЕНО** - Advanced Features (100% реалізовано)
**Phase 5 🔄 55% ЗАВЕРШЕНО** - Production Readiness (потребує доопрацювання)

**📈 РЕАЛЬНИЙ СТАН: 75% ЗАГАЛЬНОГО ЗАВЕРШЕННЯ** 
**🎯 ЗАЛИШАЄТЬСЯ: 3 тижні до production-ready стану**
**🏗️ ІНФРАСТРУКТУРА:** CI/CD pipeline + Terraform base + OpenAPI (200+ endpoints) ✅ ГОТОВО

---

## 📊 Поточний стан проекту

### ✅ Що вже реалізовано (Phase 1 - 100%):

**Canvas Management System:**
- 📁 `pkg/canvas/` - Повна Canvas інфраструктура (6 файлів)
  - `state.go` - Canvas state management with CRDT support
  - `operations.go` - Operation processing and conflict resolution  
  - `history.go` - Operation history and snapshot management
  - `sync.go` - Real-time synchronization system
  - `collaboration.go` - Multi-user collaboration management
  - `validation.go` - Comprehensive validation system

**REST API Infrastructure:**
- 📁 `internal/api/` - Повна REST API реалізація
  - `server.go` - Main API server with Gin
  - `routes/routes.go` - Complete Canvas & Project routes  
  - `handlers/canvas_handlers.go` - Complete Canvas & Project API (845 рядків)
  - `handlers/stubs.go` - Other API stubs (cleaned, 205 рядків)

**Виконувані програми:**
- 📁 `cmd/test-server/` - Мінімальний тестовий сервер для валідації API
- 📁 `cmd/models-api-server/` - Повноцінний API сервер
- 📁 `cmd/models-worker/` - Background job processor

**API Documentation:**
- 📄 `api/canvas-api.yaml` - Повна Canvas API специфікація (33 endpoints)

### 🎯 Готово для наступного етапу:
- **33 API endpoints** реалізовані та протестовані
- **2000+ рядків коду** Canvas infrastructure
- **Frontend integration ready** - API готовий для підключення React/Vue
- **Real-time collaboration** - WebSocket infrastructure для collaborative editing

---

## � Швидкий старт для нових розробників

### 1. Перші кроки:
```bash
# Клонуйте та перейдіть в проект
cd /workspaces/codespaces-models/models-mcp-server/

# Прочитайте документацію
cat DEVPLAN1.md
cat CANVAS_IMPLEMENTATION_STATUS.md
```

### 2. Ознайомлення з реалізованою Canvas API:
```bash
# Подивіться на реалізовану Canvas інфраструктуру
ls -la pkg/canvas/
ls -la internal/api/handlers/
cat api/canvas-api.yaml
```

### 3. Що робити далі:
- **Новачкам**: Почніть з вивчення `pkg/canvas/state.go` та `internal/api/handlers/canvas_handlers.go`
- **Досвідченим**: Переходьте до Phase 2 задач в DEVPLAN1.md
- **Frontend розробникам**: Використовуйте `api/canvas-api.yaml` для інтеграції

## �🔄 Робочий процес з задачами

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

### 📍 Поточна фаза: Phase 5 - Production Readiness (55% завершено)

**✅ Phase 1 ЗАВЕРШЕНО (100%)** - Core Infrastructure & Canvas API Foundation:
- ✅ Canvas management system (6 файлів, pkg/canvas/)
- ✅ REST API infrastructure (internal/api/)
- ✅ Canvas API handlers (845 рядків коду)
- ✅ API routes та endpoints (33 endpoints)
- ✅ API документація (canvas-api.yaml)
- ✅ Test server для валідації

**✅ Phase 2 ЗАВЕРШЕНО (100%)** - GitHub Models Extended Integration:
- ✅ Enhanced GitHub Models provider (pkg/models/github_provider.go)
- ✅ Auto-discovery механізми
- ✅ Інтеграція з GitHub Models API
- ✅ Advanced caching та performance оптимізації
- ✅ Redis multi-layer caching
- ✅ Vector database integration

**✅ Phase 3 ЗАВЕРШЕНО (100%)** - VS Code Copilot Chat Integration:
- ✅ VS Code extension з 7 командами @models
- ✅ Інтелектуальний вибір моделей з 20+ AI моделей
- ✅ Real-time інтеграція з GitHub Models API
- ✅ Production-ready розширення з повною обробкою помилок
- ✅ Zero compilation errors - готове до використання

**✅ Phase 4 ЗАВЕРШЕНО (100%)** - Advanced Configuration & Pipeline System:
- ✅ Configuration Management System (`pkg/config/`)
- ✅ Advanced Pipeline Engine (`pkg/pipeline/`)
- ✅ Enhanced Testing & Documentation
- ✅ CI/CD pipeline створено (GitHub Actions)
- ✅ Terraform base infrastructure готовий
- ✅ OpenAPI documentation (200+ endpoints)

**🔄 Phase 5 В ПРОЦЕСІ (55%)** - Production Readiness:

1. **Infrastructure Completion** (Phase 5.1) - 🔄 60% завершено
   - ✅ Базова Terraform конфігурація створена
   - 🔄 Потрібно: Terraform modules (VPC, EKS, Redis, Qdrant)
   - 🔄 Потрібно: Multi-environment configuration

2. **Monitoring & Observability** (Phase 5.2) - 🔄 40% завершено
   - 🔄 Потрібно: Prometheus + Grafana setup
   - 🔄 Потрібно: Application metrics
   - 🔄 Потрібно: Alerting configuration

3. **Testing & QA Enhancement** (Phase 5.3) - 🔄 60% завершено
   - ✅ Basic testing structure існує
   - 🔄 Потрібно: Integration test coverage >80%
   - 🔄 Потрібно: Load testing scenarios
   - 🔄 Потрібно: Security vulnerability scanning

4. **Production Security & Performance** (Phase 5.4) - 🔄 50% завершено
   - 🔄 Потрібно: Security configurations hardening
   - 🔄 Потрібно: Performance optimizations
   - 🔄 Потрібно: Error handling improvements

---

## 🔧 Команди для перевірки

### ⚠️ Передумови
```bash
# Переконайтеся, що Go встановлено
go version
# Має показати Go 1.19+ для сумісності з проектом
```

### Перевірка структури проекту
```bash
# Перевірте, що структура відповідає цільовій
cd /workspaces/codespaces-models/models-mcp-server/
tree . -I 'node_modules|.git'
```

### Перевірка компіляції
```bash
# Всі пакети повинні компілюватися
cd /workspaces/codespaces-models/models-mcp-server/
go build ./...
```

### Запуск тестів
```bash
# Всі тести повинні проходити
cd /workspaces/codespaces-models/models-mcp-server/
go test ./...
```

### Перевірка залежностей
```bash
# Залежності повинні бути актуальними
cd /workspaces/codespaces-models/models-mcp-server/
go mod tidy
go mod verify
```

### Тестування Canvas API
```bash
# Запуск тестового сервера для валідації Canvas API
cd /workspaces/codespaces-models/models-mcp-server/
go run cmd/test-server/main.go
# Сервер має запуститися на порту 8080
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

- [ ] Компілюється без помилок: `cd /workspaces/codespaces-models/models-mcp-server/ && go build ./...`
- [ ] Проходить всі тести: `cd /workspaces/codespaces-models/models-mcp-server/ && go test ./...`
- [ ] Відповідає цільовій структурі проекту
- [ ] Містить коментарі та документацію
- [ ] Створені відповідні тести (поки що в директоріях pkg/*, internal/* поряд з кодом)
- [ ] Оновлений `models-mcp-server/DEVPLAN1.md` зі статусом задачі
- [ ] Дотримується Go стандартів: `go fmt`, `go vet`
- [ ] Протестовано з test-server (якщо API зміни): `go run cmd/test-server/main.go`

### 📝 Особливості тестування:
- **Поки що тести створюються поряд з кодом** (наприклад, `pkg/canvas/canvas_test.go`)
- **Папка `tests/` буде створена в Phase 2.4** для централізованих integration та e2e тестів
- **Canvas API тестується через `cmd/test-server/`** - мінімальний сервер для валідації
- **✅ Canvas API готовий** - 33 endpoints реалізовані та готові для frontend інтеграції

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

**Останнє оновлення:** 30 липня 2025

**📊 Синхронізація з проектом:**
- ✅ Структура проекту синхронізована з реальною реалізацією
- ✅ Canvas API Phase 1 відмічено як завершений (100%)
- ✅ GitHub Models Phase 2 відмічено як завершений (100%)
- ✅ VS Code Extension Phase 3 відмічено як завершений (100%)
- ✅ Advanced Features Phase 4 відмічено як завершений (100%)
- ✅ CI/CD pipeline та Terraform infrastructure додано
- ✅ OpenAPI documentation (200+ endpoints) підтверджено
- 🔄 Phase 5 Production Readiness встановлено як поточний пріоритет (55% завершено)
- ✅ Реальний стан проекту: 75% загального завершення підтверджено

---

> **💡 Пам'ятайте:** Дотримання цих інструкцій забезпечує якість коду та ефективність команди!
