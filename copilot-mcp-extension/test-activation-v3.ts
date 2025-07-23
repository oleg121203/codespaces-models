import * as vscode from 'vscode';

export async function testEnhancedExtension() {
    console.log('🧪 Testing Copilot Enhanced Extension...');
    
    try {
        // Test if extension is active
        const extension = vscode.extensions.getExtension('mcp-enhanced-v3.copilot-mcp-enhanced-v3');
        
        if (!extension) {
            console.log('❌ Extension not found');
            return false;
        }

        if (!extension.isActive) {
            console.log('⏳ Extension not active, waiting...');
            await extension.activate();
        }

        console.log('✅ Extension is active');

        // Test commands
        const commands = await vscode.commands.getCommands(true);
        const ourCommands = commands.filter(cmd => cmd.startsWith('copilot-mcp-v3.'));
        
        console.log('📋 Available commands:', ourCommands);

        if (ourCommands.length > 0) {
            console.log('✅ Commands registered successfully');
            vscode.window.showInformationMessage(
                `🎉 Copilot Enhanced v3.0 готово! Знайдено ${ourCommands.length} команд`,
                'Перевірити статус',
                'Переключити режим'
            ).then(selection => {
                if (selection === 'Перевірити статус') {
                    vscode.commands.executeCommand('copilot-mcp-v3.showStatus');
                } else if (selection === 'Переключити режим') {
                    vscode.commands.executeCommand('copilot-mcp-v3.toggleMode');
                }
            });
            return true;
        } else {
            console.log('❌ No commands found');
            return false;
        }

    } catch (error) {
        console.error('❌ Test failed:', error);
        vscode.window.showErrorMessage(`Test failed: ${error}`);
        return false;
    }
}

// Auto-run test after activation
setTimeout(() => {
    testEnhancedExtension();
}, 2000);
