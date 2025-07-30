const vscode = require('vscode');

/**
 * Тестування команди вибору моделі MCP
 */
async function testSelectModel() {
    console.log('🚀 Запуск тесту команди вибору моделі...');
    
    try {
        // Активація команди вибору моделі
        await vscode.commands.executeCommand('copilot-mcp.selectModel');
        console.log('✅ Команда copilot-mcp.selectModel виконана успішно');
        
        // Тут ми не можемо перевірити результат, оскільки вибір моделі відбувається через UI
        console.log('📝 Перевірте, чи з\'явилося вікно вибору моделі');
    } catch (error) {
        console.error('❌ Помилка виконання команди:', error.message);
    }
}

// Необхідно запускати скрипт як розширення VS Code
module.exports = {
    activate: function(context) {
        console.log('🔌 Тестування MCP активовано!');
        testSelectModel();
    }
};
