const vscode = require('vscode');

async function testModelSelection() {
    try {
        console.log('🧪 Testing model selection...');
        
        // Проверяем, что расширение активно
        const extension = vscode.extensions.getExtension('copilot-mcp-enhanced');
        if (!extension) {
            console.log('❌ Extension not found');
            return;
        }
        
        if (!extension.isActive) {
            console.log('🔄 Activating extension...');
            await extension.activate();
        }
        
        console.log('✅ Extension is active');
        
        // Пытаемся выполнить команду
        try {
            await vscode.commands.executeCommand('copilot-mcp.selectModel');
            console.log('✅ Model selection command executed successfully');
        } catch (error) {
            console.log('❌ Failed to execute model selection:', error);
        }
        
        // Проверяем конфигурацию моделей
        const config = vscode.workspace.getConfiguration('copilot-mcp');
        const models = config.get('aiModels', {});
        console.log('📋 Available models:', Object.keys(models));
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

// Тест без vscode API
console.log('🧪 Testing basic functionality...');
console.log('✅ Node.js is working');
console.log('📝 This test would check model selection in VS Code context');

testModelSelection();
