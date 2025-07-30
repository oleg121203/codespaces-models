#!/usr/bin/env node

const { spawn } = require('child_process');

async function testChatIntegration() {
    console.log('🗨️ Тестирование интеграции чата...');
    
    // Тестируем команды через VS Code
    const commands = [
        'copilot-mcp.selectModel',
        'workbench.panel.chat.view.copilot.focus'
    ];
    
    for (const command of commands) {
        console.log(`🎯 Выполняем команду: ${command}`);
        
        try {
            const process = spawn('code', ['--new-window', `--command=${command}`], {
                stdio: 'inherit',
                timeout: 5000
            });
            
            await new Promise((resolve) => {
                process.on('exit', (code) => {
                    console.log(`✅ Команда ${command} завершена с кодом: ${code}`);
                    resolve();
                });
            });
            
        } catch (error) {
            console.error(`❌ Ошибка выполнения команды ${command}:`, error);
        }
    }
    
    console.log('\n📝 Инструкции для тестирования:');
    console.log('1. Откройте VS Code');
    console.log('2. Нажмите Ctrl+Shift+P');
    console.log('3. Выполните команду "Copilot MCP: Select Model"');
    console.log('4. Выберите модель из списка');
    console.log('5. Откройте чат (View > Chat)');
    console.log('6. Попробуйте написать: @mcp привет');
    console.log('7. Проверьте, что бот отвечает');
}

testChatIntegration().catch(console.error);
