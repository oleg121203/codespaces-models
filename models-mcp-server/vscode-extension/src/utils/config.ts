import * as vscode from 'vscode';
import * as path from 'path';

export interface MCPServerConfig {
    serverPath: string;
    serverArgs: string[];
    autoStart: boolean;
    logLevel: string;
    githubToken?: string;
}

export class ConfigManager {
    private readonly configSection = 'models-mcp';

    getConfiguration(): MCPServerConfig {
        const config = vscode.workspace.getConfiguration(this.configSection);
        
        return {
            serverPath: config.get<string>('serverPath', ''),
            serverArgs: config.get<string[]>('serverArgs', []),
            autoStart: config.get<boolean>('autoStart', true),
            logLevel: config.get<string>('logLevel', 'info'),
            githubToken: config.get<string>('githubToken', '') || process.env.GITHUB_TOKEN
        };
    }

    getServerPath(): string {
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

    getServerArgs(): string[] {
        return this.getConfiguration().serverArgs;
    }

    getAutoStart(): boolean {
        return this.getConfiguration().autoStart;
    }

    getGitHubToken(): string | undefined {
        return this.getConfiguration().githubToken;
    }

    async openConfigurationDialog(): Promise<void> {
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

    private async configureServerPath(): Promise<void> {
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

    private async configureGitHubToken(): Promise<void> {
        const currentToken = this.getGitHubToken();
        const result = await vscode.window.showInputBox({
            prompt: 'Enter your GitHub token for accessing GitHub Models',
            password: true,
            value: currentToken ? '••••••••••••••••' : '',
            validateInput: (value: string) => {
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

    private async configureAutoStart(): Promise<void> {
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

    private async configureLogLevel(): Promise<void> {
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
