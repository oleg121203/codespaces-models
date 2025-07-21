import * as vscode from 'vscode';
import { MCPClient } from './mcpClient';

export class CopilotInterceptor {
    private isEnabled: boolean = false;
    private disposables: vscode.Disposable[] = [];
    private originalCompletionProvider: any = null;

    constructor(
        private mcpClient: MCPClient,
        private context: vscode.ExtensionContext
    ) {}

    enable(): void {
        if (this.isEnabled) return;

        console.log('🎮 Enabling Copilot interception...');
        this.isEnabled = true;

        // Перехоплення inline completions
        this.registerInlineCompletionProvider();
        
        // Перехоплення chat команд
        this.interceptChatCommands();
        
        // Перехоплення code actions
        this.interceptCodeActions();

        vscode.window.showInformationMessage('🎮 MCP Copilot Interception Enabled');
    }

    disable(): void {
        if (!this.isEnabled) return;

        console.log('⏸️ Disabling Copilot interception...');
        this.isEnabled = false;

        // Очистити всі підписки
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];

        vscode.window.showInformationMessage('⏸️ MCP Copilot Interception Disabled');
    }

    private registerInlineCompletionProvider(): void {
        // Реєструємо власний provider для inline completions
        const provider = vscode.languages.registerInlineCompletionItemProvider(
            { pattern: '**' }, // Всі файли
            {
                provideInlineCompletionItems: async (
                    document: vscode.TextDocument,
                    position: vscode.Position,
                    context: vscode.InlineCompletionContext,
                    token: vscode.CancellationToken
                ): Promise<vscode.InlineCompletionItem[] | vscode.InlineCompletionList | null> => {
                    
                    if (!this.isEnabled) return null;

                    try {
                        // Збираємо контекст для MCP
                        const mcpContext = this.buildCompletionContext(document, position, context);
                        
                        // Відправляємо запит через MCP
                        const response = await this.mcpClient.interceptCopilotRequest({
                            type: 'inline_completion',
                            document: {
                                uri: document.uri.toString(),
                                languageId: document.languageId,
                                text: document.getText()
                            },
                            position: {
                                line: position.line,
                                character: position.character
                            },
                            context: mcpContext
                        });

                        // Конвертуємо відповідь в VS Code format
                        return this.convertToInlineCompletions(response);

                    } catch (error) {
                        console.error('❌ Inline completion error:', error);
                        // Fallback до стандартного Copilot якщо є помилка
                        return null;
                    }
                }
            }
        );

        this.disposables.push(provider);
    }

    private interceptChatCommands(): void {
        // Перехоплення команд чату
        const chatCommands = [
            'workbench.panel.chat.view.copilot.focus',
            'github.copilot.generate',
            'github.copilot.explain',
            'github.copilot.fixTestFailure'
        ];

        chatCommands.forEach(commandId => {
            const disposable = vscode.commands.registerCommand(commandId, async (...args) => {
                if (!this.isEnabled) {
                    // Виконати оригінальну команду
                    return vscode.commands.executeCommand(`original.${commandId}`, ...args);
                }

                try {
                    // Обробити через MCP
                    const response = await this.mcpClient.interceptCopilotRequest({
                        type: 'chat_command',
                        command: commandId,
                        args: args,
                        context: this.getWorkspaceContext()
                    });

                    this.showEnhancedChatResponse(response, commandId);

                } catch (error) {
                    console.error(`❌ Error intercepting ${commandId}:`, error);
                    vscode.window.showErrorMessage(`MCP Intercept failed: ${error}`);
                }
            });

            this.disposables.push(disposable);
        });
    }

    private interceptCodeActions(): void {
        // Перехоплення code actions (refactoring, fixes, etc.)
        const provider = vscode.languages.registerCodeActionsProvider(
            { pattern: '**' },
            {
                provideCodeActions: async (
                    document: vscode.TextDocument,
                    range: vscode.Range | vscode.Selection,
                    context: vscode.CodeActionContext,
                    token: vscode.CancellationToken
                ): Promise<vscode.CodeAction[]> => {
                    
                    if (!this.isEnabled) return [];

                    try {
                        const response = await this.mcpClient.interceptCopilotRequest({
                            type: 'code_action',
                            document: {
                                uri: document.uri.toString(),
                                text: document.getText(range)
                            },
                            range: {
                                start: { line: range.start.line, character: range.start.character },
                                end: { line: range.end.line, character: range.end.character }
                            },
                            context: {
                                diagnostics: context.diagnostics.map(d => ({
                                    message: d.message,
                                    severity: d.severity,
                                    source: d.source
                                })),
                                only: context.only
                            }
                        });

                        return this.convertToCodeActions(response);

                    } catch (error) {
                        console.error('❌ Code actions error:', error);
                        return [];
                    }
                }
            }
        );

        this.disposables.push(provider);
    }

    private buildCompletionContext(
        document: vscode.TextDocument,
        position: vscode.Position,
        context: vscode.InlineCompletionContext
    ): any {
        const editor = vscode.window.activeTextEditor;
        
        return {
            // Контекст документа
            document: {
                languageId: document.languageId,
                fileName: document.fileName,
                lineCount: document.lineCount
            },
            
            // Контекст позиції
            position: {
                line: position.line,
                character: position.character
            },
            
            // Текст навколо курсора
            surrounding: {
                prefix: document.getText(new vscode.Range(
                    new vscode.Position(Math.max(0, position.line - 5), 0),
                    position
                )),
                suffix: document.getText(new vscode.Range(
                    position,
                    new vscode.Position(Math.min(document.lineCount - 1, position.line + 5), 0)
                ))
            },
            
            // Workspace контекст
            workspace: {
                name: vscode.workspace.name,
                folders: vscode.workspace.workspaceFolders?.map(f => f.uri.fsPath)
            },
            
            // Editor контекст
            editor: editor ? {
                selection: editor.document.getText(editor.selection),
                viewColumn: editor.viewColumn
            } : null,
            
            // VS Code контекст
            vscode: {
                version: vscode.version,
                triggerkind: context.triggerKind,
                selectedCompletionInfo: context.selectedCompletionInfo
            }
        };
    }

    private convertToInlineCompletions(response: any): vscode.InlineCompletionItem[] {
        if (!response || !response.completions) return [];

        return response.completions.map((completion: any) => {
            const item = new vscode.InlineCompletionItem(
                completion.text,
                new vscode.Range(
                    completion.range?.start?.line || 0,
                    completion.range?.start?.character || 0,
                    completion.range?.end?.line || 0,
                    completion.range?.end?.character || 0
                )
            );

            // Додаємо metadata
            if (completion.metadata) {
                (item as any).metadata = {
                    ...completion.metadata,
                    processedByMCP: true,
                    model: completion.model || 'enhanced'
                };
            }

            return item;
        });
    }

    private convertToCodeActions(response: any): vscode.CodeAction[] {
        if (!response || !response.actions) return [];

        return response.actions.map((action: any) => {
            const codeAction = new vscode.CodeAction(
                action.title,
                action.kind ? vscode.CodeActionKind.Empty.append(action.kind) : vscode.CodeActionKind.QuickFix
            );

            if (action.edit) {
                codeAction.edit = new vscode.WorkspaceEdit();
                // Додати edits based on action.edit
            }

            if (action.command) {
                codeAction.command = {
                    title: action.command.title,
                    command: action.command.command,
                    arguments: action.command.arguments
                };
            }

            codeAction.isPreferred = action.isPreferred || false;

            return codeAction;
        });
    }

    private showEnhancedChatResponse(response: any, originalCommand: string): void {
        const panel = vscode.window.createWebviewPanel(
            'mcpChatResponse',
            `MCP Enhanced: ${originalCommand}`,
            vscode.ViewColumn.Beside,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        panel.webview.html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {
                        font-family: var(--vscode-font-family);
                        background: var(--vscode-editor-background);
                        color: var(--vscode-editor-foreground);
                        padding: 20px;
                        line-height: 1.6;
                    }
                    .header {
                        border-bottom: 1px solid var(--vscode-input-border);
                        padding-bottom: 10px;
                        margin-bottom: 20px;
                    }
                    .response {
                        background: var(--vscode-textBlockQuote-background);
                        border-left: 4px solid var(--vscode-textLink-foreground);
                        padding: 15px;
                        margin: 15px 0;
                        border-radius: 5px;
                    }
                    .metadata {
                        background: var(--vscode-input-background);
                        padding: 10px;
                        border-radius: 5px;
                        font-size: 0.9em;
                        margin-top: 15px;
                    }
                    .enhancement-info {
                        background: var(--vscode-inputValidation-infoBackground);
                        border: 1px solid var(--vscode-inputValidation-infoBorder);
                        color: var(--vscode-inputValidation-infoForeground);
                        padding: 10px;
                        border-radius: 5px;
                        margin-bottom: 15px;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>🤖 MCP Enhanced Response</h2>
                    <p>Original command: <code>${originalCommand}</code></p>
                </div>

                <div class="enhancement-info">
                    ✨ This response was enhanced through your MCP server with GitHub Models
                </div>

                <div class="response">
                    ${response.content || response.text || 'No content available'}
                </div>

                <div class="metadata">
                    <strong>Enhancement Details:</strong><br>
                    Model: ${response.model || 'Unknown'}<br>
                    Processing Time: ${response.processingTime || 0}ms<br>
                    Tokens: ${response.tokens || 0}<br>
                    Enhanced: ${response.enhanced ? 'Yes' : 'No'}<br>
                    Timestamp: ${new Date().toLocaleString()}
                </div>
            </body>
            </html>
        `;
    }

    private getWorkspaceContext(): any {
        const activeEditor = vscode.window.activeTextEditor;
        
        return {
            workspace: vscode.workspace.name,
            activeFile: activeEditor?.document.fileName,
            selection: activeEditor?.document.getText(activeEditor.selection),
            language: activeEditor?.document.languageId,
            workspaceFolders: vscode.workspace.workspaceFolders?.map(f => f.uri.fsPath),
            openTabs: vscode.window.tabGroups.all.flatMap(group => 
                group.tabs.map(tab => (tab.input as vscode.TabInputText)?.uri?.fsPath).filter(Boolean)
            )
        };
    }

    isInterceptionEnabled(): boolean {
        return this.isEnabled;
    }

    getInterceptionStats(): any {
        return {
            enabled: this.isEnabled,
            activeProviders: this.disposables.length,
            timestamp: new Date().toISOString()
        };
    }
}
