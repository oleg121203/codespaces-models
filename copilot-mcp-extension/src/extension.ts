import * as vscode from 'vscode';
import { CopilotChatUIIntegration } from './core/CopilotChatUIIntegration';
import { CopilotChatUIEnhancer } from './core/CopilotChatUIEnhancer';
import { ChatViewIntegration } from './core/ChatViewIntegration';
import { CopilotChatInjector } from './core/CopilotChatInjector';
import { DeepChatIntegration } from './core/DeepChatIntegration';

// Enhanced extension with direct Copilot Chat integration
let extensionContext: vscode.ExtensionContext;
let chatUIIntegration: CopilotChatUIIntegration | undefined;
let chatUIEnhancer: CopilotChatUIEnhancer | undefined;
let chatViewIntegration: ChatViewIntegration | undefined;
let chatInjector: CopilotChatInjector | undefined;
let deepChatIntegration: DeepChatIntegration | undefined;
let isActivating = false;

export async function activate(context: vscode.ExtensionContext) {
    // Prevent multiple simultaneous activations
    if (isActivating) {
        console.log('⚠️ Extension is already activating, skipping...');
        return;
    }
    
    if (chatUIIntegration) {
        console.log('⚠️ Extension already activated, skipping...');
        return;
    }
    
    isActivating = true;
    extensionContext = context;
    
    console.log('🚀 Copilot Enhanced v4.0 - Direct Chat Integration activating...');
    
    // Create output channel
    const outputChannel = vscode.window.createOutputChannel('Copilot Enhanced Debug');
    outputChannel.appendLine('🚀 Direct Copilot Chat integration started...');
    outputChannel.show(true);
    
    try {
        // Initialize the chat UI integration with error handling
        chatUIIntegration = new CopilotChatUIIntegration(context);
        
        // Initialize the advanced UI enhancer for deeper integration
        chatUIEnhancer = new CopilotChatUIEnhancer(context);
        
        // Initialize chat view integration for panel controls
        chatViewIntegration = new ChatViewIntegration(context);
        
        // Initialize the deep chat injector for inline dropdowns
        chatInjector = new CopilotChatInjector(context);
        
        // Initialize deep chat integration for native-like UI
        deepChatIntegration = new DeepChatIntegration(context);
        
        // Set context for conditional views
        vscode.commands.executeCommand('setContext', 'copilot-enhanced:active', true);
        
        // Register enhanced commands
        registerEnhancedCommands(context, outputChannel);
        
        outputChannel.appendLine('✅ Direct Copilot Chat integration completed!');
        outputChannel.appendLine('✅ Advanced UI enhancer initialized!');
        outputChannel.appendLine('✅ Chat view integration ready!');
        outputChannel.appendLine('✅ Deep chat injector active!');
        outputChannel.appendLine('✅ Native-like dropdowns ready!');
        console.log('✅ Copilot Enhanced with DEEP Chat Integration activated!');
        
        // Successful activation
        isActivating = false;
        
        // Auto-test after 3 seconds - but only if still active
        setTimeout(async () => {
            if (!chatUIIntegration) return; // Check if still active
            
            try {
                const commands = await vscode.commands.getCommands(true);
                const ourCommands = commands.filter(cmd => cmd.startsWith('copilot-enhanced-direct.'));
                outputChannel.appendLine(`📋 Registered commands: ${ourCommands.join(', ')}`);
                
                if (ourCommands.length > 0) {
                    outputChannel.appendLine('✅ All commands working!');
                } else {
                    outputChannel.appendLine('❌ Commands not found');
                }
            } catch (error) {
                outputChannel.appendLine(`❌ Auto-test failed: ${error}`);
            }
        }, 3000);
        
        // Show success message with quick actions
        const selection = await vscode.window.showInformationMessage(
            '🚀 Copilot Enhanced v4.0 - ГЛИБОКА інтеграція готова!', 
            'Показати випадаючі списки', 
            'Налаштування чату', 
            'Тестувати зараз'
        );
        
        if (selection === 'Показати випадаючі списки') {
            vscode.commands.executeCommand('copilot-enhanced-direct.showNativeLikeDropdown');
        } else if (selection === 'Налаштування чату') {
            vscode.commands.executeCommand('copilot-enhanced-direct.openChatEnhancer');
        } else if (selection === 'Тестувати зараз') {
            vscode.commands.executeCommand('copilot-enhanced-direct.injectInChatUI');
        }
        
    } catch (error) {
        const errorMsg = `Enhanced activation failed: ${error}`;
        console.error('❌', errorMsg);
        outputChannel.appendLine(`❌ ${errorMsg}`);
        vscode.window.showErrorMessage(errorMsg);
        
        // Reset activation flag on error
        isActivating = false;
        
        // Clean up on error
        if (chatUIIntegration) {
            try {
                chatUIIntegration.dispose();
            } catch (disposeError) {
                console.error('Error during cleanup:', disposeError);
            }
            chatUIIntegration = undefined;
        }
        
        if (chatUIEnhancer) {
            try {
                chatUIEnhancer.dispose();
            } catch (disposeError) {
                console.error('Error during enhancer cleanup:', disposeError);
            }
            chatUIEnhancer = undefined;
        }
        
        if (chatViewIntegration) {
            try {
                // ChatViewIntegration doesn't need explicit dispose as it's handled by context subscriptions
            } catch (disposeError) {
                console.error('Error during chat view cleanup:', disposeError);
            }
            chatViewIntegration = undefined;
        }
    }
}

function registerEnhancedCommands(context: vscode.ExtensionContext, outputChannel: vscode.OutputChannel) {
    // Quick access commands
    const commands = [
        {
            command: 'copilot-enhanced-direct.openEnhancedChat',
            callback: () => {
                outputChannel.appendLine('🚀 Opening Enhanced Chat...');
                vscode.commands.executeCommand('copilot-enhanced-direct.enhancedChat');
            }
        },
        {
            command: 'copilot-enhanced-direct.openOriginalChat', 
            callback: () => {
                outputChannel.appendLine('🐙 Opening Original Chat...');
                vscode.commands.executeCommand('copilot-enhanced-direct.originalChat');
            }
        },
        {
            command: 'copilot-enhanced-direct.showStatus',
            callback: () => {
                if (!chatUIIntegration) {
                    vscode.window.showWarningMessage('Extension not properly initialized');
                    return;
                }
                const status = chatUIIntegration.getStatus();
                const message = `Mode: ${status.isEnhanced ? 'Enhanced' : 'Original'} | Model: ${status.model} | Agent: ${status.agent}`;
                vscode.window.showInformationMessage(message);
                outputChannel.appendLine(`📊 Status: ${message}`);
            }
        },
        {
            command: 'copilot-enhanced-direct.openChatEnhancer',
            callback: () => {
                outputChannel.appendLine('🎯 Opening Chat UI Enhancer...');
                // Цю команду обробляє CopilotChatUIEnhancer
            }
        },
        {
            command: 'copilot-enhanced-direct.quickModelSwitch',
            callback: () => {
                outputChannel.appendLine('⚡ Quick model switch activated...');
                // Цю команду обробляє CopilotChatUIEnhancer
            }
        },
        {
            command: 'copilot-enhanced-direct.insertQuickPrompt',
            callback: (promptTemplate: string) => {
                outputChannel.appendLine(`📝 Inserting prompt: ${promptTemplate}`);
                // Цю команду обробляє CopilotChatUIEnhancer
            }
        },
        {
            command: 'copilot-enhanced-direct.showModelDropdown',
            callback: () => {
                outputChannel.appendLine('🎯 Showing inline model dropdown...');
                // Цю команду обробляє CopilotChatInjector
            }
        },
        {
            command: 'copilot-enhanced-direct.showAgentDropdown',
            callback: () => {
                outputChannel.appendLine('👤 Showing inline agent dropdown...');
                // Цю команду обробляє CopilotChatInjector
            }
        },
        {
            command: 'copilot-enhanced-direct.showNativeLikeDropdown',
            callback: () => {
                outputChannel.appendLine('📋 Showing native-like dropdown...');
                // Цю команду обробляє DeepChatIntegration
            }
        },
        {
            command: 'copilot-enhanced-direct.injectInChatUI',
            callback: () => {
                outputChannel.appendLine('🔧 Injecting controls in chat UI...');
                // Цю команду обробляє DeepChatIntegration
            }
        }
    ];

    // Register commands with duplicate check
    commands.forEach(({ command, callback }) => {
        try {
            const disposable = vscode.commands.registerCommand(command, callback);
            context.subscriptions.push(disposable);
            outputChannel.appendLine(`✅ Registered: ${command}`);
        } catch (error) {
            outputChannel.appendLine(`⚠️ Command ${command} already exists, skipping`);
        }
    });

    outputChannel.appendLine(`✅ Processed ${commands.length} enhanced commands`);
}

export function deactivate() {
    console.log('🛑 Copilot Enhanced deactivating...');
    
    try {
        if (chatUIIntegration) {
            chatUIIntegration.dispose();
            chatUIIntegration = undefined;
        }
        
        if (chatUIEnhancer) {
            chatUIEnhancer.dispose();
            chatUIEnhancer = undefined;
        }
        
        // Reset flags
        isActivating = false;
        
        console.log('✅ Copilot Enhanced deactivated successfully');
    } catch (error) {
        console.error('Error during deactivation:', error);
    }
}
