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
            // Handle commands
            const command = request.command;
            if (command) {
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
                        response.markdown(`❌ Невідома команда: \`/${command}\``);
                }
                return;
            }

            // Якщо є активна модель, генеруємо відповідь через неї
            if (this.aiModelManager) {
                const activeModel = this.aiModelManager.getActiveModel();
                if (activeModel) {
                    try {
                        response.markdown(`🤖 **${activeModel.name}** обробляє ваш запит...\n\n`);

                        const modelResponse = await this.aiModelManager.generateResponse(
                            activeModel.id,
                            request.prompt,
                            { maxTokens: 1000, temperature: 0.7 },
                            token
                        );

                        response.markdown(`**Відповідь:**\n${modelResponse}\n\n`);
                        response.markdown(`---\n*Використана модель: ${activeModel.name}*`);
                        return;
                    } catch (error) {
                        response.markdown(`❌ Помилка генерації: ${error}\n\n`);
                    }
                }
            }

            // Fallback response
            await this.handleDefaultResponse(request, response);

        } catch (error) {
            response.markdown(`❌ Помилка: ${error}`);
        }
    }

    private async handleModelCommand(response: vscode.ChatResponseStream): Promise<void> {
        response.markdown('🤖 **Доступні моделі:**\n\n');

        if (this.aiModelManager) {
            const models = this.aiModelManager.getAvailableModels();
            const activeModel = this.aiModelManager.getActiveModel();

            if (models.length > 0) {
                models.forEach((model, index) => {
                    const isActive = activeModel?.id === model.id ? ' ✅' : '';
                    response.markdown(`${index + 1}. **${model.name}**${isActive}\n`);
                    response.markdown(`   - Provider: ${model.provider}\n`);
                    response.markdown(`   - Model: ${model.model}\n\n`);
                });

                response.markdown('💡 Використовуйте команду "Select Model" для зміни активної моделі');
            } else {
                response.markdown('❌ Немає доступних моделей\n');
            }
        } else {
            response.markdown('- GPT-4o (GitHub)\n');
            response.markdown('- GPT-4o Mini (GitHub)\n');
            response.markdown('- Llama 3.1 (GitHub)\n');
            response.markdown('\n💡 Використовуйте команду "Select Model"');
        }
    }

    private async handleAgentCommand(response: vscode.ChatResponseStream): Promise<void> {
        response.markdown('👥 **Доступні агенти MCP Enhanced:**\n\n');
        response.markdown('🔧 **Developer Agent**\n');
        response.markdown('   - Спеціалізація: Розробка коду\n');
        response.markdown('   - Навички: TypeScript, Python, JavaScript\n\n');

        response.markdown('📊 **Analyst Agent**\n');
        response.markdown('   - Спеціалізація: Аналіз даних та архітектури\n');
        response.markdown('   - Навички: Code review, оптимізація\n\n');

        response.markdown('💡 **Як перемкнутися:**\n');
        response.markdown('- Використовуйте команду "Select Agent"\n');
        response.markdown('- `@mcp Створи функцію` - використовувати активного агента');
    }

    private async handleTestCommand(response: vscode.ChatResponseStream): Promise<void> {
        response.markdown('🧪 **Тестування MCP Enhanced:**\n\n');

        if (this.aiModelManager) {
            const activeModel = this.aiModelManager.getActiveModel();
            if (activeModel) {
                response.markdown(`✅ Активна модель: ${activeModel.name}\n`);

                try {
                    const testResult = await this.aiModelManager.testModel(activeModel.id);
                    if (testResult) {
                        response.markdown('✅ Тест моделі пройдено успішно\n');
                    } else {
                        response.markdown('❌ Тест моделі не пройдено\n');
                    }
                } catch (error) {
                    response.markdown(`❌ Помилка тестування: ${error}\n`);
                }
            } else {
                response.markdown('❌ Немає активної моделі\n');
            }
        } else {
            response.markdown('❌ AIModelManager не ініціалізовано\n');
        }

        response.markdown('\n💡 Спробуйте: `@mcp Привіт!` для тестування генерації');
    }

    private async handleDefaultResponse(
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream
    ): Promise<void> {
        response.markdown('🤖 **MCP Enhanced Chat працює!**\n\n');
        response.markdown(`✅ Отримано повідомлення: "${request.prompt}"\n\n`);
        response.markdown('🔧 **Доступні команди:**\n');
        response.markdown('- `@mcp /model` - перегляд моделей AI\n');
        response.markdown('- `@mcp /agent` - перегляд агентів\n');
        response.markdown('- `@mcp /test` - тестування функціональності\n\n');
        response.markdown('💡 **Спробуйте:** `@mcp /model` або просто ставте питання!');
    }
}
