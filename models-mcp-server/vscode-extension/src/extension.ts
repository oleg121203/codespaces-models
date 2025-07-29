import * as vscode from 'vscode';
import { MCPClient } from './mcp/client';
import { ModelsChatParticipant } from './copilot/chat';
import { Logger } from './utils/logging';
import { ConfigManager } from './utils/config';

export async function activate(context: vscode.ExtensionContext) {
    const logger = new Logger('ModelsExtension');
    logger.info('Activating Models MCP Copilot extension...');

    try {
        // Initialize configuration manager
        const configManager = new ConfigManager();
        
        // Initialize MCP client
        const mcpClient = new MCPClient(configManager, logger);
        
        // Initialize chat participant
        const chatParticipant = new ModelsChatParticipant(mcpClient, logger);
        
        // Register chat participant
        const participant = vscode.chat.createChatParticipant('models-mcp.models', chatParticipant.handleChatRequest.bind(chatParticipant));
        participant.iconPath = vscode.Uri.joinPath(context.extensionUri, 'media', 'models-icon.png');
        participant.followupProvider = {
            provideFollowups: chatParticipant.provideFollowups.bind(chatParticipant)
        };

        // Register commands
        const refreshCommand = vscode.commands.registerCommand('models-mcp.refresh', async () => {
            try {
                await mcpClient.refresh();
                vscode.window.showInformationMessage('Models refreshed successfully');
            } catch (error) {
                logger.error('Failed to refresh models', error);
                vscode.window.showErrorMessage(`Failed to refresh models: ${error}`);
            }
        });

        const configureCommand = vscode.commands.registerCommand('models-mcp.configure', async () => {
            await configManager.openConfigurationDialog();
        });

        const statusCommand = vscode.commands.registerCommand('models-mcp.showStatus', async () => {
            const status = await mcpClient.getStatus();
            const statusMessage = `
MCP Server Status: ${status.connected ? 'Connected' : 'Disconnected'}
Models Available: ${status.modelsCount}
Server Version: ${status.version}
Uptime: ${status.uptime}
            `;
            vscode.window.showInformationMessage(statusMessage);
        });

        // Auto-start MCP server if configured
        if (configManager.getAutoStart()) {
            logger.info('Auto-starting MCP server...');
            await mcpClient.connect();
        }

        // Register all disposables
        context.subscriptions.push(
            participant,
            refreshCommand,
            configureCommand,
            statusCommand,
            mcpClient
        );

        // Set up status bar item
        const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        statusBarItem.command = 'models-mcp.showStatus';
        statusBarItem.text = '$(robot) Models';
        statusBarItem.tooltip = 'Models MCP Server Status';
        statusBarItem.show();
        context.subscriptions.push(statusBarItem);

        // Update status bar periodically
        const statusTimer = setInterval(async () => {
            try {
                const status = await mcpClient.getStatus();
                statusBarItem.text = `$(robot) Models ${status.connected ? '$(check)' : '$(x)'}`;
                statusBarItem.tooltip = `Models MCP Server: ${status.connected ? 'Connected' : 'Disconnected'}`;
            } catch (error) {
                statusBarItem.text = '$(robot) Models $(warning)';
                statusBarItem.tooltip = 'Models MCP Server: Error';
            }
        }, 30000); // Update every 30 seconds

        context.subscriptions.push({
            dispose: () => clearInterval(statusTimer)
        });

        logger.info('Models MCP Copilot extension activated successfully');
        
    } catch (error) {
        logger.error('Failed to activate extension', error);
        vscode.window.showErrorMessage(`Failed to activate Models MCP extension: ${error}`);
    }
}

export function deactivate() {
    const logger = new Logger('ModelsExtension');
    logger.info('Deactivating Models MCP Copilot extension...');
}
