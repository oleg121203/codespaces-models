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
exports.ConfigManager = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
class ConfigManager {
    configSection = 'models-mcp';
    getConfiguration() {
        const config = vscode.workspace.getConfiguration(this.configSection);
        return {
            serverPath: config.get('serverPath', ''),
            serverArgs: config.get('serverArgs', []),
            autoStart: config.get('autoStart', true),
            logLevel: config.get('logLevel', 'info'),
            githubToken: config.get('githubToken', '') || process.env.GITHUB_TOKEN
        };
    }
    getServerPath() {
        const config = this.getConfiguration();
        if (config.serverPath) {
            return config.serverPath;
        }
        // Try to find the server in the workspace
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders) {
            for (const folder of workspaceFolders) {
                // Look for the models-mcp-server binary
                const serverPath = path.join(folder.uri.fsPath, 'models-mcp-server', 'cmd', 'models-mcp-server', 'models-mcp-server');
                return serverPath;
            }
        }
        return '';
    }
    getServerArgs() {
        return this.getConfiguration().serverArgs;
    }
    getAutoStart() {
        return this.getConfiguration().autoStart;
    }
    getGitHubToken() {
        return this.getConfiguration().githubToken;
    }
    async openConfigurationDialog() {
        const result = await vscode.window.showQuickPick([
            {
                label: 'Configure Server Path',
                description: 'Set the path to the Models MCP Server executable',
                action: 'serverPath'
            },
            {
                label: 'Configure GitHub Token',
                description: 'Set GitHub token for accessing GitHub Models',
                action: 'githubToken'
            },
            {
                label: 'Configure Auto Start',
                description: 'Enable/disable automatic server startup',
                action: 'autoStart'
            },
            {
                label: 'Configure Log Level',
                description: 'Set the logging level',
                action: 'logLevel'
            },
            {
                label: 'Open Settings',
                description: 'Open VS Code settings for Models MCP',
                action: 'openSettings'
            }
        ], {
            placeHolder: 'Select configuration option'
        });
        if (!result) {
            return;
        }
        switch (result.action) {
            case 'serverPath':
                await this.configureServerPath();
                break;
            case 'githubToken':
                await this.configureGitHubToken();
                break;
            case 'autoStart':
                await this.configureAutoStart();
                break;
            case 'logLevel':
                await this.configureLogLevel();
                break;
            case 'openSettings':
                await vscode.commands.executeCommand('workbench.action.openSettings', this.configSection);
                break;
        }
    }
    async configureServerPath() {
        const result = await vscode.window.showOpenDialog({
            canSelectFiles: true,
            canSelectFolders: false,
            canSelectMany: false,
            filters: {
                'Executable': ['exe', ''],
                'All Files': ['*']
            },
            title: 'Select Models MCP Server Executable'
        });
        if (result && result[0]) {
            const config = vscode.workspace.getConfiguration(this.configSection);
            await config.update('serverPath', result[0].fsPath, vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage('Server path updated successfully');
        }
    }
    async configureGitHubToken() {
        const currentToken = this.getGitHubToken();
        const result = await vscode.window.showInputBox({
            prompt: 'Enter your GitHub token for accessing GitHub Models',
            password: true,
            value: currentToken ? '••••••••••••••••' : '',
            validateInput: (value) => {
                if (!value || value === '••••••••••••••••') {
                    return null; // Allow empty to clear token
                }
                if (value.length < 20) {
                    return 'GitHub token should be at least 20 characters long';
                }
                return null;
            }
        });
        if (result !== undefined) {
            const config = vscode.workspace.getConfiguration(this.configSection);
            const newToken = result === '••••••••••••••••' ? currentToken : result;
            await config.update('githubToken', newToken, vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage('GitHub token updated successfully');
        }
    }
    async configureAutoStart() {
        const currentValue = this.getAutoStart();
        const result = await vscode.window.showQuickPick([
            { label: 'Yes', description: 'Automatically start the MCP server', value: true },
            { label: 'No', description: 'Manually start the MCP server', value: false }
        ], {
            placeHolder: `Current: ${currentValue ? 'Yes' : 'No'}`
        });
        if (result) {
            const config = vscode.workspace.getConfiguration(this.configSection);
            await config.update('autoStart', result.value, vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(`Auto start ${result.value ? 'enabled' : 'disabled'}`);
        }
    }
    async configureLogLevel() {
        const currentLevel = this.getConfiguration().logLevel;
        const result = await vscode.window.showQuickPick([
            { label: 'Debug', description: 'Show all logs including debug information', value: 'debug' },
            { label: 'Info', description: 'Show informational logs and above', value: 'info' },
            { label: 'Warn', description: 'Show warnings and errors only', value: 'warn' },
            { label: 'Error', description: 'Show errors only', value: 'error' }
        ], {
            placeHolder: `Current: ${currentLevel}`
        });
        if (result) {
            const config = vscode.workspace.getConfiguration(this.configSection);
            await config.update('logLevel', result.value, vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(`Log level set to ${result.label}`);
        }
    }
}
exports.ConfigManager = ConfigManager;
//# sourceMappingURL=config.js.map