#!/usr/bin/env node

console.log('🧪 Тестування доступу до Copilot MCP моделей\n');

const { execSync } = require('child_process');
const fs = require('fs');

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

// Перевірка GitHub токена
console.log('\n🔑 Перевірка GitHub токена:');
try {
    const tokenCheck = execSync('echo $GITHUB_TOKEN | wc -c', { encoding: 'utf8' });
    const tokenLength = parseInt(tokenCheck.trim()) - 1;
    if (tokenLength > 10) {
        console.log(`   ✅ Токен встановлено (довжина: ${tokenLength} символів)`);
    } else {
        console.log('   ❌ Токен не встановлено або занадто короткий');
    }
} catch (error) {
    console.log('   ❌ Помилка перевірки токена');
}

console.log('\n✅ Діагностика завершена!');
