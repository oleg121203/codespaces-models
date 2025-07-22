import * as vscode from 'vscode';
import { MCPManager, MCPServer } from '../core/MCPManager';

export class MCPServersProvider implements vscode.TreeDataProvider<MCPServerItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<MCPServerItem | undefined | null | void> = new vscode.EventEmitter<MCPServerItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<MCPServerItem | undefined | null | void> = this._onDidChangeTreeData.event;
    
    constructor(private mcpManager: MCPManager) {
        // Listen to MCP manager events
        this.mcpManager.on('serversChanged', () => this.refresh());
        this.mcpManager.on('serverStatusChanged', () => this.refresh());
        this.mcpManager.on('serverStarted', () => this.refresh());
        this.mcpManager.on('serverStopped', () => this.refresh());
        this.mcpManager.on('serverError', () => this.refresh());
    }
    
    refresh(): void {
        this._onDidChangeTreeData.fire();
    }
    
    getTreeItem(element: MCPServerItem): vscode.TreeItem {
        return element;
    }
    
    getChildren(element?: MCPServerItem): Thenable<MCPServerItem[]> {
        if (!element) {
            // Root level - show all servers
            return Promise.resolve(this.getMCPServerItems());
        } else if (element.type === 'server') {
            // Server level - show server details
            return Promise.resolve(this.getServerDetails(element.server!));
        } else {
            // Detail level - no children
            return Promise.resolve([]);
        }
    }
    
    private getMCPServerItems(): MCPServerItem[] {
        const servers = this.mcpManager.getServers();
        
        if (servers.length === 0) {
            return [new MCPServerItem('No MCP servers configured', vscode.TreeItemCollapsibleState.None, 'empty')];
        }
        
        return servers.map(server => new MCPServerItem(
            server.name,
            vscode.TreeItemCollapsibleState.Collapsed,
            'server',
            server
        ));
    }
    
    private getServerDetails(server: MCPServer): MCPServerItem[] {
        const items: MCPServerItem[] = [];
        
        // Status
        items.push(new MCPServerItem(
            `Status: ${this.getStatusIcon(server.status)} ${server.status}`,
            vscode.TreeItemCollapsibleState.None,
            'status'
        ));
        
        // Command
        items.push(new MCPServerItem(
            `Command: ${server.command}`,
            vscode.TreeItemCollapsibleState.None,
            'command'
        ));
        
        // Arguments
        if (server.args.length > 0) {
            items.push(new MCPServerItem(
                `Args: ${server.args.join(' ')}`,
                vscode.TreeItemCollapsibleState.None,
                'args'
            ));
        }
        
        // Endpoint
        if (server.endpoint) {
            items.push(new MCPServerItem(
                `Endpoint: ${server.endpoint}`,
                vscode.TreeItemCollapsibleState.None,
                'endpoint'
            ));
        }
        
        // WebSocket
        if (server.websocket) {
            items.push(new MCPServerItem(
                `WebSocket: ${server.websocket}`,
                vscode.TreeItemCollapsibleState.None,
                'websocket'
            ));
        }
        
        // Capabilities
        if (server.capabilities && server.capabilities.length > 0) {
            items.push(new MCPServerItem(
                `Capabilities: ${server.capabilities.join(', ')}`,
                vscode.TreeItemCollapsibleState.None,
                'capabilities'
            ));
        }
        
        // Enabled status
        items.push(new MCPServerItem(
            `Enabled: ${server.enabled ? '✅' : '❌'}`,
            vscode.TreeItemCollapsibleState.None,
            'enabled'
        ));
        
        // Description
        if (server.description) {
            items.push(new MCPServerItem(
                `Description: ${server.description}`,
                vscode.TreeItemCollapsibleState.None,
                'description'
            ));
        }
        
        return items;
    }
    
    private getStatusIcon(status: string): string {
        switch (status) {
            case 'running': return '🟢';
            case 'stopped': return '🔴';
            case 'starting': return '🟡';
            case 'error': return '❌';
            default: return '⚪';
        }
    }
}

export class MCPServerItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly type: 'server' | 'status' | 'command' | 'args' | 'endpoint' | 'websocket' | 'capabilities' | 'enabled' | 'description' | 'empty',
        public readonly server?: MCPServer
    ) {
        super(label, collapsibleState);
        
        this.tooltip = this.getTooltip();
        this.iconPath = this.getIcon();
        this.contextValue = this.getContextValue();
        this.command = this.getCommand();
    }
    
    private getTooltip(): string {
        if (this.type === 'server' && this.server) {
            return `${this.server.name}\nStatus: ${this.server.status}\nEnabled: ${this.server.enabled}`;
        }
        return this.label;
    }
    
    private getIcon(): vscode.ThemeIcon | undefined {
        switch (this.type) {
            case 'server':
                if (this.server?.status === 'running') {
                    return new vscode.ThemeIcon('server-process', new vscode.ThemeColor('charts.green'));
                } else if (this.server?.status === 'error') {
                    return new vscode.ThemeIcon('server-process', new vscode.ThemeColor('charts.red'));
                }
                return new vscode.ThemeIcon('server-process');
            case 'status':
                return new vscode.ThemeIcon('pulse');
            case 'command':
                return new vscode.ThemeIcon('terminal');
            case 'args':
                return new vscode.ThemeIcon('list-flat');
            case 'endpoint':
                return new vscode.ThemeIcon('globe');
            case 'websocket':
                return new vscode.ThemeIcon('radio-tower');
            case 'capabilities':
                return new vscode.ThemeIcon('tools');
            case 'enabled':
                return new vscode.ThemeIcon('check');
            case 'description':
                return new vscode.ThemeIcon('info');
            case 'empty':
                return new vscode.ThemeIcon('warning');
            default:
                return undefined;
        }
    }
    
    private getContextValue(): string {
        if (this.type === 'server' && this.server) {
            return `mcpServer.${this.server.status}`;
        }
        return this.type;
    }
    
    private getCommand(): vscode.Command | undefined {
        if (this.type === 'server' && this.server) {
            return {
                command: 'copilot-mcp.showServerDetails',
                title: 'Show Server Details',
                arguments: [this.server]
            };
        }
        return undefined;
    }
}
