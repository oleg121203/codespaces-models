import * as vscode from 'vscode';
import { AIModelManager } from '../core/AIModelManager';

export class SimpleChatProvider {
    private aiModelManager?: AIModelManager;

    constructor(aiModelManager?: AIModelManager) {
        this.aiModelManager = aiModelManager;
    }

    async handleChatRequest(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        try {
            console.log('💬 SimpleChatProvider handling request:', request.prompt);
            
            // Handle commands
            const command = request.command;
            if (command) {
                console.log('🎯 Processing command:', command);
                switch (command) {
                    case 'model':
                        await this.handleModelCommand(response);
                        break;
                    case 'agent':
                        await this.handleAgentCommand(response);
                        break;
                    case 'test':
                        await this.handleTestCommand(response);
                        break;
                    default:
                        response.markdown(`❌ Невідома команда: \\\`/${command}\\\``);
                }
                return;
            }

            // Якщо є активна модель, генеруємо відповідь через неї
            if (this.aiModelManager) {
                const activeModel = this.aiModelManager.getActiveModel();
                console.log('🔍 Active model:', activeModel);
                
                if (activeModel) {
                    try {
                        response.markdown(`🤖 **${activeModel.name}** обробляє ваш запит...\\n\\n`);
                        
                        const modelResponse = await this.aiModelManager.generateResponse(
                            activeModel.id,
                            request.prompt,
                            { maxTokens: 1000, temperature: 0.7 },
                            token
                        );
                        
                        response.markdown(`**Відповідь:**\\n${modelResponse}\\n\\n`);
                        response.markdown(`---\\n*Використана модель: ${activeModel.name}*`);
                        return;
                    } catch (error) {
                        console.error('❌ Generation error:', error);
                        response.markdown(`❌ Помилка генерації: ${error}\\n\\n`);
                    }
                }
            }

            // Fallback response
            await this.handleDefaultResponse(request, response);

        } catch (error) {
            console.error('❌ Chat provider error:', error);
            response.markdown(`❌ Помилка: ${error}`);
        }
    }

    private async handleModelCommand(response: vscode.ChatResponseStream): Promise<void> {
        response.markdown('🤖 **Доступні моделі:**\\n\\n');
        
        if (this.aiModelManager) {
            const models = this.aiModelManager.getAvailableModels();
            const activeModel = this.aiModelManager.getActiveModel();
            
            if (models.length > 0) {
                models.forEach((model, index) => {
                    const isActive = activeModel?.id === model.id ? ' ✅' : '';
                    response.markdown(`${index + 1}. **${model.name}**${isActive}\\n`);
                    response.markdown(`   - Provider: ${model.provider}\\n`);
                    response.markdown(`   - Model: ${model.model}\\n\\n`);
                });
                
                response.markdown('💡 Використовуйте команду "Select Model" для зміни активної моделі');
            } else {
                response.markdown('❌ Немає доступних моделей\\n');
                response.markdown('💡 Використовуйте команду "Select Model" для створення моделі');
            }
        }
    }

    private async handleAgentCommand(response: vscode.ChatResponseStream): Promise<void> {
        response.markdown('👥 **Доступні агенти MCP Enhanced:**\\n\\n');
        response.markdown('🔧 **Developer Agent**\\n');
        response.markdown('   - Спеціалізація: Розробка коду\\n\\n');
        response.markdown('💡 Використовуйте команду "Select Agent"');
    }

    private async handleTestCommand(response: vscode.ChatResponseStream): Promise<void> {
        response.markdown('🧪 **Тестування MCP Enhanced:**\\n\\n');
        
        if (this.aiModelManager) {
            const activeModel = this.aiModelManager.getActiveModel();
            if (activeModel) {
                response.markdown(`✅ Активна модель: ${activeModel.name}\\n`);
                
                try {
                    response.markdown('🔄 Тестування моделі...\\n');
                    const testResult = await this.aiModelManager.testModel(activeModel.id);
                    if (testResult) {
                        response.markdown('✅ Тест моделі пройдено успішно\\n');
                    } else {
                        response.markdown('❌ Тест моделі не пройдено\\n');
                    }
                } catch (error) {
                    response.markdown(`❌ Помилка тестування: ${error}\\n`);
                }
            } else {
                response.markdown('❌ Немає активної моделі\\n');
            }
        }
        
        response.markdown('\\n💡 Спробуйте: \\\`@mcp Привіт!\\\` для тестування генерації');
    }

    private async handleDefaultResponse(
        request: vscode.ChatRequest, 
        response: vscode.ChatResponseStream
    ): Promise<void> {
        response.markdown('🤖 **MCP Enhanced Chat працює!**\\n\\n');
        response.markdown(`✅ Отримано повідомлення: "${request.prompt}"\\n\\n`);
        
        if (this.aiModelManager) {
            const activeModel = this.aiModelManager.getActiveModel();
            if (activeModel) {
                response.markdown(`🎯 **Активна модель:** ${activeModel.name}\\n\\n`);
            } else {
                response.markdown(`⚠️ **Немає активної моделі** - оберіть модель спочатку\\n\\n`);
            }
        }
        
        response.markdown('🔧 **Доступні команди:**\\n');
        response.markdown('- \\\`@mcp /model\\\` - перегляд моделей AI\\n');
        response.markdown('- \\\`@mcp /test\\\` - тестування\\n\\n');
        response.markdown('💡 **Спробуйте:** \\\`@mcp /model\\\` або просто ставте питання!');
    }
}
