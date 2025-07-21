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
exports.MCPStatsProvider = void 0;
const vscode = __importStar(require("vscode"));
class MCPStatsProvider {
    constructor(mcpClient) {
        this.mcpClient = mcpClient;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        // Оновлювати статистику кожні 3 секунди
        setInterval(() => {
            this.refresh();
        }, 3000);
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            return this.getMainStats();
        }
        else {
            return this.getDetailedStats(element.category);
        }
    }
    async getMainStats() {
        try {
            const stats = await this.mcpClient.getStats();
            const serverHealth = await this.mcpClient.checkServerHealth();
            return [
                new StatsItem(`🟢 Server: ${serverHealth ? 'Online' : 'Offline'}`, 'server-status', vscode.TreeItemCollapsibleState.None, serverHealth ? 'Connected to MCP Server' : 'MCP Server is unreachable'),
                new StatsItem(`📊 Total Requests: ${stats.requests}`, 'requests', vscode.TreeItemCollapsibleState.Collapsed, 'Click to see request breakdown'),
                new StatsItem(`🎮 Intercepted: ${stats.intercepted}`, 'intercepted', vscode.TreeItemCollapsibleState.Collapsed, 'Copilot requests intercepted'),
                new StatsItem(`✨ Enhanced: ${stats.enhanced}`, 'enhanced', vscode.TreeItemCollapsibleState.Collapsed, 'Responses enhanced with GitHub Models'),
                new StatsItem(`🚫 Blocked: ${stats.blocked}`, 'blocked', vscode.TreeItemCollapsibleState.None, 'Requests blocked by security filters'),
                new StatsItem(`⏱️ Uptime: ${this.formatUptime(stats.uptime)}`, 'uptime', vscode.TreeItemCollapsibleState.None, 'Server uptime')
            ];
        }
        catch (error) {
            return [
                new StatsItem('❌ Failed to load stats', 'error', vscode.TreeItemCollapsibleState.None, 'Check MCP server connection')
            ];
        }
    }
    async getDetailedStats(category) {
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
        }
        catch (error) {
            return [
                new StatsItem('Failed to load details', 'error', vscode.TreeItemCollapsibleState.None)
            ];
        }
    }
    formatUptime(uptime) {
        const seconds = Math.floor(uptime / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        if (days > 0) {
            return `${days}d ${hours % 24}h`;
        }
        else if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        }
        else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        }
        else {
            return `${seconds}s`;
        }
    }
}
exports.MCPStatsProvider = MCPStatsProvider;
class StatsItem extends vscode.TreeItem {
    constructor(label, category, collapsibleState, description) {
        super(label, collapsibleState);
        this.label = label;
        this.category = category;
        this.collapsibleState = collapsibleState;
        this.description = description;
        this.tooltip = description || label;
        this.iconPath = this.getIcon();
        this.contextValue = category;
    }
    getIcon() {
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
//# sourceMappingURL=statsProvider.js.map