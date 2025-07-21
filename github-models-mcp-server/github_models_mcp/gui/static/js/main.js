/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/main.js */
// === ОСНОВНА ІНІЦІАЛІЗАЦІЯ ДОДАТКУ ===

// Глобальні змінні
let socket;
let monacoEditor;
let currentFiles = {};
let activeTab = null;
let advancedChatManager;
let mcpPanel;

// Ініціалізація
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 GitHub Models MCP Server GUI завантажений!');
    
    // Ініціалізація компонентів
    initializeSocket();
    initializeMonacoEditor();
    initializeStatusBar();
    
    // Ініціалізація нових компонентів
    if (window.AdvancedChatManager) {
        advancedChatManager = new window.AdvancedChatManager();
    }
    
    if (window.MCPDeepThinkingPanel) {
        mcpPanel = new window.MCPDeepThinkingPanel();
    }
    
    // Ініціалізація менеджерів
    if (window.SidebarManager) {
        window.SidebarManager.initializeSidebar();
    }
    
    if (window.FileManager) {
        window.FileManager.loadFileTree();
    }
    
    if (window.ServerManager) {
        window.ServerManager.updateServerStatus();
    }
    
    if (window.ChatManager) {
        window.ChatManager.initializeChatControls();
    }
    
    if (window.ResizersManager) {
        window.ResizersManager.initializePanelResizers();
    }
    
    if (window.KeyboardManager) {
        window.KeyboardManager.initializeKeyboardShortcuts();
    }
    
    if (window.PanelManager) {
        window.PanelManager.initializePanelStates();
    }
    
    if (window.MCPManager) {
        window.MCPManager.initializeMCPPanel();
    }
    
    // Примусово показуємо праву панель з чатом
    setTimeout(() => {
        console.log('🔄 Примусове відображення правої панелі...');
        console.log('📊 PanelManager доступний:', !!window.PanelManager);
        console.log('📊 AdvancedChatManager доступний:', !!window.AdvancedChatManager);
        
        if (window.PanelManager) {
            window.PanelManager.showRightPanel('chat');
        } else {
            console.error('❌ PanelManager не знайдений!');
        }
    }, 100);
    
    // Додаткова перевірка через 1 секунду
    setTimeout(() => {
        console.log('🔍 Перевірка через 1 секунду...');
        const chatContainer = document.getElementById('advancedChatContainer');
        const rightPanelContent = document.getElementById('rightPanelContent');
        
        console.log('📊 Chat container:', !!chatContainer);
        console.log('📊 Right panel content:', !!rightPanelContent);
        
        if (rightPanelContent) {
            console.log('📄 Right panel HTML:', rightPanelContent.innerHTML.substring(0, 200));
        }
        
        // Якщо чат не ініціалізований, спробуємо ще раз
        if (!chatContainer && window.AdvancedChatManager) {
            console.log('🔄 Повторна ініціалізація чату...');
            window.PanelManager?.showRightPanel('chat');
        }
    }, 1000);
    
    // Ініціалізація режиму чату за замовчуванням
    setTimeout(() => {
        console.log('🔄 Ініціалізація режиму чату через 2 секунди...');
        console.log('📊 ChatManager доступний:', !!window.ChatManager);
        console.log('📊 AdvancedChatManager доступний:', !!window.AdvancedChatManager);
        
        if (window.ChatManager) {
            window.ChatManager.switchChatMode('direct');
        }
        
        // Додаткова перевірка чату
        const rightPanelTitle = document.getElementById('rightPanelTitle');
        const rightPanelContent = document.getElementById('rightPanelContent');
        
        console.log('📄 Panel title:', rightPanelTitle?.textContent);
        console.log('📄 Panel content HTML:', rightPanelContent?.innerHTML.substring(0, 100));
        
        // Якщо чат не завантажений, примусово завантажуємо
        if (rightPanelTitle?.textContent === 'Розширений чат' && 
            !document.getElementById('advancedChatContainer')) {
            console.log('🔄 Примусова ініціалізація чату...');
            if (window.PanelManager) {
                window.PanelManager.showRightPanel('chat');
            }
        }
    }, 2000);
    
    // Додаткова перевірка через 5 секунд
    setTimeout(() => {
        console.log('🔍 Фінальна перевірка через 5 секунд...');
        
        const chatContainer = document.getElementById('advancedChatContainer');
        const rightPanelContent = document.getElementById('rightPanelContent');
        
        if (!chatContainer && rightPanelContent) {
            console.log('❌ Чат не ініціалізований! Виконуємо emergency init...');
            
            // Emergency ініціалізація
            rightPanelContent.innerHTML = `
                <div id="advancedChatContainer" class="advanced-chat-container">
                    <div style="padding: 20px; text-align: center;">
                        <h3>🤖 GitHub Models MCP Server</h3>
                        <p>Ініціалізація чату...</p>
                        <div class="loading-spinner" style="margin: 20px auto; width: 40px; height: 40px; border: 4px solid #333; border-top: 4px solid #007acc; border-radius: 50%; animation: spin 1s linear infinite;"></div>
                    </div>
                </div>
            `;
            
            // Ініціалізація чату, якщо він ще не готовий
            const newChatContainer = document.getElementById('advancedChatContainer');
            if (newChatContainer && !newChatContainer.querySelector('.advanced-chat-container')) {
                console.log('Ініціалізація AdvancedChatManager...');
                if (window.AdvancedChatManager) {
                    window.AdvancedChatManager.initialize('advancedChatContainer');
                } else {
                    console.error('AdvancedChatManager не знайдено.');
                }
            } else {
                console.log('✅ Чат успішно ініціалізований!');
            }
        }
    }, 5000);

    // CSS для анімації завантаження
    const style = document.createElement('style');
    style.textContent = `
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);
    
    // Оновлення статусу кожні 5 секунд
    setInterval(() => {
        if (window.ServerManager) {
            window.ServerManager.updateServerStatus();
        }
    }, 5000);
});

// Ініціалізація WebSocket з'єднання
function initializeSocket() {
    socket = io();
    
    socket.on('connected', function(data) {
        console.log('Підключено до сервера:', data.message);
    });
    
    socket.on('status_update', function(data) {
        if (window.ServerManager) {
            window.ServerManager.updateServerStatusDisplay(data);
        }
    });
    
    // Обробники чату
    socket.on('response', function(data) {
        if (window.ChatManager) {
            window.ChatManager.removeLoadingMessage();
            if (data.type === 'simple_chat') {
                window.ChatManager.addChatMessage('assistant', data.message);
            } else if (data.data && data.data.result) {
                window.ChatManager.addChatMessage('assistant', data.data.result);
            } else {
                window.ChatManager.addChatMessage('assistant', 'Отримано відповідь від агента');
            }
        }
    });
    
    socket.on('error', function(data) {
        if (window.ChatManager) {
            window.ChatManager.removeLoadingMessage();
            window.ChatManager.addChatMessage('assistant', `❌ Помилка: ${data.message}`);
        }
        console.error('Socket error:', data);
    });
    
    socket.on('chat_response', function(data) {
        if (window.ChatManager) {
            window.ChatManager.removeLoadingMessage();
            window.ChatManager.addChatMessage('assistant', data.message);
        }
    });
    
    socket.on('chat_error', function(data) {
        if (window.ChatManager) {
            window.ChatManager.removeLoadingMessage();
            window.ChatManager.addChatMessage('assistant', `❌ Помилка: ${data.error}`);
        }
    });
    
    // Обробники Deep Agent
    socket.on('agent_started', function(data) {
        if (window.AgentManager) {
            window.AgentManager.updateAgentUI(true, 'planning', 'Агент розпочав роботу...', '0/6');
            window.AgentManager.addAgentLog(`🚀 ${data.message}`);
        }
    });
    
    socket.on('agent_progress', function(data) {
        if (window.AgentManager) {
            const phaseEmojis = {
                'planning': '📋',
                'analyzing': '🔍', 
                'implementing': '⚡',
                'reviewing': '✅'
            };
            
            const phaseNames = {
                'planning': 'Планування',
                'analyzing': 'Аналіз',
                'implementing': 'Реалізація', 
                'reviewing': 'Перевірка'
            };
            
            const emoji = phaseEmojis[data.phase] || '🤖';
            const phaseName = phaseNames[data.phase] || data.phase;
            
            window.AgentManager.updateAgentUI(true, data.phase, `${emoji} ${phaseName}`, data.progress || `${data.iteration}/6`);
            window.AgentManager.addAgentLog(`${emoji} ${data.message}`);
            
            if (data.details) {
                window.AgentManager.addAgentLog(`<details style="margin: 5px 0;"><summary>Детальний звіт:</summary><pre style="white-space: pre-wrap; font-size: 10px;">${data.details}</pre></details>`);
            }
        }
    });
    
    socket.on('agent_stopped', function(data) {
        if (window.AgentManager) {
            window.AgentManager.updateAgentUI(false, 'stopped', 'Зупинено', '');
            window.AgentManager.addAgentLog(`🛑 ${data.message}`);
        }
    });
    
    socket.on('agent_error', function(data) {
        if (window.AgentManager) {
            window.AgentManager.updateAgentUI(false, 'error', 'Помилка', '');
            window.AgentManager.addAgentLog(`❌ ${data.error}`);
        }
        alert('Помилка Deep Agent: ' + data.error);
    });
}

// Ініціалізація Monaco Editor
function initializeMonacoEditor() {
    if (window.EditorManager) {
        window.EditorManager.initializeMonacoEditor();
    }
}

// Ініціалізація статус бару
function initializeStatusBar() {
    const statusBar = {
        updateMCPStatus: function(status, message) {
            const indicator = document.getElementById('mcpIndicator');
            const statusText = document.getElementById('mcpServerStatus').querySelector('span');
            
            if (indicator && statusText) {
                indicator.className = `model-indicator ${status}`;
                statusText.textContent = `MCP Server: ${message}`;
            }
        },
        
        updateGitHubStatus: function(status) {
            const indicator = document.getElementById('githubIndicator');
            const statusText = document.getElementById('githubStatus').querySelector('span');
            
            if (indicator && statusText) {
                indicator.className = `model-indicator ${status ? 'online' : 'offline'}`;
                statusText.textContent = `GitHub Models: ${status ? 'Connected' : 'Disconnected'}`;
            }
        },
        
        updateCurrentModel: function(model) {
            const modelText = document.getElementById('currentModel').querySelector('span');
            if (modelText) {
                modelText.textContent = model;
            }
        },
        
        updateCurrentFile: function(filename) {
            const fileText = document.getElementById('currentFile').querySelector('span');
            if (fileText) {
                fileText.textContent = filename || 'No file';
            }
        },
        
        updatePosition: function(line, column) {
            const positionText = document.getElementById('lineColumn').querySelector('span');
            if (positionText) {
                positionText.textContent = `Ln ${line}, Col ${column}`;
            }
        },
        
        updateLanguage: function(language) {
            const langText = document.getElementById('language').querySelector('span');
            if (langText) {
                langText.textContent = language;
            }
        }
    };
    
    // Зробити доступним глобально
    window.StatusBar = statusBar;
    
    // Ініціальне оновлення
    statusBar.updateMCPStatus('offline', 'Disconnected');
    statusBar.updateGitHubStatus(false);
}

// === ФУНКЦІЇ ДЛЯ MCP ПАНЕЛІ ===

function toggleMCPPanel() {
    if (mcpPanel) {
        mcpPanel.toggle();
        
        // Оновити стан кнопки в тулбарі
        const btn = document.getElementById('mcpPanelBtn');
        if (btn) {
            btn.classList.toggle('active', mcpPanel.isVisible);
        }
    }
}

// Функція для запуску MCP deep thinking з чату
function startMCPThinking(message) {
    if (mcpPanel) {
        mcpPanel.startThinking(message);
    }
}

// Функція для додавання кроку мислення
function addMCPThinkingStep(step) {
    if (mcpPanel) {
        mcpPanel.addThinkingStep(step);
    }
}

// Функція для завершення MCP мислення
function finishMCPThinking(result) {
    if (mcpPanel) {
        mcpPanel.finishThinking(result);
    }
}

// Обробка ResizeObserver помилок (подавлення)
window.addEventListener('error', function(e) {
    if (e.message && e.message.includes('ResizeObserver loop completed with undelivered notifications')) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }
});

// Глобальні функції для сумісності
window.socket = socket;
window.monacoEditor = monacoEditor;
window.currentFiles = currentFiles;
window.activeTab = activeTab;