const vscode = require('vscode');

async function checkModels() {
    try {
        // Перевірка через Copilot API
        const extension = vscode.extensions.getExtension('mcp-enhanced.copilot-mcp-enhanced');
        if (extension) {
            await extension.activate();
            console.log('✅ Розширення активоване');
        }
        
        // Отримання доступних моделей
        const models = await vscode.commands.executeCommand('copilot.getModels');
        console.log(`Знайдено моделей: ${models?.length || 0}`);
        models?.forEach((model, index) => {
            console.log(`${index + 1}. ${model.name || model.id}`);
        });
    } catch (error) {
        console.error('Помилка:', error.message);
    }
}

checkModels();
