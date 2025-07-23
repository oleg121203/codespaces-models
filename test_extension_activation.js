// Простий тест для перевірки активації розширення
console.log('Testing extension activation...');

// Спробуємо викликати команду через VS Code API
const vscode = require('vscode');

async function testExtensionCommands() {
    try {
        // Перевіряємо чи зареєстровані команди
        const allCommands = await vscode.commands.getCommands();
        const mcpCommands = allCommands.filter(cmd => cmd.startsWith('copilot-mcp.'));
        
        console.log('Found MCP commands:', mcpCommands);
        
        if (mcpCommands.length === 0) {
            console.log('❌ No MCP commands found - extension not activated');
        } else {
            console.log(`✅ Found ${mcpCommands.length} MCP commands`);
            
            // Спробуємо викликати основну команду
            try {
                await vscode.commands.executeCommand('copilot-mcp.openEnhancedChat');
                console.log('✅ Successfully executed openEnhancedChat command');
            } catch (error) {
                console.log('❌ Failed to execute command:', error.message);
            }
        }
    } catch (error) {
        console.error('Error testing commands:', error);
    }
}

// Експортуємо для використання
module.exports = { testExtensionCommands };
