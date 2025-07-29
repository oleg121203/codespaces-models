import * as vscode from 'vscode';

export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3
}

export class Logger {
    private channel: vscode.OutputChannel;
    private logLevel: LogLevel;

    constructor(private name: string) {
        this.channel = vscode.window.createOutputChannel(`Models MCP - ${name}`);
        this.logLevel = this.getLogLevelFromConfig();
        
        // Update log level when configuration changes
        vscode.workspace.onDidChangeConfiguration((e: vscode.ConfigurationChangeEvent) => {
            if (e.affectsConfiguration('models-mcp.logLevel')) {
                this.logLevel = this.getLogLevelFromConfig();
            }
        });
    }

    private getLogLevelFromConfig(): LogLevel {
        const config = vscode.workspace.getConfiguration('models-mcp');
        const level = config.get<string>('logLevel', 'info');
        switch (level.toLowerCase()) {
            case 'debug': return LogLevel.DEBUG;
            case 'info': return LogLevel.INFO;
            case 'warn': return LogLevel.WARN;
            case 'error': return LogLevel.ERROR;
            default: return LogLevel.INFO;
        }
    }

    private log(level: LogLevel, message: string, ...args: any[]): void {
        if (level < this.logLevel) {
            return;
        }

        const timestamp = new Date().toISOString();
        const levelStr = LogLevel[level];
        const formattedArgs = args.length > 0 ? ' ' + args.map(arg => 
            typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
        ).join(' ') : '';
        
        const logMessage = `[${timestamp}] ${levelStr}: ${message}${formattedArgs}`;
        this.channel.appendLine(logMessage);

        // Also log to console for development
        if (level >= LogLevel.ERROR) {
            console.error(logMessage);
        } else if (level >= LogLevel.WARN) {
            console.warn(logMessage);
        } else {
            console.log(logMessage);
        }
    }

    debug(message: string, ...args: any[]): void {
        this.log(LogLevel.DEBUG, message, ...args);
    }

    info(message: string, ...args: any[]): void {
        this.log(LogLevel.INFO, message, ...args);
    }

    warn(message: string, ...args: any[]): void {
        this.log(LogLevel.WARN, message, ...args);
    }

    error(message: string, ...args: any[]): void {
        this.log(LogLevel.ERROR, message, ...args);
    }

    show(): void {
        this.channel.show();
    }

    dispose(): void {
        this.channel.dispose();
    }
}
