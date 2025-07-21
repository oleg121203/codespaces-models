import * as vscode from 'vscode';
import { MCPClient } from './mcpClient';

export class MCPStatsProvider implements vscode.TreeDataProvider<StatsItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<StatsItem | undefined | null | void> = new vscode.EventEmitter<StatsItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<StatsItem | undefined | null | void> = this._onDidChangeTreeData.event;

    constructor(private mcpClient: MCPClient) {
        // Оновлювати статистику кожні 3 секунди
        setInterval(() => {
            this.refresh();
        }, 3000);
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: StatsItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: StatsItem): Thenable<StatsItem[]> {
        if (!element) {
            return this.getMainStats();
        } else {
            return this.getDetailedStats(element.category);
        }
    }

    private async getMainStats(): Promise<StatsItem[]> {
        try {
            const stats = await this.mcpClient.getStats();
            const serverHealth = await this.mcpClient.checkServerHealth();

            return [
                new StatsItem(
                    `🟢 Server: ${serverHealth ? 'Online' : 'Offline'}`,
                    'server-status',
                    vscode.TreeItemCollapsibleState.None,
                    serverHealth ? 'Connected to MCP Server' : 'MCP Server is unreachable'
                ),
                new StatsItem(
                    `📊 Total Requests: ${stats.requests}`,
                    'requests',
                    vscode.TreeItemCollapsibleState.Collapsed,
                    'Click to see request breakdown'
                ),
                new StatsItem(
                    `🎮 Intercepted: ${stats.intercepted}`,
                    'intercepted',
                    vscode.TreeItemCollapsibleState.Collapsed,
                    'Copilot requests intercepted'
                ),
                new StatsItem(
                    `✨ Enhanced: ${stats.enhanced}`,
                    'enhanced',
                    vscode.TreeItemCollapsibleState.Collapsed,
                    'Responses enhanced with GitHub Models'
                ),
                new StatsItem(
                    `🚫 Blocked: ${stats.blocked}`,
                    'blocked',
                    vscode.TreeItemCollapsibleState.None,
                    'Requests blocked by security filters'
                ),
                new StatsItem(
                    `⏱️ Uptime: ${this.formatUptime(stats.uptime)}`,
                    'uptime',
                    vscode.TreeItemCollapsibleState.None,
                    'Server uptime'
                )
            ];
        } catch (error) {
            return [
                new StatsItem(
                    '❌ Failed to load stats',
                    'error',
                    vscode.TreeItemCollapsibleState.None,
                    'Check MCP server connection'
                )
            ];
        }
    }

    private async getDetailedStats(category: string): Promise<StatsItem[]> {
        try {
            const stats = await this.mcpClient.getStats();
            
            switch (category) {
                case 'requests':
                    return [
                        new StatsItem(`Chat Requests: ${stats.chatRequests || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Completion Requests: ${stats.completionRequests || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Stream Requests: ${stats.streamRequests || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`API Calls: ${stats.apiCalls || 0}`, 'detail', vscode.TreeItemCollapsibleState.None)
                    ];

                case 'intercepted':
                    return [
                        new StatsItem(`Inline Completions: ${stats.inlineCompletions || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Chat Commands: ${stats.chatCommands || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Code Actions: ${stats.codeActions || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Other Intercepts: ${stats.otherIntercepts || 0}`, 'detail', vscode.TreeItemCollapsibleState.None)
                    ];

                case 'enhanced':
                    return [
                        new StatsItem(`GPT-4o Enhanced: ${stats.gpt4Enhanced || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Claude Enhanced: ${stats.claudeEnhanced || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Custom Enhanced: ${stats.customEnhanced || 0}`, 'detail', vscode.TreeItemCollapsibleState.None),
                        new StatsItem(`Context Added: ${stats.contextAdded || 0}`, 'detail', vscode.TreeItemCollapsibleState.None)
                    ];

                default:
                    return [];
            }
        } catch (error) {
            return [
                new StatsItem('Failed to load details', 'error', vscode.TreeItemCollapsibleState.None)
            ];
        }
    }

    private formatUptime(uptime: number): string {
        const seconds = Math.floor(uptime / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) {
            return `${days}d ${hours % 24}h`;
        } else if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    }
}

class StatsItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly category: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly description?: string
    ) {
        super(label, collapsibleState);

        this.tooltip = description || label;
        this.iconPath = this.getIcon();
        this.contextValue = category;
    }

    private getIcon(): vscode.ThemeIcon {
        switch (this.category) {
            case 'server-status':
                return new vscode.ThemeIcon('server');
            case 'requests':
                return new vscode.ThemeIcon('globe');
            case 'intercepted':
                return new vscode.ThemeIcon('shield');
            case 'enhanced':
                return new vscode.ThemeIcon('sparkle');
            case 'blocked':
                return new vscode.ThemeIcon('error');
            case 'uptime':
                return new vscode.ThemeIcon('clock');
            case 'detail':
                return new vscode.ThemeIcon('chevron-right');
            case 'error':
                return new vscode.ThemeIcon('warning');
            default:
                return new vscode.ThemeIcon('info');
        }
    }
}
