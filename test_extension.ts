import * as vscode from 'vscode';

// Тестування активації розширення
export async function testExtensionActivation() {
    console.log('🔍 Testing Copilot Enhanced extension activation...');
    
    try {
        // Перевіряємо зареєстровані команди
        const allCommands = await vscode.commands.getCommands();
        const mcpCommands = allCommands.filter(cmd => cmd.startsWith('copilot-mcp.'));
        
        console.log(`Found ${mcpCommands.length} MCP commands:`, mcpCommands);
        
        if (mcpCommands.length === 0) {
            console.log('❌ Extension not activated - no commands found');
            return false;
        }
        
        // Спробуємо викликати основну команду
        console.log('🚀 Attempting to execute openEnhancedChat command...');
        await vscode.commands.executeCommand('copilot-mcp.openEnhancedChat');
        console.log('✅ Command executed successfully!');
        
        return true;
    } catch (error) {
        console.error('❌ Error testing extension:', error);
        return false;
    }
}

// Функція для виклику через Command Palette
export async function quickTest() {
    const result = await testExtensionActivation();
    if (result) {
        vscode.window.showInformationMessage('✅ Copilot Enhanced is working!');
    } else {
        vscode.window.showErrorMessage('❌ Copilot Enhanced activation failed');
    }
}
