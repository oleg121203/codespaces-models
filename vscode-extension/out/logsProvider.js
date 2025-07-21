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
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MCPLogsProvider = void 0;
const vscode = __importStar(require("vscode"));
class MCPLogsProvider {
    constructor(mcpClient) {
        this.mcpClient = mcpClient;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        // Оновлювати logs кожні 5 секунд
        setInterval(() => {
            this.refresh();
        }, 5000);
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            // Root level - показуємо категорії логів
            return Promise.resolve([
                new LogItem('Recent Requests', 'requests', vscode.TreeItemCollapsibleState.Expanded),
                new LogItem('Intercepted Calls', 'intercepted', vscode.TreeItemCollapsibleState.Expanded),
                new LogItem('Errors', 'errors', vscode.TreeItemCollapsibleState.Collapsed),
                new LogItem('Statistics', 'stats', vscode.TreeItemCollapsibleState.Collapsed)
            ]);
        }
        else {
            // Дочірні елементи
            return this.getLogItems(element.type);
        }
    }
    async getLogItems(type) {
        const logs = this.mcpClient.getLogs();
        switch (type) {
            case 'requests':
                return logs
                    .filter((log) => log.type === 'request' || !log.type)
                    .slice(0, 20) // Показуємо останні 20
                    .map((log) => new LogItem(`${log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Unknown'}: ${log.data?.message || log.message || 'Request'}`, 'request-item', vscode.TreeItemCollapsibleState.None, {
                    command: 'mcp.showLogDetail',
                    title: 'Show Details',
                    arguments: [log]
                }));
            case 'intercepted':
                return logs
                    .filter((log) => log.type === 'copilot_intercept')
                    .slice(0, 15)
                    .map((log) => new LogItem(`${new Date(log.timestamp).toLocaleTimeString()}: Copilot Intercepted`, 'intercept-item', vscode.TreeItemCollapsibleState.None, {
                    command: 'mcp.showLogDetail',
                    title: 'Show Details',
                    arguments: [log]
                }));
            case 'errors':
                return logs
                    .filter((log) => log.type === 'error' || log.level === 'error')
                    .slice(0, 10)
                    .map((log) => new LogItem(`${new Date(log.timestamp).toLocaleTimeString()}: ${log.message || 'Error'}`, 'error-item', vscode.TreeItemCollapsibleState.None, {
                    command: 'mcp.showLogDetail',
                    title: 'Show Details',
                    arguments: [log]
                }));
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
exports.MCPLogsProvider = MCPLogsProvider;
class LogItem extends vscode.TreeItem {
    constructor(label, type, collapsibleState, command) {
        super(label, collapsibleState);
        this.label = label;
        this.type = type;
        this.collapsibleState = collapsibleState;
        this.command = command;
        this.tooltip = this.getTooltip();
        this.iconPath = this.getIcon();
        this.contextValue = type;
    }
    getTooltip() {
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
    getIcon() {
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
//# sourceMappingURL=logsProvider.js.map