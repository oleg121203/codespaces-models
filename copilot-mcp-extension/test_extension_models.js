#!/usr/bin/env node

/**
 * Тестовий скрипт для перевірки конфігурації моделей у розширенні
 */

const fs = require('fs');
const path = require('path');

// Читаємо package.json
const packagePath = path.join(__dirname, 'package.json');
if (!fs.existsSync(packagePath)) {
    console.error('❌ package.json не знайдено!');
    process.exit(1);
}

const packageData = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

console.log('🔍 Аналіз конфігурації Copilot MCP Enhanced\n');

// Перевіряємо основну інформацію
console.log(`📦 Назва: ${packageData.displayName}`);
console.log(`🔢 Версія: ${packageData.version}`);
console.log(`📝 Опис: ${packageData.description}\n`);

// Аналізуємо AI моделі
const aiModels = packageData.contributes?.configuration?.properties?.['copilot-mcp.aiModels']?.default;

if (aiModels) {
    console.log('🤖 Конфігурація AI моделей:');
    
    const modelCategories = {
        openai: [],
        meta: [],
        microsoft: [],
        mistral: [],
        ai21: [],
        cohere: []
    };
    
    let totalModels = 0;
    
    Object.keys(aiModels).forEach(modelKey => {
        const model = aiModels[modelKey];
        if (model.provider) {
            const provider = model.provider;
            const name = model.name || modelKey;
            const modelId = model.model || 'N/A';
            
            if (provider === 'github') {
                // Визначаємо провайдера за назвою моделі
                if (modelId.includes('gpt')) {
                    modelCategories.openai.push({ key: modelKey, name, model: modelId });
                } else if (modelId.includes('Meta-Llama')) {
                    modelCategories.meta.push({ key: modelKey, name, model: modelId });
                } else if (modelId.includes('Phi')) {
                    modelCategories.microsoft.push({ key: modelKey, name, model: modelId });
                } else if (modelId.includes('Mistral')) {
                    modelCategories.mistral.push({ key: modelKey, name, model: modelId });
                } else if (modelId.includes('AI21') || modelId.includes('Jamba')) {
                    modelCategories.ai21.push({ key: modelKey, name, model: modelId });
                } else if (modelId.includes('Cohere')) {
                    modelCategories.cohere.push({ key: modelKey, name, model: modelId });
                }
            }
            totalModels++;
        }
    });
    
    console.log(`\n📊 Всього моделей: ${totalModels}\n`);
    
    // Виводимо по категоріях
    Object.entries(modelCategories).forEach(([category, models]) => {
        if (models.length > 0) {
            console.log(`\n${getCategoryIcon(category)} ${getCategoryName(category)} (${models.length} моделей):`);
            models.forEach(model => {
                console.log(`   ✅ ${model.name} → ${model.model}`);
            });
        }
    });
} else {
    console.log('❌ AI моделі не знайдені в конфігурації!');
}

// Перевіряємо embedding моделі
const embeddingModels = packageData.contributes?.configuration?.properties?.['copilot-mcp.embeddingModels']?.default;

if (embeddingModels) {
    console.log(`\n📊 Embedding моделі (${Object.keys(embeddingModels).length}):`);
    Object.keys(embeddingModels).forEach(modelKey => {
        const model = embeddingModels[modelKey];
        const name = model.name || modelKey;
        const modelId = model.model || 'N/A';
        console.log(`   📈 ${name} → ${modelId}`);
    });
}

// Перевіряємо команди
const commands = packageData.contributes?.commands;
if (commands) {
    console.log(`\n⚡ Команди (${commands.length}):`);
    commands.forEach(cmd => {
        if (cmd.command.includes('model') || cmd.command.includes('embedding')) {
            console.log(`   🔧 ${cmd.title} (${cmd.command})`);
        }
    });
}

// Перевіряємо view containers
const viewsContainers = packageData.contributes?.viewsContainers;
if (viewsContainers) {
    console.log('\n👁️ View Containers:');
    Object.entries(viewsContainers).forEach(([location, containers]) => {
        containers.forEach(container => {
            console.log(`   📁 ${container.title} (${container.id})`);
        });
    });
}

console.log('\n✅ Аналіз завершено!');

function getCategoryIcon(category) {
    const icons = {
        openai: '🟢',
        meta: '🦙', 
        microsoft: '🔷',
        mistral: '🌊',
        ai21: '🧠',
        cohere: '🎯'
    };
    return icons[category] || '🤖';
}

function getCategoryName(category) {
    const names = {
        openai: 'OpenAI Models',
        meta: 'Meta Llama Models',
        microsoft: 'Microsoft Phi Models', 
        mistral: 'Mistral Models',
        ai21: 'AI21 Models',
        cohere: 'Cohere Models'
    };
    return names[category] || category.toUpperCase();
}
