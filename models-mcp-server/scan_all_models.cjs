const { spawn } = require('child_process');

console.log('🚀 Сканування всіх доступних AI моделей...\n');

const child = spawn('/workspaces/codespaces-models/models-mcp-server/models-mcp-server', 
  ['stdio', '--toolsets', 'models,rating'], 
  { stdio: ['pipe', 'pipe', 'pipe'] });

let allResponses = [];
let testResults = [];

// Список моделей для тестування (відомі GitHub Models)
const modelsToTest = [
  // OpenAI GPT моделі
  'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo',
  
  // Anthropic Claude моделі
  'claude-3-5-sonnet', 'claude-3-sonnet', 'claude-3-haiku', 'claude-3-opus',
  
  // Meta Llama моделі
  'llama-3.1-405b', 'llama-3.1-70b', 'llama-3.1-8b', 'llama-3-70b', 'llama-3-8b',
  'llama-2-70b', 'llama-2-13b', 'llama-2-7b',
  
  // Microsoft Phi моделі
  'phi-3-5-mini', 'phi-3-medium', 'phi-3-mini', 'phi-3-small',
  
  // Mistral AI моделі
  'mistral-large', 'mistral-7b', 'mistral-nemo', 'mixtral-8x7b', 'mixtral-8x22b',
  
  // Cohere моделі
  'cohere-command-r', 'cohere-command-r-plus', 'cohere-embed',
  
  // Google/DeepMind моделі
  'gemma-2-27b', 'gemma-2-9b', 'gemma-2-2b', 'gemma-7b',
  
  // Додаткові моделі
  'deepseek-coder', 'codellama-70b', 'codellama-34b', 'codellama-13b', 'codellama-7b'
];

child.stdout.on('data', (data) => {
  const output = data.toString().trim();
  if (output.includes('"jsonrpc"')) {
    try {
      const response = JSON.parse(output);
      allResponses.push(response);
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
  if (testIndex >= modelsToTest.length) {
    // Завершити тестування
    setTimeout(() => child.kill(), 1000);
    return;
  }

  const model = modelsToTest[testIndex];
  console.log(`🧪 Тестую модель ${testIndex + 1}/${modelsToTest.length}: ${model}`);
  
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
            "content": "Hello! What model are you?"
          }
        ],
        "parameters": {
          "max_tokens": 30,
          "temperature": 0.1
        }
      }
    }
  }) + '\n';
  
  child.stdin.write(testRequest);
  testIndex++;
  
  // Наступна модель через 2 секунди
  setTimeout(testNextModel, 2000);
}

child.on('close', () => {
  console.log('\n📊 РЕЗУЛЬТАТИ СКАНУВАННЯ:');
  console.log('========================\n');
  
  let workingModels = [];
  let failedModels = [];
  
  allResponses.forEach((response) => {
    if (response.result && response.result.content) {
      // Знайти яка модель відповіла
      const content = response.result.content[0]?.text || '';
      if (content.length > 0) {
        // Спробувати визначити модель з ID або попереднього запиту
        const requestId = response.id;
        const modelIndex = requestId - 4; // Перші 3 ID - init, tools, list_models
        if (modelIndex >= 0 && modelIndex < modelsToTest.length) {
          const model = modelsToTest[modelIndex];
          workingModels.push({
            model: model,
            response: content.substring(0, 100) + '...'
          });
        }
      }
    } else if (response.error) {
      const requestId = response.id;
      const modelIndex = requestId - 4;
      if (modelIndex >= 0 && modelIndex < modelsToTest.length) {
        const model = modelsToTest[modelIndex];
        failedModels.push({
          model: model,
          error: response.error.message
        });
      }
    }
  });
  
  console.log('✅ ПРАЦЮЮЧІ МОДЕЛІ:');
  console.log('==================');
  workingModels.forEach((item, index) => {
    console.log(`${index + 1}. ${item.model}`);
    console.log(`   Відповідь: ${item.response}\n`);
  });
  
  console.log('❌ НЕДОСТУПНІ МОДЕЛІ:');
  console.log('====================');
  failedModels.forEach((item, index) => {
    console.log(`${index + 1}. ${item.model}`);
    console.log(`   Помилка: ${item.error}\n`);
  });
  
  console.log('📈 СТАТИСТИКА:');
  console.log('==============');
  console.log(`🟢 Працюючих моделей: ${workingModels.length}`);
  console.log(`🔴 Недоступних моделей: ${failedModels.length}`);
  console.log(`📊 Всього протестовано: ${modelsToTest.length}`);
  console.log(`📋 Успішність: ${Math.round((workingModels.length / modelsToTest.length) * 100)}%`);
  
  // Створити звіт
  const report = {
    working: workingModels,
    failed: failedModels,
    total: modelsToTest.length,
    successRate: Math.round((workingModels.length / modelsToTest.length) * 100)
  };
  
  require('fs').writeFileSync('/workspaces/codespaces-models/MODEL_SCAN_RESULTS.json', 
    JSON.stringify(report, null, 2));
  
  console.log('\n💾 Детальні результати збережено у: MODEL_SCAN_RESULTS.json');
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
      "clientInfo": {"name": "model-scanner", "version": "1.0"}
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

// Спроба list_models
setTimeout(() => {
  const listModels = JSON.stringify({
    "jsonrpc": "2.0",
    "id": currentId++,
    "method": "tools/call",
    "params": {
      "name": "list_models",
      "arguments": {
        "provider": "github"
      }
    }
  }) + '\n';
  
  child.stdin.write(listModels);
  console.log('📨 Запит списку всіх моделей...');
}, 2000);

// Почати тестування моделей
setTimeout(() => {
  console.log('\n🧪 ПОЧАТОК МАСОВОГО ТЕСТУВАННЯ МОДЕЛЕЙ:');
  console.log('=======================================');
  testNextModel();
}, 3000);
