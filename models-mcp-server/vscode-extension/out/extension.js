"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const client_1 = require("./mcp/client");
const chat_1 = require("./copilot/chat");
const logging_1 = require("./utils/logging");
const config_1 = require("./utils/config");
async function activate(context) {
    const logger = new logging_1.Logger('ModelsExtension');
    logger.info('Activating Models MCP Copilot extension...');
    try {
        // Initialize configuration manager
        const configManager = new config_1.ConfigManager();
        // Initialize MCP client
        const mcpClient = new client_1.MCPClient(configManager, logger);
        // Initialize chat participant
        const chatParticipant = new chat_1.ModelsChatParticipant(mcpClient, logger);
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
            }
            catch (error) {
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
        context.subscriptions.push(participant, refreshCommand, configureCommand, statusCommand, mcpClient);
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
            }
            catch (error) {
                statusBarItem.text = '$(robot) Models $(warning)';
                statusBarItem.tooltip = 'Models MCP Server: Error';
            }
        }, 30000); // Update every 30 seconds
        context.subscriptions.push({
            dispose: () => clearInterval(statusTimer)
        });
        logger.info('Models MCP Copilot extension activated successfully');
    }
    catch (error) {
        logger.error('Failed to activate extension', error);
        vscode.window.showErrorMessage(`Failed to activate Models MCP extension: ${error}`);
    }
}
function deactivate() {
    const logger = new logging_1.Logger('ModelsExtension');
    logger.info('Deactivating Models MCP Copilot extension...');
}
//# sourceMappingURL=extension.js.map