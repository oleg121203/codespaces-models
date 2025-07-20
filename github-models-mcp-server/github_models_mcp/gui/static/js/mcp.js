/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/mcp.js */
// === ФУНКЦІЇ MCP ===

// Ініціалізація MCP панелі
function initializeMCPPanel() {
    console.log('🔧 initializeMCPPanel: Ініціалізація MCP панелі');
    
    // Перевіряємо, що всі елементи MCP панелі завантажені
    setTimeout(() => {
        const mcpEndpoint = document.getElementById('mcpEndpoint');
        const statusIcon = document.getElementById('statusIcon');
        const connectionStatus = document.getElementById('connectionStatus');
        const statusDetails = document.getElementById('statusDetails');
        const mcpAgentSelect = document.getElementById('mcpAgentSelect');
        
        if (mcpEndpoint && statusIcon && connectionStatus && statusDetails && mcpAgentSelect) {
            console.log('✅ initializeMCPPanel: Всі елементи MCP панелі знайдені');
            
            // Встановлюємо значення за замовчуванням
            if (!mcpEndpoint.value) {
                mcpEndpoint.value = 'http://localhost:3001';
            }
            
            // Ініціалізуємо статус
            updateMCPConnectionStatus();
        } else {
            console.warn('⚠️ initializeMCPPanel: Деякі елементи MCP панелі не знайдені:', {
                mcpEndpoint: !!mcpEndpoint,
                statusIcon: !!statusIcon,
                connectionStatus: !!connectionStatus,
                statusDetails: !!statusDetails,
                mcpAgentSelect: !!mcpAgentSelect
            });
        }
    }, 1000);
}

// Функція тестування MCP з'єднання
async function testMCPConnection() {
    console.log('🔧 testMCPConnection: Початок перевірки з\'єднання');
    
    const mcpEndpoint = document.getElementById('mcpEndpoint');
    const statusIcon = document.getElementById('statusIcon');
    const connectionStatus = document.getElementById('connectionStatus');
    const statusDetails = document.getElementById('statusDetails');
    
    if (!mcpEndpoint || !statusIcon || !connectionStatus || !statusDetails) {
        console.error('❌ testMCPConnection: Необхідні елементи не знайдені');
        return;
    }
    
    const endpoint = mcpEndpoint.value;
    console.log('🔧 testMCPConnection: Перевіряємо endpoint:', endpoint);
    
    // Показуємо процес підключення
    statusIcon.className = 'fas fa-spinner fa-spin';
    statusIcon.style.color = 'var(--warning-color)';
    connectionStatus.textContent = 'Підключення...';
    statusDetails.textContent = 'Перевіряємо з\'єднання з MCP сервером...';
    
    try {
        // Перевіряємо статус MCP сервера
        const response = await fetch('/api/server/status');
        const data = await response.json();
        
        if (data.status === 'running' || data.running) {
            // MCP сервер працює
            statusIcon.className = 'fas fa-check-circle';
            statusIcon.style.color = 'var(--success-color)';
            connectionStatus.textContent = 'Підключено до MCP сервера';
            statusDetails.textContent = `Сервер працює (PID: ${data.pid || data.details?.pid || 'невідомий'})`;
            window.NotificationManager.showNotification('success', '✅ MCP сервер доступний');
        } else {
            // MCP сервер не працює
            statusIcon.className = 'fas fa-times-circle';
            statusIcon.style.color = 'var(--danger-color)';
            connectionStatus.textContent = 'MCP сервер не запущений';
            statusDetails.textContent = 'Запустіть MCP сервер кнопкою "Запустити" у верхній панелі';
            window.NotificationManager.showNotification('warning', '⚠️ MCP сервер не запущений');
        }
    } catch (error) {
        statusIcon.className = 'fas fa-exclamation-triangle';
        statusIcon.style.color = 'var(--danger-color)';
        connectionStatus.textContent = 'Помилка підключення';
        statusDetails.textContent = `Помилка: ${error.message}`;
        window.NotificationManager.showNotification('error', '❌ Помилка підключення до MCP сервера');
    }
}

// Оновлення статусу MCP з'єднання
async function updateMCPConnectionStatus() {
    console.log('🔧 updateMCPConnectionStatus: Оновлення статусу з\'єднання');
    // Автоматично оновлюємо статус при відкритті MCP панелі
    setTimeout(() => {
        if (document.getElementById('mcpEndpoint')) {
            testMCPConnection();
        } else {
            console.warn('⚠️ updateMCPConnectionStatus: MCP елементи ще не доступні');
        }
    }, 500);
}

// Запуск MCP агента
async function runMCPAgent() {
    console.log('🔧 runMCPAgent: Запуск MCP агента');
    
    const agentSelectElement = document.getElementById('mcpAgentSelect');
    const mcpEndpointElement = document.getElementById('mcpEndpoint');
    
    if (!agentSelectElement || !mcpEndpointElement) {
        console.error('❌ runMCPAgent: Елементи MCP панелі не знайдені');
        window.NotificationManager.showNotification('error', '❌ Помилка: елементи MCP панелі не знайдені');
        return;
    }
    
    const agentType = agentSelectElement.value;
    const endpoint = mcpEndpointElement.value;
    
    console.log('🔧 runMCPAgent: Тип агента:', agentType, 'Endpoint:', endpoint);
    
    // Перевіряємо, що MCP сервер запущений
    try {
        const statusResponse = await fetch('/api/server/status');
        const statusData = await statusResponse.json();
        
        if (!(statusData.status === 'running' || statusData.running)) {
            window.NotificationManager.showNotification('error', '❌ Спочатку запустіть MCP сервер');
            return;
        }
    } catch (error) {
        window.NotificationManager.showNotification('error', '❌ Не вдається перевірити статус MCP сервера');
        return;
    }

    // Отримуємо контекст для агента
    const context = getCodeContext();
    
    // Параметри для різних типів агентів
    const agentConfigs = {
        'reasoning': {
            endpoint: '/api/reasoning/analyze',
            data: { 
                query: context.activeFile ? 
                    `Проаналізуй файл ${context.activeFile.name}` : 
                    'Проведи аналіз поточного проекту',
                context: context 
            },
            name: 'Reasoning Agent'
        },
        'ultra_deep': {
            endpoint: '/api/ultra-deep/analyze',
            data: { 
                project_path: context.activeFile?.path || '/workspaces/codespaces-models/github-models-mcp-server',
                goal: 'ультра-глибокий аналіз проекту'
            },
            name: 'Ultra Deep Analyzer'
        },
        'behavior_modeling': {
            endpoint: '/api/behavior/model',
            data: { 
                context: context,
                goals: ['аналіз поведінки', 'моделювання патернів']
            },
            name: 'Behavior Modeling Agent'
        },
        'code_generation': {
            endpoint: '/api/code/generate',
            data: { 
                requirements: context.activeFile ? 
                    `Згенеруй покращену версію файлу ${context.activeFile.name}` : 
                    'Створи базову структуру проекту',
                language: context.activeFile ? window.EditorManager.getLanguageFromFileName(context.activeFile.name) : 'python',
                context: context
            },
            name: 'Code Generation Agent'
        },
        'integrated': {
            endpoint: '/api/integrated/analyze',
            data: { 
                project_path: context.activeFile?.path || '/workspaces/codespaces-models/github-models-mcp-server',
                goal: 'інтегрований аналіз всіма агентами'
            },
            name: 'Інтегрований аналіз'
        },
        'multimodal': {
            endpoint: '/api/multimodal/analyze',
            data: { 
                context: context,
                task_types: ['architecture_analysis', 'code_optimization', 'security_review']
            },
            name: 'Мультимодальний аналіз'
        }
    };

    const config = agentConfigs[agentType];
    if (!config) {
        window.NotificationManager.showNotification('error', '❌ Невідомий тип агента');
        return;
    }

    window.NotificationManager.showNotification('info', `🚀 Запуск ${config.name}...`);
    
    // Додаємо повідомлення в чат про запуск агента
    if (window.ChatManager) {
        window.ChatManager.addChatMessage('assistant', `🤖 Запущено ${config.name}. Це може зайняти деякий час...`, false);
    }

    try {
        const response = await fetch(config.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(config.data)
        });

        const result = await response.json();

        if (result.success) {
            window.NotificationManager.showNotification('success', `✅ ${config.name} завершено`);
            
            // Додаємо результат в чат
            let resultText = '';
            if (typeof result.result === 'string') {
                resultText = result.result;
            } else if (result.results) {
                // Для інтегрованого або мультимодального аналізу
                resultText = Object.entries(result.results)
                    .map(([key, value]) => `**${key}:**\n${value}`)
                    .join('\n\n');
            } else {
                resultText = JSON.stringify(result.result, null, 2);
            }
            
            if (window.ChatManager) {
                window.ChatManager.addChatMessage('assistant', `✅ **${config.name} завершено:**\n\n${resultText}`, false);
            }
        } else {
            window.NotificationManager.showNotification('error', `❌ ${config.name}: ${result.error}`);
            if (window.ChatManager) {
                window.ChatManager.addChatMessage('assistant', `❌ Помилка ${config.name}: ${result.error}`, false);
            }
        }
    } catch (error) {
        window.NotificationManager.showNotification('error', `❌ Помилка виконання: ${error.message}`);
        if (window.ChatManager) {
            window.ChatManager.addChatMessage('assistant', `❌ Помилка виконання ${config.name}: ${error.message}`, false);
        }
    }
}

// Функція отримання контексту коду
function getCodeContext() {
    const context = {
        activeFile: null,
        currentCode: '',
        openFiles: [],
        fileStructure: []
    };

    // Активний файл та його контент
    if (window.activeTab) {
        context.activeFile = {
            name: window.activeTab.name,
            path: window.activeTab.path,
            content: window.monacoEditor ? window.monacoEditor.getValue() : '',
            language: window.EditorManager ? window.EditorManager.getLanguageFromFileName(window.activeTab.name) : 'plaintext'
        };
        context.currentCode = context.activeFile.content;
    }

    // Всі відкриті файли
    if (window.currentFiles) {
        Object.values(window.currentFiles).forEach(file => {
            context.openFiles.push({
                name: file.name,
                path: file.path,
                modified: file.modified
            });
        });
    }

    return context;
}

// Експортуємо функції
window.MCPManager = {
    initializeMCPPanel,
    testMCPConnection,
    updateMCPConnectionStatus,
    runMCPAgent,
    getCodeContext
};