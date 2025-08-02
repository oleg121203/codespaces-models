# 🚀 ЩО ЗАПУСКАЄ КОМАНДА `make dev`

## 📋 ДЕТАЛЬНИЙ РОЗБІР

### 🔍 **Команда `make dev` запускає:**

```bash
make dev
```

### 📝 **Послідовність дій:**

#### 1. 🔪 **kill-ports** - Очищення портів

```bash
# Вбиває всі процеси на портах 3000 та 5173
lsof -ti:3000 | xargs kill -9
lsof -ti:5173 | xargs kill -9
pkill -f "node.*server.js"
pkill -f "vite"
```

#### 2. 🚀 **Паралельний запуск двох сервісів:**

```bash
make --no-print-directory -j2 dev-api dev-frontend
```

### 🎯 **Що саме запускається:**

#### 🟢 **1. Canvas API Server (dev-api)**

- **Команда**: `cd models-mcp-server/canvas-api && npm start`
- **Скрипт**: `node server.js`
- **Порт**: `3000`
- **Файл**: `/models-mcp-server/canvas-api/server.js`
- **Тип**: Express.js REST API сервер

**Що робить:**

```javascript
// Express.js сервер з:
- CORS підтримкою
- Sentry інтеграцією
- REST API ендпоінтами:
  * /health
  * /api/v1/canvas/templates
  * /api/v1/canvas/projects
  * /api/v1/mcp/sentry/* (Sentry інтеграція)
```

#### 🟡 **2. React Frontend (dev-frontend)**

- **Команда**: `cd canvas-frontend && npm run dev`
- **Скрипт**: `vite`
- **Порт**: `5173`
- **Файл**: Vite dev server
- **Тип**: React.js SPA з Vite

**Що робить:**

```javascript
// React додаток з:
- Canvas Editor для AI workflows
- Model Selector компоненти
- API клієнт для підключення до :3000
- React Router, Tailwind CSS
```

## 🔗 **Архітектура що запускається:**

```
┌─────────────────────────────────────────┐
│  React Frontend (Vite)                  │
│  Port: 5173                            │
│  Path: /canvas-frontend                │
└─────────────┬───────────────────────────┘
              │ HTTP API calls
              ▼
┌─────────────────────────────────────────┐
│  Canvas API Server (Express.js)         │
│  Port: 3000                            │
│  Path: /models-mcp-server/canvas-api   │
└─────────────┬───────────────────────────┘
              │ ❌ НЕМАЄ З'ЄДНАННЯ
              ▼
┌─────────────────────────────────────────┐
│  Models MCP Server (НЕ ЗАПУСКАЄТЬСЯ)    │
│  Protocol: stdio JSON-RPC             │
│  Binary: ./models-mcp-server           │
└─────────────────────────────────────────┘
```

## ⚠️ **ВАЖЛИВО: ЩО НЕ ЗАПУСКАЄТЬСЯ**

### ❌ **Models MCP Server НЕ запускається автоматично**

- `make dev` **НЕ ЗАПУСКАЄ** MCP сервер
- MCP сервер - це окремий Go бінарник
- Потрібен ручний запуск або інтеграція

### 🔧 **Ручний запуск MCP сервера:**

```bash
cd /workspaces/codespaces-models/models-mcp-server
./models-mcp-server stdio --toolsets models,rating
```

## 📊 **ДОСТУПНІ ЕНДПОІНТИ після `make dev`:**

### 🌐 **Frontend (http://localhost:5173):**

- Canvas Editor інтерфейс
- Model selection UI
- Workflow builder

### 🔌 **API Server (http://localhost:3000):**

- `GET /health` - Health check
- `GET /api/v1/canvas/templates` - Canvas шаблони
- `GET /api/v1/canvas/projects` - Проекти
- `POST /api/v1/canvas/projects` - Створення проектів
- `GET/POST /api/v1/mcp/sentry/*` - Sentry інтеграція

### ❌ **НЕ ДОСТУПНІ (бо MCP не запущений):**

- `GET /api/v1/models` - Список моделей
- `POST /api/v1/models/inference` - Виклики моделей
- Будь-які AI функції

## 🎯 **ВИСНОВОК:**

`make dev` запускає **Canvas UI + Canvas API**, але **БЕЗ MCP підключення**.

Це дає вам:

- ✅ Робочий Canvas інтерфейс
- ✅ REST API сервер
- ❌ Без доступу до AI моделей
- ❌ Без MCP функціональності

**Для повної функціональності потрібна інтеграція MCP сервера!** 🔧
