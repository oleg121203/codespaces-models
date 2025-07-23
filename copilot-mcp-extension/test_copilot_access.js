#!/usr/bin/env node

/**
 * Тест прямого доступу до моделей Copilot MCP
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Тестування доступу до Copilot MCP моделей\n');

// Перевірка встановлених розширень
console.log('📦 Встановлені Copilot розширення:');
try {
    const extensions = execSync('code --list-extensions | grep copilot', { encoding: 'utf8' });
    extensions.split('\n').filter(ext => ext.trim()).forEach(ext => {
        console.log(`   ✅ ${ext}`);
    });
} catch (error) {
    console.log('   ❌ Помилка отримання списку розширень');
}

// Перевірка конфігурації VS Code
console.log('\n⚙️ Перевірка конфігурації VS Code:');
const settingsPath = '/workspaces/codespaces-models/.vscode/settings.json';
if (fs.existsSync(settingsPath)) {
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    
    console.log(`   🔄 Intercept Mode: ${settings['copilot-mcp.interceptMode'] || 'не встановлено'}`);
    console.log(`   🚫 GitHub Copilot: ${settings['github.copilot.enable'] === false ? 'вимкнено' : 'увімкнено'}`);
    
    if (settings['copilot-mcp.mcpServers']) {
        console.log('   🖥️ MCP Сервери:');
        Object.entries(settings['copilot-mcp.mcpServers']).forEach(([name, config]) => {
            console.log(`      - ${name}: ${config.enabled ? '✅ увімкнено' : '❌ вимкнено'}`);
        });
    }
    
    if (settings['copilot-mcp.aiModels']) {
        const modelCount = Object.keys(settings['copilot-mcp.aiModels']).length;
        console.log(`   🤖 AI Моделі у settings: ${modelCount}`);
    }
} else {
    console.log('   ❌ Файл settings.json не знайдено');
}

// Перевірка GitHub токена
console.log('\n🔑 Перевірка GitHub токена:');
try {
    const tokenCheck = execSync('echo $GITHUB_TOKEN | wc -c', { encoding: 'utf8' });
    const tokenLength = parseInt(tokenCheck.trim()) - 1; // -1 for newline
    if (tokenLength > 10) {
        console.log(`   ✅ Токен встановлено (довжина: ${tokenLength} символів)`);
    } else {
        console.log('   ❌ Токен не встановлено або занадто короткий');
    }
} catch (error) {
    console.log('   ❌ Помилка перевірки токена');
}

// Перевірка доступності GitHub Models API
console.log('\n🌐 Перевірка GitHub Models API:');
try {
    const apiTest = execSync(`curl -s -H "Authorization: Bearer $GITHUB_TOKEN" https://models.inference.ai.azure.com/models | jq '. | length'`, { encoding: 'utf8' });
    const modelCount = parseInt(apiTest.trim());
    if (modelCount > 0) {
        console.log(`   ✅ API доступне (${modelCount} моделей)`);
    } else {
        console.log('   ❌ API недоступне або порожній відповідь');
    }
} catch (error) {
    console.log('   ❌ Помилка доступу до API');
}

// Перевірка MCP сервера
console.log('\n🖥️ Перевірка MCP сервера:');
try {
    // Спробуємо імпортувати модуль
    const moduleCheck = execSync('cd /workspaces/codespaces-models/github-models-mcp-server && python3 -c "import github_models_mcp; print(\\"Module OK\\")"', { encoding: 'utf8' });
    console.log('   ✅ Модуль github_models_mcp доступний');
} catch (error) {
    console.log('   ❌ Модуль github_models_mcp недоступний');
    console.log(`   📝 Помилка: ${error.message.split('\n')[0]}`);
}

// Рекомендації
console.log('\n💡 Рекомендації для активації моделей:');
console.log('   1. Перезавантажте VS Code: Ctrl+Shift+P → "Developer: Reload Window"');
console.log('   2. Відкрийте Command Palette: Ctrl+Shift+P → "Copilot MCP"');
console.log('   3. Спробуйте команду: @mcp-enhanced або @github-models');
console.log('   4. Перевірте панель Copilot MCP у Activity Bar');

console.log('\n✅ Діагностика завершена!');
