#!/bin/bash

echo "🔧 ПОВНА ДІАГНОСТИКА MCP СЕРВЕРА"
echo "==============================="

cd /workspaces/codespaces-models/models-mcp-server

# Створимо детальний діагностичний скрипт
cat > full_mcp_test.cjs << 'EOF'
const { spawn } = require('child_process');

console.log('🔧 ПОВНА ДІАГНОСТИКА MCP СЕРВЕРА\n');

const child = spawn('./models-mcp-server', ['stdio', '--toolsets', 'models,rating'], 
  { stdio: ['pipe', 'pipe', 'pipe'] });

let step = 0;

child.stdout.on('data', (data) => {
  const output = data.toString().trim();
  console.log(`📨 [${step}] Відповідь:`, output);
  
  if (output.includes('"jsonrpc"')) {
    try {
      const response = JSON.parse(output);
      
      if (response.id === 1) {
        console.log('✅ [1] Ініціалізація успішна');
        step = 2;
        
        // Крок 2: Список інструментів
        setTimeout(() => {
          const cmd = JSON.stringify({
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/list",
            "params": {}
          }) + '\n';
          
          child.stdin.write(cmd);
          console.log('📨 [2] Запитуємо інструменти...');
        }, 1000);
        
      } else if (response.id === 2) {
        console.log('✅ [2] Інструменти отримано');
        step = 3;
        
        // Крок 3: Список моделей
        setTimeout(() => {
          const cmd = JSON.stringify({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {
              "name": "list_models",
              "arguments": {}
            }
          }) + '\n';
          
          child.stdin.write(cmd);
          console.log('📨 [3] Запитуємо список моделей...');
        }, 1000);
        
      } else if (response.id === 3) {
        console.log('✅ [3] Відповідь на list_models:');
        console.log(JSON.stringify(response, null, 2));
        step = 4;
        
        // Крок 4: Тест конкретної моделі
        setTimeout(() => {
          const cmd = JSON.stringify({
            "jsonrpc": "2.0",
            "id": 4,
            "method": "tools/call",
            "params": {
              "name": "model_inference",
              "arguments": {
                "model": "gpt-4o-mini",
                "messages": [
                  {
                    "role": "user",
                    "content": "Say 'Hello World' and nothing else."
                  }
                ],
                "parameters": {
                  "max_tokens": 10,
                  "temperature": 0.1
                }
              }
            }
          }) + '\n';
          
          child.stdin.write(cmd);
          console.log('📨 [4] Тестуємо модель gpt-4o-mini...');
        }, 1000);
        
      } else if (response.id === 4) {
        console.log('🎉 [4] РЕЗУЛЬТАТ ТЕСТУВАННЯ МОДЕЛІ:');
        console.log(JSON.stringify(response, null, 2));
        
        setTimeout(() => {
          console.log('\n✅ Діагностика завершена!');
          child.kill();
        }, 1000);
      }
    } catch (e) {
      console.log('❌ Помилка парсингу:', e.message);
    }
  }
});

child.stderr.on('data', (data) => {
  const stderr = data.toString().trim();
  console.log('📟 Server:', stderr);
});

child.on('close', (code) => {
  console.log(`\n🏁 Завершено з кодом: ${code}`);
  process.exit(0);
});

// Крок 1: Ініціалізація
setTimeout(() => {
  const init = JSON.stringify({
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {"tools": {}},
      "clientInfo": {"name": "diagnostic-tester", "version": "1.0"}
    }
  }) + '\n';
  
  child.stdin.write(init);
  console.log('📨 [1] Ініціалізуємо MCP...');
}, 500);

// Таймаут
setTimeout(() => {
  console.log('\n⏰ Таймаут! Завершуємо...');
  child.kill();
}, 20000);
EOF

echo "🚀 Запускаю повну діагностику..."
node full_mcp_test.cjs

echo
echo "🔍 ПЕРЕВІРКА КОНФІГУРАЦІЇ:"
echo "========================="
echo "📁 Робоча директорія: $(pwd)"
echo "🔐 GITHUB_TOKEN: ${GITHUB_TOKEN:0:10}..."
echo "📋 .env файл:"
head -15 .env | grep GITHUB_TOKEN

# Cleanup
rm -f full_mcp_test.cjs
