const fs = require('fs');
const path = require('path');

// Перевірка package.json
const packagePath = path.join(__dirname, 'package.json');
const packageData = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

console.log('🔍 Перевірка команд розширення:\n');

// Перевірка команд
const commands = packageData.contributes?.commands || [];
const requiredCommands = [
    {
        command: 'copilot-mcp.selectModel',
        title: 'Copilot MCP: Select AI Model',
        category: 'Copilot MCP',
        icon: '$(symbol-misc)'
    },
    {
        command: 'copilot-mcp.activateChat',
        title: 'Copilot MCP: Activate Enhanced Chat',
        category: 'Copilot MCP',
        icon: '$(comment-discussion)'
    },
    {
        command: 'copilot-mcp.configure',
        title: 'Copilot MCP: Configure Extension',
        category: 'Copilot MCP',
        icon: '$(gear)'
    }
];

// Проверяем каждую требуемую команду
requiredCommands.forEach(reqCmd => {
    const existingCommand = commands.find(cmd => cmd.command === reqCmd.command);

    if (existingCommand) {
        console.log(`✅ Команда ${reqCmd.command} знайдена:`, existingCommand.title);
    } else {
        console.log(`❌ Команда ${reqCmd.command} НЕ знайдена!`);
        
        console.log('\n💡 Створення команди...');
        if (!packageData.contributes) {
            packageData.contributes = {};
        }
        if (!packageData.contributes.commands) {
            packageData.contributes.commands = [];
        }
        
        packageData.contributes.commands.push(reqCmd);
        
        fs.writeFileSync(packagePath, JSON.stringify(packageData, null, 2));
        console.log(`✅ Команду ${reqCmd.command} додано!`);
    }
});


// Виведення всіх команд
console.log('\n📋 Всі доступні команди:');
commands.forEach(cmd => {
    console.log(`   - ${cmd.command}: ${cmd.title}`);
});
