import { EventEmitter } from 'events';
import { Logger } from '../utils/logging';
export interface MCPMessage {
    jsonrpc: string;
    id?: string | number;
    method?: string;
    params?: any;
    result?: any;
    error?: {
        code: number;
        message: string;
        data?: any;
    };
}
export declare class MCPTransport extends EventEmitter {
    private serverPath;
    private serverArgs;
    private logger;
    private process;
    private messageId;
    private pendingRequests;
    private readonly requestTimeout;
    constructor(serverPath: string, serverArgs: string[], logger: Logger);
    onConnect(callback: () => void): void;
    onDisconnect(callback: () => void): void;
    onError(callback: (error: any) => void): void;
    connect(): Promise<void>;
    private handleMessage;
    private handleServerMessage;
    private sendMessage;
    private sendRequest;
    callTool(toolName: string, args: any): Promise<any>;
    listTools(): Promise<any>;
    getServerInfo(): Promise<any>;
    dispose(): void;
}
//# sourceMappingURL=transport.d.ts.map