const { execSync } = require('child_process');

console.log('🎯 Фінальний тест інтеграції Copilot MCP Enhanced\n');

// Перевірка всіх компонентів
const checks = [
    {
        name: 'MCP Enhanced розширення',
        test: () => execSync('code --list-extensions | grep mcp-enhanced', {encoding: 'utf8'}).trim(),
        expected: 'mcp-enhanced.copilot-mcp-enhanced'
    },
    {
        name: 'GitHub токен',
        test: () => {
            const token = execSync('source /workspaces/codespaces-models/.env && echo $GITHUB_TOKEN', {encoding: 'utf8', shell: '/bin/bash'}).trim();
            return token.length > 10 ? 'встановлений' : 'відсутній';
        },
        expected: 'встановлений'
    },
    {
        name: 'GitHub Models API',
        test: () => {
            try {
                const count = execSync('source /workspaces/codespaces-models/.env && curl -s -H "Authorization: Bearer $GITHUB_TOKEN" https://models.inference.ai.azure.com/models | jq ". | length"', {encoding: 'utf8', shell: '/bin/bash'}).trim();
                return `${count} моделей`;
            } catch (e) {
                return 'недоступний';
            }
        },
        expected: '24 моделей'
    }
];

checks.forEach(check => {
    try {
        const result = check.test();
        const status = result === check.expected ? '✅' : '⚠️';
        console.log(`${status} ${check.name}: ${result}`);
    } catch (error) {
        console.log(`❌ ${check.name}: помилка`);
    }
});

console.log('\n🚀 Наступні кроки:');
console.log('1. Перезавантажте VS Code: Ctrl+Shift+P → "Developer: Reload Window"');
console.log('2. Відкрийте Copilot Chat: Ctrl+Shift+I');
console.log('3. Спробуйте: @mcp-enhanced або @github-models');
console.log('4. Або Command Palette: "Copilot MCP: Select AI Model"');

console.log('\n✅ Готово до використання!');
