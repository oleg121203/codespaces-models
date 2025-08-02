#!/bin/bash

echo "🔍 ТЕСТ З ПРАВИЛЬНИМИ НАЗВАМИ МОДЕЛЕЙ"
echo "===================================="

cd /workspaces/codespaces-models/models-mcp-server

# Створимо тест з правильними назвами моделей з GitHub API
cat > test_correct_models.cjs << 'EOF'
const { spawn } = require('child_process');

console.log('🚀 Тестування з правильними назвами моделей GitHub API...\n');

const child = spawn('/workspaces/codespaces-models/models-mcp-server/models-mcp-server', 
  ['stdio', '--toolsets', 'models,rating'], 
  { stdio: ['pipe', 'pipe', 'pipe'] });

let allResponses = [];

// Реальні назви моделей з GitHub API (короткі назви)
const actualModels = [
  // OpenAI моделі (як в API)
  'gpt-4o',
  'gpt-4o-mini',
  
  // Meta Llama моделі
  'Meta-Llama-3-70B-Instruct',
  'Meta-Llama-3-8B-Instruct', 
  'Meta-Llama-3.1-405B-Instruct',
  'Meta-Llama-3.1-70B-Instruct',
  'Meta-Llama-3.1-8B-Instruct',
  
  // Microsoft Phi моделі
  'Phi-3-medium-128k-instruct',
  'Phi-3-medium-4k-instruct',
  'Phi-3-mini-128k-instruct',
  'Phi-3-mini-4k-instruct',
  'Phi-3-small-128k-instruct',
  'Phi-3-small-8k-instruct',
  'Phi-3.5-mini-instruct',
  
  // Mistral моделі
  'Mistral-large-2407',
  'Mistral-Nemo',
  'Mistral-small',
  
  // Cohere моделі
  'Cohere-embed-v3-english',
  'Cohere-embed-v3-multilingual',
  
  // AI21 моделі
  'AI21-Jamba-Instruct',
  
  // OpenAI Embeddings
  'text-embedding-3-large',
  'text-embedding-3-small'
];

child.stdout.on('data', (data) => {
  const output = data.toString().trim();
  if (output.includes('"jsonrpc"')) {
    try {
      const response = JSON.parse(output);
      allResponses.push(response);
      console.log(`📨 Отримано відповідь ID: ${response.id}`);
    } catch (e) {
      // Ignore parse errors
    }
  }
});

child.stderr.on('data', (data) => {
  const stderr = data.toString().trim();
  if (stderr && !stderr.includes('Models MCP Server running')) {
    console.log('🔧 Server info:', stderr);
  }
});

let currentId = 1;
let testIndex = 0;

function testNextModel() {
  if (testIndex >= actualModels.length) {
    // Завершити тестування через 2 секунди
    setTimeout(() => child.kill(), 2000);
    return;
  }

  const model = actualModels[testIndex];
  console.log(`\n🧪 Тестую модель ${testIndex + 1}/${actualModels.length}: ${model}`);
  
  const testRequest = JSON.stringify({
    "jsonrpc": "2.0",
    "id": currentId++,
    "method": "tools/call",
    "params": {
      "name": "model_inference",
      "arguments": {
        "model": model,
        "messages": [
          {
            "role": "user",
            "content": "Hello! What model are you? Please respond in one sentence."
          }
        ],
        "parameters": {
          "max_tokens": 50,
          "temperature": 0.1
        }
      }
    }
  }) + '\n';
  
  child.stdin.write(testRequest);
  testIndex++;
  
  // Наступна модель через 3 секунди (даємо більше часу)
  setTimeout(testNextModel, 3000);
}

child.on('close', () => {
  console.log('\n📊 ДЕТАЛЬНІ РЕЗУЛЬТАТИ:');
  console.log('========================\n');
  
  let workingModels = [];
  let failedModels = [];
  
  allResponses.forEach((response) => {
    console.log(`\n🔍 Аналізую відповідь ID ${response.id}:`);
    
    if (response.result && response.result.content) {
      const content = response.result.content[0]?.text || '';
      if (content.length > 0 && !content.includes('error')) {
        const requestId = response.id;
        const modelIndex = requestId - 4; // Перші 3 ID - init, tools, list_models
        if (modelIndex >= 0 && modelIndex < actualModels.length) {
          const model = actualModels[modelIndex];
          workingModels.push({
            model: model,
            response: content.substring(0, 150) + (content.length > 150 ? '...' : '')
          });
          console.log(`  ✅ ${model}: SUCCESS`);
          console.log(`  📝 Відповідь: ${content.substring(0, 100)}...`);
        }
      } else {
        console.log(`  ❌ Порожня або з помилкою: ${content.substring(0, 100)}`);
      }
    } else if (response.error) {
      const requestId = response.id;
      const modelIndex = requestId - 4;
      if (modelIndex >= 0 && modelIndex < actualModels.length) {
        const model = actualModels[modelIndex];
        failedModels.push({
          model: model,
          error: response.error.message || JSON.stringify(response.error)
        });
        console.log(`  ❌ ${model}: ${response.error.message}`);
      }
    }
  });
  
  console.log('\n✅ УСПІШНО ПРАЦЮЮЧІ МОДЕЛІ:');
  console.log('============================');
  workingModels.forEach((item, index) => {
    console.log(`${index + 1}. 🟢 ${item.model}`);
    console.log(`   📝 Відповідь: ${item.response}\n`);
  });
  
  console.log('\n❌ НЕДОСТУПНІ АБО З ПОМИЛКАМИ:');
  console.log('===============================');
  failedModels.forEach((item, index) => {
    console.log(`${index + 1}. 🔴 ${item.model}`);
    console.log(`   ❌ Помилка: ${item.error}\n`);
  });
  
  console.log('\n📈 ФІНАЛЬНА СТАТИСТИКА:');
  console.log('========================');
  console.log(`🟢 Працюючих моделей: ${workingModels.length}`);
  console.log(`🔴 Недоступних моделей: ${failedModels.length}`);
  console.log(`📊 Всього протестовано: ${actualModels.length}`);
  console.log(`📋 Успішність: ${Math.round((workingModels.length / actualModels.length) * 100)}%`);
  
  // Створити детальний звіт
  const report = {
    timestamp: new Date().toISOString(),
    working: workingModels,
    failed: failedModels,
    total: actualModels.length,
    successRate: Math.round((workingModels.length / actualModels.length) * 100),
    testedModels: actualModels,
    notes: "Тест з правильними назвами моделей GitHub API"
  };
  
  require('fs').writeFileSync('/workspaces/codespaces-models/CORRECT_MODEL_TEST_RESULTS.json', 
    JSON.stringify(report, null, 2));
  
  console.log('\n💾 Детальні результати збережено у: CORRECT_MODEL_TEST_RESULTS.json');
  
  if (workingModels.length > 0) {
    console.log('\n🎉 ЗНАЙДЕНО ПРАЦЮЮЧІ МОДЕЛІ!');
    console.log('Рекомендовані для використання:');
    workingModels.slice(0, 5).forEach((item, i) => {
      console.log(`  ${i+1}. ${item.model}`);
    });
  } else {
    console.log('\n⚠️  ЖОДНА МОДЕЛЬ НЕ ПРАЦЮЄ');
    console.log('Можливі причини:');
    console.log('• Проблеми з GITHUB_TOKEN');
    console.log('• Некоректний MCP сервер');
    console.log('• Обмеження доступу до GitHub Models');
  }
});

// Ініціалізація MCP
setTimeout(() => {
  const init = JSON.stringify({
    "jsonrpc": "2.0",
    "id": currentId++,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {"tools": {}},
      "clientInfo": {"name": "correct-model-tester", "version": "1.0"}
    }
  }) + '\n';
  
  child.stdin.write(init);
  console.log('📨 Ініціалізація MCP...');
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
  console.log('📨 Отримання списку інструментів...');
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
  console.log('📨 Запит списку доступних моделей...');
}, 2000);

// Почати тестування моделей
setTimeout(() => {
  console.log('\n🧪 ПОЧАТОК ТЕСТУВАННЯ З ПРАВИЛЬНИМИ НАЗВАМИ:');
  console.log('===========================================');
  testNextModel();
}, 4000);
EOF

echo "🚀 Запускаю тест з правильними назвами моделей GitHub API..."
echo "   (Це займе близько 2-3 хвилин)"
echo

node test_correct_models.cjs

echo
echo "📋 АНАЛІЗ ПРИЧИН МАЛОЇ КІЛЬКОСТІ МОДЕЛЕЙ:"
echo "========================================="

echo "🔍 Перевіряю токен доступу..."
if [ -z "$GITHUB_TOKEN" ]; then
  echo "❌ GITHUB_TOKEN не встановлений!"
else
  echo "✅ GITHUB_TOKEN присутній"
  echo "   Довжина: ${#GITHUB_TOKEN} символів"
fi

echo
echo "🔍 Перевіряю права доступу до GitHub Models API..."
curl -s -H "Authorization: Bearer $GITHUB_TOKEN" \
  "https://models.inference.ai.azure.com/models" | \
  jq -r '.[] | .name' | head -10

# Cleanup
rm -f test_correct_models.cjs

echo
echo "🎯 ВИСНОВКИ ПРО ДОСТУПНІСТЬ МОДЕЛЕЙ:"
echo "===================================="
echo "1. GitHub Models API має обмежений набір моделей"
echo "2. Доступні переважно: OpenAI, Meta Llama, Microsoft Phi, Mistral"
echo "3. Багато популярних моделей (Claude, Gemini) НЕ доступні"
echo "4. Використовуйте правильні назви моделей з офіційного API"
echo
echo "📝 Детальні результати у файлі: CORRECT_MODEL_TEST_RESULTS.json"
