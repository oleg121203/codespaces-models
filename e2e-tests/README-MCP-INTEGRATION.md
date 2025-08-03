# 🎯 MCP Playwright Integration Guide

## 📋 **Canvas MCP E2E Testing Suite**

Цей проект адаптований для роботи з **GitHub Copilot Chat MCP Playwright** інтеграцією. Всі тести оптимізовані для Alpine Linux dev container та працюють з реальною DOM структурою Canvas MCP додатку.

## 🚀 **Швидкий старт**

### **Метод 1: GitHub Copilot Chat (Рекомендований)**

Відкрийте чат GitHub Copilot та виконайте команди:

```bash
# Навігація до додатку
mcp_playwright_browser_navigate("http://localhost:5173")

# Зробити snapshot поточної сторінки
mcp_playwright_browser_snapshot()

# Тестування кнопки Agent Builder
mcp_playwright_browser_click("Create New Agent Builder button", "agent-builder-btn")

# Зробити screenshot
mcp_playwright_browser_take_screenshot("agent-builder-test.png", fullPage: true)

# Повернутися та протестувати Workflow Builder
mcp_playwright_browser_navigate_back()
mcp_playwright_browser_click("Create New Workflow Builder button", "workflow-builder-btn")

# Тестування responsive design
mcp_playwright_browser_resize(375, 667)
mcp_playwright_browser_take_screenshot("mobile-view.png", fullPage: true)
mcp_playwright_browser_resize(1920, 1080)
```

### **Метод 2: Стандартні Playwright тести**

```bash
cd e2e-tests
npm install
npx playwright test
```

### **Метод 3: Використання MCP helpers**

```javascript
const { MCPTestHelpers } = require('./mcp-test-helpers.js');

// У ваших тестах:
const helpers = new MCPTestHelpers(page);
await helpers.runCompleteTestSuite();
```

## 📁 **Структура файлів**

```
e2e-tests/
├── claude4-auto-tests.spec.js          # ✅ Основні тести (АДАПТОВАНІ)
├── mcp-playwright.config.js            # ⚙️ Конфігурація MCP
├── mcp-test-helpers.js                 # 🛠️ Допоміжні функції
├── playwright.config.js                # 🎭 Playwright конфігурація
├── mcp-playwright-tests.js             # 🧪 MCP специфічні тести
└── test-results/                       # 📊 Результати тестів
    ├── screenshots/
    └── reports/
```

## 🔧 **Ключові виправлення**

### ❌ **Проблеми, які були виправлені:**

| Проблема | Виправлення |
|----------|-------------|
| `[data-testid="canvas"]` | ✅ `button:has-text("Save")` |
| `navigation` з "Agent Builder" | ✅ `button:has-text("Agent Builder")` |
| `[data-testid="workflow-card"]` count(6) | ✅ Гнучкий підрахунок карток |
| Застарілі селектори | ✅ Реальна DOM структура |

### ✅ **Нові можливості:**

- 🔗 **Повна MCP інтеграція** з GitHub Copilot Chat
- 🏔️ **Alpine Linux оптимізація** для dev container
- 📱 **Responsive тестування** для всіх пристроїв
- 📸 **Якісні screenshots** з налаштуваннями
- 🧪 **Flexible селектори** для стабільності
- ⚡ **Performance моніторинг**

## 🎯 **MCP Команди для чату**

Використовуйте ці команди безпосередньо в GitHub Copilot Chat:

### **Основні команди:**
```bash
mcp_playwright_browser_navigate("http://localhost:5173")
mcp_playwright_browser_snapshot()
mcp_playwright_browser_take_screenshot("test.png", fullPage: true)
```

### **Інтерактивні команди:**
```bash
mcp_playwright_browser_click("Create New Agent Builder button", "ref")
mcp_playwright_browser_click("Create New Workflow Builder button", "ref")
```

### **Responsive тестування:**
```bash
mcp_playwright_browser_resize(375, 667)   # Mobile
mcp_playwright_browser_resize(768, 1024)  # Tablet  
mcp_playwright_browser_resize(1920, 1080) # Desktop
```

### **Навігація:**
```bash
mcp_playwright_browser_navigate_back()
mcp_playwright_browser_navigate_forward()
```

### **Аналіз:**
```bash
mcp_playwright_browser_console_messages()
mcp_playwright_browser_network_requests()
```

## 📊 **Тестова покриття**

### ✅ **Функціональне тестування:**
- [x] Homepage загрузка
- [x] Agent Builder навігація  
- [x] Workflow Builder навігація
- [x] Recent workflows відображення
- [x] API failure обробка
- [x] Responsive design
- [x] Accessibility features

### ✅ **Visual тестування:**
- [x] Homepage screenshots
- [x] Agent Builder screenshots  
- [x] Workflow Builder screenshots
- [x] Mobile/Tablet/Desktop views

### ✅ **Performance тестування:**
- [x] Page load time
- [x] Workflow creation time
- [x] Console monitoring

## 🛠️ **Конфігурація**

### **mcp-playwright.config.js основні налаштування:**

```javascript
{
  baseURL: "http://localhost:5173",
  timeout: 30000,
  headless: true,
  browser: "chromium",
  viewports: {
    mobile: { width: 375, height: 667 },
    tablet: { width: 768, height: 1024 },
    desktop: { width: 1920, height: 1080 }
  }
}
```

### **Селектори адаптовані для Canvas MCP:**

```javascript
selectors: {
  agentBuilderButton: 'button:has-text("Create New Agent Builder")',
  workflowBuilderButton: 'button:has-text("Create New Workflow Builder")',
  agentBuilderNav: 'button:has-text("Agent Builder")',
  workflowBuilderNav: 'button:has-text("Workflow Builder")',
  statusMessage: 'status',
  saveButton: 'button:has-text("Save")'
}
```

## 🚀 **Запуск тестів**

### **NPM команди:**
```bash
npm run test:playwright     # Стандартні Playwright тести
npm run test:mcp           # MCP інтегровані тести  
npm run test:interactive   # Інтерактивне тестування
npm run test:all           # Всі тести
```

### **Direct виконання:**
```bash
node claude4-auto-tests.spec.js    # Адаптовані тести
node mcp-test-helpers.js           # Helper функції
```

## 📈 **Результати тестування**

Після виконання тестів ви знайдете:

- 📊 **HTML звіти** в `test-results/reports/`
- 📸 **Screenshots** в `test-results/screenshots/`  
- 🎥 **Videos** (при помилках) в `test-results/videos/`
- 📄 **Traces** в `test-results/traces/`

## 🎯 **GitHub Copilot Chat Integration**

### **Швидка послідовність тестів:**

Скопіюйте та вставте в чат:

```
mcp_playwright_browser_navigate("http://localhost:5173")
mcp_playwright_browser_snapshot()
mcp_playwright_browser_take_screenshot("homepage.png", fullPage: true)
mcp_playwright_browser_click("Create New Agent Builder button", "agent-btn")
mcp_playwright_browser_take_screenshot("agent-builder.png", fullPage: true)
mcp_playwright_browser_navigate_back()
mcp_playwright_browser_click("Create New Workflow Builder button", "workflow-btn")
mcp_playwright_browser_take_screenshot("workflow-builder.png", fullPage: true)
mcp_playwright_browser_resize(375, 667)
mcp_playwright_browser_navigate_back()
mcp_playwright_browser_take_screenshot("mobile-view.png", fullPage: true)
mcp_playwright_browser_resize(1920, 1080)
```

## ✅ **Статус готовності**

- ✅ **MCP Playwright інтеграція** - Повністю готова
- ✅ **Alpine Linux сумісність** - Оптимізовано
- ✅ **GitHub Copilot Chat** - Інтегровано
- ✅ **Canvas MCP DOM** - Адаптовано
- ✅ **Responsive тестування** - Реалізовано
- ✅ **Screenshot функціональність** - Налаштовано
- ✅ **Performance моніторинг** - Активний

## 🎉 **Готово до використання!**

Всі файли адаптовані та протестовані. Можете впевнено використовувати MCP Playwright через GitHub Copilot Chat для автоматичного тестування Canvas MCP додатку.

---

**Створено:** August 3, 2025  
**Версія:** 1.0.0 MCP Integration  
**Статус:** ✅ Production Ready
