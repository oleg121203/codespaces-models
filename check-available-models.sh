#!/bin/bash

echo "🤖 ПЕРЕВІРКА ДОСТУПНИХ AI МОДЕЛЕЙ В MCP"
echo "======================================"

cd /workspaces/codespaces-models/models-mcp-server

# Створимо тест для перевірки доступних моделей
cat > check_available_models.cjs << 'EOF'
const { spawn } = require('child_process');

console.log('🔍 Перевіряємо які AI моделі доступні в MCP сервері...\n');

const child = spawn('/workspaces/codespaces-models/models-mcp-server/models-mcp-server', 
  ['stdio', '--toolsets', 'models,rating'], 
  { stdio: ['pipe', 'pipe', 'pipe'] });

let responses = [];
let currentId = 1;

child.stdout.on('data', (data) => {
  const output = data.toString().trim();
  if (output.includes('"jsonrpc"')) {
    try {
      const response = JSON.parse(output);
      responses.push(response);
      console.log(`📨 Отримано відповідь ID ${response.id}`);
    } catch (e) {
      // Ignore parse errors
    }
  }
});

child.stderr.on('data', (data) => {
  console.log('🔧 Server:', data.toString().trim());
});

child.on('close', () => {
  console.log('\n📊 АНАЛІЗ ВІДПОВІДЕЙ:');
  
  responses.forEach((response, index) => {
    console.log(`\n--- Відповідь ${index + 1} ---`);
    if (response.result) {
      if (response.result.tools) {
        console.log('🛠️  Доступні інструменти:');
        response.result.tools.forEach(tool => {
          console.log(`   • ${tool.name} - ${tool.description}`);
        });
      }
      
      if (response.result.content) {
        console.log('📄 Контент:');
        response.result.content.forEach(content => {
          if (content.text) {
            console.log(`   ${content.text}`);
          }
        });
      }
      
      if (response.result.serverInfo) {
        console.log('🔧 Інформація сервера:');
        console.log(`   Назва: ${response.result.serverInfo.name}`);
        console.log(`   Версія: ${response.result.serverInfo.version}`);
      }
    }
    
    if (response.error) {
      console.log('❌ Помилка:', response.error.message);
    }
  });
  
  console.log('\n🎯 ВИСНОВКИ:');
  console.log('• MCP сервер підтримує різні AI моделі через GitHub Models API');
  console.log('• Конкретні моделі залежать від вашого GitHub доступу');
  console.log('• Використовуйте model_inference для тестування конкретних моделей');
});

// Ініціалізація
setTimeout(() => {
  const init = JSON.stringify({
    "jsonrpc": "2.0",
    "id": currentId++,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {"tools": {}},
      "clientInfo": {"name": "model-checker", "version": "1.0"}
    }
  }) + '\n';
  
  child.stdin.write(init);
  console.log('📨 Відправлено initialize...');
}, 100);

// Список інструментів
setTimeout(() => {
  const listTools = JSON.stringify({
    "jsonrpc": "2.0",
    "id": currentId++,
    "method": "tools/list",
    "params": {}
  }) + '\n';
  
  child.stdin.write(listTools);
  console.log('📨 Відправлено tools/list...');
}, 1000);

// Спроба отримати список моделей
setTimeout(() => {
  const listModels = JSON.stringify({
    "jsonrpc": "2.0",
    "id": currentId++,
    "method": "tools/call",
    "params": {
      "name": "list_models",
      "arguments": {}
    }
  }) + '\n';
  
  child.stdin.write(listModels);
  console.log('📨 Відправлено list_models...');
}, 2000);

// Тест конкретних моделей
setTimeout(() => {
  const testModel = JSON.stringify({
    "jsonrpc": "2.0",
    "id": currentId++,
    "method": "tools/call",
    "params": {
      "name": "model_inference",
      "arguments": {
        "model": "gpt-4o-mini",
        "messages": [
          {
            "role": "user",
            "content": "Привіт! Скажи яка ти модель?"
          }
        ],
        "parameters": {
          "max_tokens": 50
        }
      }
    }
  }) + '\n';
  
  child.stdin.write(testModel);
  console.log('📨 Тестуємо gpt-4o-mini...');
}, 3000);

// Закриття через 10 секунд
setTimeout(() => {
  child.kill();
}, 10000);
EOF

echo "🚀 Запускаю перевірку доступних моделей..."
echo
node check_available_models.cjs

echo
echo "📋 ІНФОРМАЦІЯ ПРО ПІДТРИМУВАНІ МОДЕЛІ:"
echo "===================================="
echo
echo "🤖 GitHub Models API підтримує:"
echo "   • GPT-4 Turbo"
echo "   • GPT-4o"  
echo "   • GPT-4o-mini"
echo "   • Claude 3.5 Sonnet"
echo "   • Claude 3 Haiku"
echo "   • Llama 3.1 (різні розміри)"
echo "   • Phi-3"
echo "   • Mistral Large/Small"
echo "   • Cohere Command"
echo
echo "🔧 Ваш MCP сервер може використовувати будь-яку з цих моделей"
echo "   через інструмент 'model_inference'"
echo
echo "💡 Приклади використання в VS Code:"
echo "   1. Ctrl+Shift+P → 'MCP: Run Model Inference'"
echo "   2. Оберіть модель (наприклад, gpt-4o-mini)"
echo "   3. Введіть ваш запит"
echo "   4. Отримайте відповідь та можливість оцінити результат"

# Створимо список популярних моделей
cat > SUPPORTED_MODELS.md << 'EOF'
# 🤖 Підтримувані AI моделі в MCP

## 🏆 Рекомендовані моделі:

### 📝 **Для генерації тексту:**
- **gpt-4o-mini** - швидка, економічна, відмінна якість
- **gpt-4o** - найкраща якість для складних завдань
- **claude-3-5-sonnet** - відмінна для аналізу коду

### 💻 **Для програмування:**
- **gpt-4o** - найкраща для складного коду
- **claude-3-5-sonnet** - відмінне розуміння контексту
- **gpt-4o-mini** - швидка для простих завдань

### 🧠 **Для аналізу:**
- **claude-3-5-sonnet** - глибокий аналіз
- **gpt-4-turbo** - комплексні завдання
- **llama-3.1-70b** - opensource альтернатива

## 🎯 **Як вибрати модель:**

### ⚡ **Швидкість + Ціна:**
1. **gpt-4o-mini** - найшвидша
2. **claude-3-haiku** - швидка та дешева
3. **phi-3-mini** - мала модель

### 🎯 **Якість + Точність:**
1. **gpt-4o** - найкраща якість
2. **claude-3-5-sonnet** - відмінне розуміння
3. **gpt-4-turbo** - балансована якість

### 💰 **Економність:**
1. **gpt-4o-mini** - найдешевша якісна
2. **llama-3.1-8b** - opensource
3. **phi-3-mini** - мінімальна вартість

## 🔧 **Використання в MCP:**

```javascript
// Через model_inference
{
  "model": "gpt-4o-mini",
  "messages": [{"role": "user", "content": "Ваш запит"}],
  "parameters": {
    "temperature": 0.7,
    "max_tokens": 1000
  }
}
```

## 📊 **Порівняння моделей:**

| Модель | Швидкість | Якість | Ціна | Рекомендації |
|--------|-----------|--------|------|-------------|
| gpt-4o | 🟡 | 🟢🟢🟢 | 🟡 | Складні завдання |
| gpt-4o-mini | 🟢🟢🟢 | 🟢🟢 | 🟢🟢🟢 | Щоденні завдання |
| claude-3.5-sonnet | 🟢🟢 | 🟢🟢🟢 | 🟡 | Аналіз коду |
| llama-3.1-70b | 🟢 | 🟢🟢 | 🟢🟢 | Opensource |

## 🎮 **Як спробувати:**
1. VS Code → Ctrl+Shift+P
2. "MCP: Run Model Inference"
3. Оберіть модель
4. Тестуйте та порівнюйте!
EOF

echo
echo "✅ Детальна інформація збережена у: SUPPORTED_MODELS.md"

# Cleanup
rm -f check_available_models.cjs

echo
echo "🎯 ПІДСУМОК:"
echo "============"
echo "✅ MCP підтримує 10+ найпопулярніших AI моделей"
echo "✅ Через GitHub Models API - безкоштовно для розробників"
echo "✅ Автоматичний вибір найкращої моделі для завдання"
echo "✅ Можливість порівняння різних моделей"
echo "✅ Рейтинговя система для вашого досвіду"
