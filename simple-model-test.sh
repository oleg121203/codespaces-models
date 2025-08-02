#!/bin/bash

echo "🧪 ПРОСТИЙ ТЕСТ ОДНІЄЇ МОДЕЛІ"
echo "============================"

cd /workspaces/codespaces-models/models-mcp-server

# Створимо простий тест
cat > simple_model_test.cjs << 'EOF'
const { spawn } = require('child_process');

console.log('🧪 Тестуємо модель gpt-4o-mini...\n');

const child = spawn('./models-mcp-server', ['stdio', '--toolsets', 'models,rating'], 
  { stdio: ['pipe', 'pipe', 'pipe'] });

let responseCount = 0;

child.stdout.on('data', (data) => {
  const output = data.toString().trim();
  console.log('📨 Відповідь сервера:', output);
  
  if (output.includes('"jsonrpc"')) {
    try {
      const response = JSON.parse(output);
      responseCount++;
      
      if (response.id === 1) {
        console.log('✅ Ініціалізація успішна');
        
        // Запитуємо список інструментів
        setTimeout(() => {
          const listTools = JSON.stringify({
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/list",
            "params": {}
          }) + '\n';
          
          child.stdin.write(listTools);
          console.log('📨 Запитуємо список інструментів...');
        }, 500);
        
      } else if (response.id === 2) {
        console.log('✅ Отримано список інструментів');
        console.log('🔧 Доступні інструменти:', response.result?.tools?.map(t => t.name) || []);
        
        // Тестуємо модель
        setTimeout(() => {
          const testModel = JSON.stringify({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {
              "name": "model_inference",
              "arguments": {
                "model": "gpt-4o-mini",
                "messages": [
                  {
                    "role": "user",
                    "content": "Hello! Please say just 'Hi there!'"
                  }
                ],
                "parameters": {
                  "max_tokens": 10,
                  "temperature": 0.1
                }
              }
            }
          }) + '\n';
          
          child.stdin.write(testModel);
          console.log('🚀 Тестуємо модель gpt-4o-mini...');
        }, 500);
        
      } else if (response.id === 3) {
        console.log('🎉 РЕЗУЛЬТАТ ТЕСТУВАННЯ МОДЕЛІ:');
        console.log('================================');
        
        if (response.result && response.result.content) {
          const content = response.result.content[0]?.text || 'Немає контенту';
          console.log('✅ Модель ПРАЦЮЄ!');
          console.log('📝 Відповідь моделі:', content);
        } else if (response.error) {
          console.log('❌ Помилка:', response.error.message);
        } else {
          console.log('⚠️  Незрозуміла відповідь:', JSON.stringify(response, null, 2));
        }
        
        // Завершити через 1 секунду
        setTimeout(() => {
          console.log('\n✅ Тест завершено!');
          child.kill();
        }, 1000);
      }
    } catch (e) {
      console.log('❌ Помилка парсингу JSON:', e.message);
    }
  }
});

child.stderr.on('data', (data) => {
  const stderr = data.toString().trim();
  console.log('📟 Server log:', stderr);
});

child.on('close', (code) => {
  console.log(`\n🏁 Процес завершено з кодом: ${code}`);
  process.exit(0);
});

// Ініціалізація
setTimeout(() => {
  const init = JSON.stringify({
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {"tools": {}},
      "clientInfo": {"name": "simple-tester", "version": "1.0"}
    }
  }) + '\n';
  
  child.stdin.write(init);
  console.log('📨 Ініціалізуємо MCP...');
}, 100);

// Таймаут для завершення
setTimeout(() => {
  console.log('\n⏰ Таймаут! Завершуємо тест...');
  child.kill();
}, 15000);
EOF

echo "🚀 Запускаю простий тест однієї моделі..."
node simple_model_test.cjs

# Cleanup
rm -f simple_model_test.cjs

echo
echo "🔍 ДОДАТКОВА ДІАГНОСТИКА:"
echo "========================"
echo "📊 Кількість доступних моделей в GitHub API: $(curl -s -H "Authorization: Bearer $GITHUB_TOKEN" "https://models.inference.ai.azure.com/models" | jq '. | length')"
echo "🔧 Статус GITHUB_TOKEN: $([ -n "$GITHUB_TOKEN" ] && echo "✅ Встановлений" || echo "❌ Відсутній")"
