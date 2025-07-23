import * as vscode from 'vscode';

// Minimal extension without dependencies
let extensionContext: vscode.ExtensionContext;

export async function activate(context: vscode.ExtensionContext) {
    extensionContext = context;
    
    console.log('🚀 MINIMAL Copilot Enhanced v2.0 activating...');
    
    // Create output channel
    const outputChannel = vscode.window.createOutputChannel('Copilot Enhanced Debug');
    outputChannel.appendLine('🚀 MINIMAL activation started...');
    outputChannel.show(true);
    
    try {
        // Register only essential commands without any dependencies
        registerMinimalCommands(outputChannel);
        
        outputChannel.appendLine('✅ MINIMAL activation completed!');
        console.log('✅ MINIMAL Copilot Enhanced activated!');
        
        // Show success message
        vscode.window.showInformationMessage('✅ Minimal Copilot Enhanced activated! Try the test command.');
        
    } catch (error) {
        const errorMsg = `MINIMAL activation failed: ${error}`;
        console.error('❌', errorMsg);
        outputChannel.appendLine(`❌ ${errorMsg}`);
        vscode.window.showErrorMessage(errorMsg);
    }
}

function registerMinimalCommands(outputChannel: vscode.OutputChannel) {
    outputChannel.appendLine('📝 Registering minimal commands...');
    
    const commands = [
        vscode.commands.registerCommand('copilot-mcp.test', async () => {
            console.log('🧪 Test command executed!');
            outputChannel.appendLine('🧪 Test command executed successfully!');
            vscode.window.showInformationMessage('✅ Test command works! Extension is activated.');
        }),
        
        vscode.commands.registerCommand('copilot-mcp.openEnhancedChat', async () => {
            console.log('🚀 Enhanced Chat command executed!');
            outputChannel.appendLine('🚀 Enhanced Chat command executed!');
            vscode.window.showInformationMessage('🚀 Enhanced Chat activated! (Minimal version)');
        }),
        
        vscode.commands.registerCommand('copilot-mcp.switchToEnhancedMode', async () => {
            console.log('⚡ Switch to Enhanced Mode executed!');
            outputChannel.appendLine('⚡ Switch to Enhanced Mode executed!');
            vscode.window.showInformationMessage('⚡ Switched to Enhanced Mode! (Minimal version)');
        }),
        
        vscode.commands.registerCommand('copilot-mcp.switchToCopilotOriginal', async () => {
            console.log('🐙 Switch to Original executed!');
            outputChannel.appendLine('🐙 Switch to Original executed!');
            vscode.window.showInformationMessage('🐙 Switched to Original Copilot! (Minimal version)');
        }),
    ];
    
    // Register all commands
    commands.forEach(command => extensionContext.subscriptions.push(command));
    
    outputChannel.appendLine(`✅ Registered ${commands.length} minimal commands!`);
    console.log(`✅ Registered ${commands.length} minimal commands!`);
}

export function deactivate() {
    console.log('🔄 MINIMAL Copilot Enhanced deactivating...');
}
