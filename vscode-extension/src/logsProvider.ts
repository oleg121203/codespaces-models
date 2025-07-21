import * as vscode from 'vscode';
import { MCPClient } from './mcpClient';

export class MCPLogsProvider implements vscode.TreeDataProvider<LogItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<LogItem | undefined | null | void> = new vscode.EventEmitter<LogItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<LogItem | undefined | null | void> = this._onDidChangeTreeData.event;

    constructor(private mcpClient: MCPClient) {
        // Оновлювати logs кожні 5 секунд
        setInterval(() => {
            this.refresh();
        }, 5000);
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: LogItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: LogItem): Thenable<LogItem[]> {
        if (!element) {
            // Root level - показуємо категорії логів
            return Promise.resolve([
                new LogItem('Recent Requests', 'requests', vscode.TreeItemCollapsibleState.Expanded),
                new LogItem('Intercepted Calls', 'intercepted', vscode.TreeItemCollapsibleState.Expanded),
                new LogItem('Errors', 'errors', vscode.TreeItemCollapsibleState.Collapsed),
                new LogItem('Statistics', 'stats', vscode.TreeItemCollapsibleState.Collapsed)
            ]);
        } else {
            // Дочірні елементи
            return this.getLogItems(element.type);
        }
    }

    private async getLogItems(type: string): Promise<LogItem[]> {
        const logs = this.mcpClient.getLogs();
        
        switch (type) {
            case 'requests':
                return logs
                    .filter((log: any) => log.type === 'request' || !log.type)
                    .slice(0, 20) // Показуємо останні 20
                    .map((log: any) => new LogItem(
                        `${log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Unknown'}: ${log.data?.message || log.message || 'Request'}`,
                        'request-item',
                        vscode.TreeItemCollapsibleState.None,
                        {
                            command: 'mcp.showLogDetail',
                            title: 'Show Details',
                            arguments: [log]
                        }
                    ));

            case 'intercepted':
                return logs
                    .filter((log: any) => log.type === 'copilot_intercept')
                    .slice(0, 15)
                    .map((log: any) => new LogItem(
                        `${new Date(log.timestamp).toLocaleTimeString()}: Copilot Intercepted`,
                        'intercept-item',
                        vscode.TreeItemCollapsibleState.None,
                        {
                            command: 'mcp.showLogDetail',
                            title: 'Show Details',
                            arguments: [log]
                        }
                    ));

            case 'errors':
                return logs
                    .filter((log: any) => log.type === 'error' || log.level === 'error')
                    .slice(0, 10)
                    .map((log: any) => new LogItem(
                        `${new Date(log.timestamp).toLocaleTimeString()}: ${log.message || 'Error'}`,
                        'error-item',
                        vscode.TreeItemCollapsibleState.None,
                        {
                            command: 'mcp.showLogDetail',
                            title: 'Show Details',
                            arguments: [log]
                        }
                    ));

            case 'stats':
                const stats = await this.mcpClient.getStats();
                return [
                    new LogItem(`Total Requests: ${stats.requests}`, 'stat-item', vscode.TreeItemCollapsibleState.None),
                    new LogItem(`Intercepted: ${stats.intercepted}`, 'stat-item', vscode.TreeItemCollapsibleState.None),
                    new LogItem(`Enhanced: ${stats.enhanced}`, 'stat-item', vscode.TreeItemCollapsibleState.None),
                    new LogItem(`Blocked: ${stats.blocked}`, 'stat-item', vscode.TreeItemCollapsibleState.None),
                    new LogItem(`Uptime: ${Math.floor(stats.uptime / 1000)}s`, 'stat-item', vscode.TreeItemCollapsibleState.None)
                ];

            default:
                return [];
        }
    }
}

class LogItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly type: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly command?: vscode.Command
    ) {
        super(label, collapsibleState);

        this.tooltip = this.getTooltip();
        this.iconPath = this.getIcon();
        this.contextValue = type;
    }

    private getTooltip(): string {
        switch (this.type) {
            case 'requests':
                return 'Recent API requests to MCP server';
            case 'intercepted':
                return 'Copilot requests intercepted by MCP';
            case 'errors':
                return 'Error logs and exceptions';
            case 'stats':
                return 'MCP server statistics';
            case 'request-item':
                return 'Click to view request details';
            case 'intercept-item':
                return 'Click to view interception details';
            case 'error-item':
                return 'Click to view error details';
            default:
                return this.label;
        }
    }

    private getIcon(): vscode.ThemeIcon {
        switch (this.type) {
            case 'requests':
                return new vscode.ThemeIcon('globe');
            case 'intercepted':
                return new vscode.ThemeIcon('shield');
            case 'errors':
                return new vscode.ThemeIcon('error');
            case 'stats':
                return new vscode.ThemeIcon('graph');
            case 'request-item':
                return new vscode.ThemeIcon('arrow-right');
            case 'intercept-item':
                return new vscode.ThemeIcon('debug-breakpoint');
            case 'error-item':
                return new vscode.ThemeIcon('warning');
            case 'stat-item':
                return new vscode.ThemeIcon('info');
            default:
                return new vscode.ThemeIcon('circle-outline');
        }
    }
}
