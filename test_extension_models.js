#!/usr/bin/env node

/**
 * Тест доступності моделей в розширенні Copilot MCP Enhanced
 */

const fs = require('fs');
const path = require('path');

// Читання конфігурації з package.json
const packagePath = path.join(__dirname, 'copilot-mcp-extension', 'package.json');
const packageData = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

const aiModels = packageData.contributes.configuration.properties['copilot-mcp.aiModels'].default;
const embeddingModels = packageData.contributes.configuration.properties['copilot-mcp.embeddingModels'].default;
const agents = packageData.contributes.configuration.properties['copilot-mcp.agents'].default;

console.log('🤖 === COPILOT MCP ENHANCED v' + packageData.version + ' ===');
console.log('📋 Оновлення: ' + packageData.description);
console.log('');

console.log('💬 === ДОСТУПНІ AI МОДЕЛІ ===');
console.log(`Всього моделей: ${Object.keys(aiModels).length}`);
console.log('');

// Групування моделей за провайдерами
const modelsByProvider = {};
Object.entries(aiModels).forEach(([key, model]) => {
  const provider = model.provider || 'unknown';
  if (!modelsByProvider[provider]) {
    modelsByProvider[provider] = [];
  }
  modelsByProvider[provider].push({
    key,
    name: model.name,
    model: model.model,
    maxTokens: model.maxTokens,
    enabled: model.enabled
  });
});

Object.entries(modelsByProvider).forEach(([provider, models]) => {
  console.log(`\n🏢 ${provider.toUpperCase()} (${models.length} моделей):`);
  models.forEach(model => {
    const status = model.enabled ? '✅' : '❌';
    console.log(`  ${status} ${model.name}`);
    console.log(`      Model: ${model.model}`);
    console.log(`      Max tokens: ${model.maxTokens}`);
  });
});

console.log('\n📊 === EMBEDDING МОДЕЛІ ===');
console.log(`Всього embedding моделей: ${Object.keys(embeddingModels).length}`);
Object.entries(embeddingModels).forEach(([key, model]) => {
  const status = model.enabled ? '✅' : '❌';
  console.log(`  ${status} ${model.name}`);
  console.log(`      Model: ${model.model}`);
  console.log(`      Dimensions: ${model.dimensions}`);
});

console.log('\n🤖 === ДОСТУПНІ АГЕНТИ ===');
console.log(`Всього агентів: ${Object.keys(agents).length}`);
Object.entries(agents).forEach(([key, agent]) => {
  const status = agent.enabled ? '✅' : '❌';
  console.log(`  ${status} ${agent.name}`);
  console.log(`      Model: ${agent.model}`);
  console.log(`      Temperature: ${agent.temperature}`);
});

console.log('\n🎯 === ПІДСУМОК ===');
console.log(`📈 AI моделі: ${Object.keys(aiModels).length}`);
console.log(`📊 Embedding моделі: ${Object.keys(embeddingModels).length}`);
console.log(`🤖 Агенти: ${Object.keys(agents).length}`);
console.log(`📦 Всього можливостей: ${Object.keys(aiModels).length + Object.keys(embeddingModels).length + Object.keys(agents).length}`);

console.log('\n✨ Розширення готове до використання!');
console.log('💡 Використовуйте команди:');
console.log('   - Ctrl+Shift+P → "Copilot MCP: Select AI Model"');
console.log('   - Ctrl+Shift+P → "Copilot MCP: Select Agent"');
console.log('   - @mcp-enhanced в чаті');
