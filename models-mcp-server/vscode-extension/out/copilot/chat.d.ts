import * as vscode from 'vscode';
import { MCPClient } from '../mcp/client';
import { Logger } from '../utils/logging';
export interface ChatCommand {
    name: string;
    description: string;
    handler: (request: vscode.ChatRequest, context: vscode.ChatContext, stream: vscode.ChatResponseStream, token: vscode.CancellationToken) => Promise<void>;
}
export declare class ModelsChatParticipant {
    private mcpClient;
    private logger;
    private commands;
    constructor(mcpClient: MCPClient, logger: Logger);
    private registerCommands;
    handleChatRequest(request: vscode.ChatRequest, context: vscode.ChatContext, stream: vscode.ChatResponseStream, token: vscode.CancellationToken): Promise<void>;
    private handleInference;
    private handleCompare;
    private handleRate;
    private handleConfigure;
    private handleAnalyzeImage;
    private handleHelp;
    provideFollowups(result: vscode.ChatResult, context: vscode.ChatContext, token: vscode.CancellationToken): Promise<vscode.ChatFollowup[]>;
}
//# sourceMappingURL=chat.d.ts.map