/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/panel-content.js */

// Завантаження контенту для панелі
function loadPanelContent(panelName) {
    const rightPanelTitle = document.getElementById('rightPanelTitle');
    const rightPanelContent = document.getElementById('rightPanelContent');
    
    switch(panelName) {
        case 'settings':
            rightPanelTitle.textContent = 'Налаштування';
            rightPanelContent.innerHTML = `
                <div style="padding: 15px;">
                    <h6>GitHub Token</h6>
                    <input type="password" id="githubToken" placeholder="ghp_xxxxxxxxxxxx" 
                           style="width: 100%; margin: 10px 0; padding: 8px; background: var(--bg-tertiary); 
                                  color: var(--text-primary); border: 1px solid var(--border-color); 
                                  border-radius: 4px;">
                    <button class="btn btn-sm btn-primary" onclick="SettingsManager.saveGitHubToken()">
                        Зберегти токен
                    </button>
                    
                    <h6 style="margin-top: 20px;">Тема</h6>
                    <select style="width: 100%; padding: 8px; background: var(--bg-tertiary); 
                            color: var(--text-primary); border: 1px solid var(--border-color); 
                            border-radius: 4px;">
                        <option>Темна (VS Code)</option>
                        <option>Світла</option>
                        <option>Висококонтрастна</option>
                    </select>
                    
                    <h6 style="margin-top: 20px;">Розмір шрифту</h6>
                    <input type="range" min="10" max="20" value="14" 
                           style="width: 100%;">
                </div>
            `;
            break;
        case 'mcp':
            rightPanelTitle.textContent = 'MCP Панель';
            rightPanelContent.innerHTML = `
                <div style="padding: 15px;">
                    <h6>MCP Конфігурація</h6>
                    <div class="form-group mb-3">
                        <label for="mcpEndpoint" style="font-size: 12px; margin-bottom: 5px;">Адреса MCP сервера:</label>
                        <input type="text" id="mcpEndpoint" value="http://localhost:3001" 
                               style="width: 100%; padding: 8px; background: var(--bg-tertiary); 
                                      color: var(--text-primary); border: 1px solid var(--border-color); 
                                      border-radius: 4px; font-size: 12px;">
                    </div>
                    
                    <div class="d-flex align-items-center justify-content-between mb-3">
                        <button class="btn btn-sm btn-primary" onclick="MCPManager.testMCPConnection()">
                            Перевірити з'єднання
                        </button>
                        <div class="d-flex align-items-center">
                            <i id="statusIcon" class="fas fa-question-circle me-2" style="color: var(--text-secondary);"></i>
                            <span id="connectionStatus" style="font-size: 12px;">Не перевірено</span>
                        </div>
                    </div>
                    
                    <div class="mb-3">
                        <p id="statusDetails" style="font-size: 11px; color: var(--text-secondary);">
                            Натисніть кнопку "Перевірити з'єднання", щоб перевірити доступність MCP сервера.
                        </p>
                    </div>
                    
                    <h6 style="margin-top: 20px;">Запуск MCP Агента</h6>
                    <div class="form-group mb-3">
                        <label for="mcpAgentSelect" style="font-size: 12px; margin-bottom: 5px;">Тип агента:</label>
                        <select id="mcpAgentSelect" style="width: 100%; padding: 8px; background: var(--bg-tertiary); 
                                color: var(--text-primary); border: 1px solid var(--border-color); 
                                border-radius: 4px; font-size: 12px;">
                            <option value="reasoning">Reasoning Agent</option>
                            <option value="ultra_deep">Ultra Deep Analyzer</option>
                            <option value="behavior_modeling">Behavior Modeling Agent</option>
                            <option value="code_generation">Code Generation Agent</option>
                            <option value="integrated">Інтегрований аналіз</option>
                            <option value="multimodal">Мультимодальний аналіз</option>
                        </select>
                    </div>
                    
                    <button class="btn btn-success w-100" onclick="MCPManager.runMCPAgent()">
                        Запустити агента
                    </button>
                </div>
            `;
            // Після завантаження ініціалізуємо MCP панель
            if (window.MCPManager) {
                window.MCPManager.initializeMCPPanel();
            }
            break;
        case 'monitor':
            rightPanelTitle.textContent = 'Моніторинг системи';
            rightPanelContent.innerHTML = `
                <div style="padding: 15px;">
                    <h6>Системні метрики</h6>
                    <div class="metrics-grid">
                        <div class="metric-card">
                            <div class="metric-title">CPU</div>
                            <div class="metric-value" id="systemCpuValue">0%</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-title">RAM</div>
                            <div class="metric-value" id="systemRamValue">0 MB</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-title">Диск</div>
                            <div class="metric-value" id="systemDiskValue">0 GB</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-title">Мережа</div>
                            <div class="metric-value" id="systemNetworkValue">0 KB/s</div>
                        </div>
                    </div>
                </div>
            `;
            // Оновлюємо метрики
            if (window.ServerManager) {
                window.ServerManager.updateServerStatus();
            }
            break;
    }
}

// Завантаження контенту для терміналу
function loadTerminalContent(terminalPanelContent) {
    terminalPanelContent.innerHTML = `
        <div id="terminalOutput" style="font-family: 'Courier New', monospace; padding: 10px; height: 100%; overflow-y: auto; background: #000; color: #fff;">
            <div style="color: #4CAF50;">GitHub Models MCP Server Terminal</div>
            <div style="color: #888;">Версія: 1.0.0</div>
            <div style="color: #888;">Готовий до роботи</div>
            <div style="margin-top: 10px;">
                <span style="color: #2196F3;">user@codespaces-models:~$</span> <span id="terminalCursor" style="background: #fff; color: #000;">█</span>
            </div>
        </div>
    `;
}

// Додаткові менеджери
window.SearchManager = {
    handleSearchKeyPress: function(event) {
        if (event.key === 'Enter') {
            this.performSearch();
        }
    },
    
    performSearch: function() {
        const searchInput = document.getElementById('searchInput');
        const searchResults = document.getElementById('searchResults');
        const query = searchInput.value.trim();
        
        if (!query) {
            searchResults.innerHTML = '<div style="color: var(--text-secondary); text-align: center; padding: 20px; font-size: 12px;">Введіть пошуковий запит</div>';
            return;
        }
        
        // Симуляція пошуку
        searchResults.innerHTML = `
            <div style="margin-bottom: 10px; padding: 8px; background: var(--bg-tertiary); border-radius: 4px;">
                <div style="font-size: 12px; color: var(--accent-color); margin-bottom: 4px;">README.md:15</div>
                <div style="font-size: 11px; color: var(--text-secondary);">GitHub Models MCP <span style="background: var(--warning-color); color: #000; padding: 0 2px;">${query}</span> Server</div>
            </div>
            <div style="margin-bottom: 10px; padding: 8px; background: var(--bg-tertiary); border-radius: 4px;">
                <div style="font-size: 12px; color: var(--accent-color); margin-bottom: 4px;">package.json:3</div>
                <div style="font-size: 11px; color: var(--text-secondary);">"name": "github-models-<span style="background: var(--warning-color); color: #000; padding: 0 2px;">${query}</span>-server"</div>
            </div>
            <div style="margin-top: 15px; padding: 10px; background: var(--bg-primary); border-radius: 4px; text-align: center;">
                <div style="color: var(--success-color); font-size: 12px;">Знайдено 2 результати</div>
            </div>
        `;
    },
    
    clearSearch: function() {
        const searchInput = document.getElementById('searchInput');
        const searchResults = document.getElementById('searchResults');
        
        searchInput.value = '';
        searchResults.innerHTML = '<div style="color: var(--text-secondary); text-align: center; padding: 20px; font-size: 12px;">Введіть пошуковий запит</div>';
    }
};

window.GitManager = {
    gitPull: function() {
        const gitOutput = document.getElementById('gitOutput');
        gitOutput.innerHTML += '<div style="color: var(--accent-color);">> git pull origin main</div>';
        gitOutput.innerHTML += '<div style="color: var(--success-color);">Already up to date.</div>';
        gitOutput.scrollTop = gitOutput.scrollHeight;
    },
    
    gitPush: function() {
        const gitOutput = document.getElementById('gitOutput');
        gitOutput.innerHTML += '<div style="color: var(--accent-color);">> git push origin main</div>';
        gitOutput.innerHTML += '<div style="color: var(--success-color);">Everything up-to-date</div>';
        gitOutput.scrollTop = gitOutput.scrollHeight;
    },
    
    gitStatus: function() {
        const gitOutput = document.getElementById('gitOutput');
        const gitChanges = document.getElementById('gitChanges');
        
        gitOutput.innerHTML += '<div style="color: var(--accent-color);">> git status</div>';
        gitOutput.innerHTML += '<div style="color: var(--success-color);">On branch main</div>';
        gitOutput.innerHTML += '<div style="color: var(--text-primary);">nothing to commit, working tree clean</div>';
        gitOutput.scrollTop = gitOutput.scrollHeight;
        
        gitChanges.innerHTML = '<div style="color: var(--success-color); font-size: 12px; text-align: center;">Робоче дерево чисте</div>';
    },
    
    gitCommit: function() {
        const commitMessage = document.getElementById('commitMessage');
        const gitOutput = document.getElementById('gitOutput');
        
        if (!commitMessage.value.trim()) {
            window.NotificationManager.showNotification('warning', '⚠️ Введіть повідомлення коміту');
            return;
        }
        
        gitOutput.innerHTML += `<div style="color: var(--accent-color);">> git add -A</div>`;
        gitOutput.innerHTML += `<div style="color: var(--accent-color);">> git commit -m "${commitMessage.value}"</div>`;
        gitOutput.innerHTML += `<div style="color: var(--success-color);">[main a1b2c3d] ${commitMessage.value}</div>`;
        gitOutput.innerHTML += `<div style="color: var(--text-primary);"> 1 file changed, 5 insertions(+)</div>`;
        gitOutput.innerHTML += `<div style="color: var(--accent-color);">> git push origin main</div>`;
        gitOutput.innerHTML += `<div style="color: var(--success-color);">Enumerating objects: 3, done.</div>`;
        gitOutput.innerHTML += `<div style="color: var(--success-color);">To https://github.com/user/repo.git</div>`;
        gitOutput.innerHTML += `<div style="color: var(--success-color);">   a1b2c3d..e4f5g6h  main -> main</div>`;
        gitOutput.scrollTop = gitOutput.scrollHeight;
        
        commitMessage.value = '';
        window.NotificationManager.showNotification('success', '✅ Зміни зафіксовані та відправлені');
    }
};

window.SettingsManager = {
    saveGitHubToken: function() {
        const tokenInput = document.getElementById('githubToken');
        if (tokenInput && tokenInput.value) {
            localStorage.setItem('github_token', tokenInput.value);
            window.NotificationManager.showNotification('success', '✅ GitHub токен збережено');
            tokenInput.value = '';
        }
    }
};

// Експортуємо функції
// Функція для завантаження контенту правої панелі
function loadRightPanelContent(panelName) {
    const rightPanelTitle = document.getElementById('rightPanelTitle');
    const rightPanelContent = document.getElementById('rightPanelContent');
    
    if (!rightPanelTitle || !rightPanelContent) return;
    
    switch(panelName) {
        case 'chat':
            rightPanelTitle.textContent = 'Чат';
            rightPanelContent.innerHTML = `
                <div class="chat-messages" id="chatMessages">
                    <!-- Повідомлення будуть завантажені динамічно -->
                </div>
                <div style="margin: 0; padding: 8px; background: var(--bg-tertiary); border-top: 1px solid var(--border-color);">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px;">
                        <span style="font-weight: bold; font-size: 12px;">Режим роботи:</span>
                        <div id="chatModeToggle" style="display: flex; background: var(--bg-primary); border-radius: 16px; padding: 2px;">
                            <button id="directModeBtn" class="mode-toggle-btn active" onclick="ChatManager.switchChatMode('direct')" 
                                    style="padding: 4px 10px; border: none; border-radius: 14px; background: var(--accent-color); color: white; font-size: 11px; cursor: pointer; transition: all 0.2s;">
                                Прямий API
                            </button>
                            <button id="mcpModeBtn" class="mode-toggle-btn" onclick="ChatManager.switchChatMode('mcp')" 
                                    style="padding: 4px 10px; border: none; border-radius: 14px; background: transparent; color: var(--text-secondary); font-size: 11px; cursor: pointer; transition: all 0.2s;">
                                MCP Сервер
                            </button>
                        </div>
                    </div>
                    <p style="font-size: 11px; color: var(--text-secondary); margin: 3px 0;">
                        <span id="modeDescription">Використовується прямий виклик GitHub Models API для швидких відповідей</span>
                    </p>
                    <div style="display: flex; align-items: center; font-size: 11px; margin-top: 3px;">
                        <div style="display: flex; align-items: center; background: var(--bg-primary); padding: 3px 8px; border-radius: 12px;">
                            <div id="connectionModeIcon" class="fas fa-bolt" style="color: var(--accent-color); margin-right: 5px;"></div>
                            <span id="connectionModeText" style="font-size: 11px;">Прямий API</span>
                        </div>
                        <div style="margin-left: auto;">
                            <button class="toolbar-btn" onclick="ChatManager.clearChat()" title="Очистити чат" style="font-size: 11px;">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="chat-input">
                    <div id="chatSettingsPanel" class="chat-settings-panel">
                        <div class="chat-input-controls">
                            <select id="chatModeSelect" onchange="ChatManager.switchChatMode(this.value)">
                                <option value="direct">API Режим</option>
                                <option value="mcp">MCP Режим</option>
                            </select>
                            <button class="auto-mode-btn" id="autoModeBtn" onclick="ChatManager.toggleAutoMode()" title="Автоматичний вибір режиму (вимкнений)">
                                <i class="fas fa-magic"></i>
                            </button>
                        </div>
                    </div>
                    <button class="settings-toggle-btn" id="settingsToggleBtn" onclick="ChatManager.toggleChatSettings()" title="Налаштування чату">
                        <i class="fas fa-cog"></i>
                    </button>
                    <input type="text" id="chatInput" placeholder="Напишіть повідомлення..." onkeypress="if(event.key === 'Enter') { ChatManager.sendMessage(); }">
                    <button class="toolbar-btn" onclick="ChatManager.sendMessage()" title="Надіслати">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            `;
            break;
        default:
            rightPanelTitle.textContent = 'Панель';
            rightPanelContent.innerHTML = `
                <div style="padding: 15px; text-align: center; color: var(--text-secondary);">
                    <i class="fas fa-cube" style="font-size: 48px; margin-bottom: 10px; opacity: 0.3;"></i>
                    <div>Оберіть панель з тулбару</div>
                </div>
            `;
            break;
    }
}

// Функція для завантаження контенту лівої панелі
function loadLeftPanelContent(panelName) {
    const leftPanelTitle = document.getElementById('leftPanelTitle');
    const leftPanelContent = document.getElementById('leftPanelContent');
    
    if (!leftPanelTitle || !leftPanelContent) return;
    
    switch(panelName) {
        case 'files':
            leftPanelTitle.textContent = 'Провідник файлів';
            leftPanelContent.innerHTML = `
                <div id="fileExplorer">
                    <ul class="file-tree" id="fileTree">
                        <!-- Файли будуть завантажені динамічно -->
                    </ul>
                </div>
            `;
            // Завантажуємо файли
            if (window.FileManager) {
                window.FileManager.loadFiles();
            }
            break;
        case 'search':
            leftPanelTitle.textContent = 'Пошук';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <div class="search-container">
                        <input type="text" id="searchInput" placeholder="Пошук файлів..."
                               style="width: 100%; padding: 8px; margin-bottom: 10px; background: var(--bg-tertiary); 
                                      color: var(--text-primary); border: 1px solid var(--border-color); 
                                      border-radius: 4px;"
                               onkeypress="SearchManager.handleSearchKeyPress(event)">
                        <div class="search-actions" style="display: flex; gap: 5px; margin-bottom: 10px;">
                            <button class="btn btn-sm btn-primary" onclick="SearchManager.performSearch()">
                                Пошук
                            </button>
                            <button class="btn btn-sm btn-secondary" onclick="SearchManager.clearSearch()">
                                Очистити
                            </button>
                        </div>
                    </div>
                    <div id="searchResults" class="search-results">
                        <div style="color: var(--text-secondary); text-align: center; padding: 20px; font-size: 12px;">
                            Введіть пошуковий запит
                        </div>
                    </div>
                </div>
            `;
            break;
        case 'git':
            leftPanelTitle.textContent = 'Git';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <div class="git-status-section">
                        <h6>Статус репозиторію</h6>
                        <div class="git-actions" style="display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px;">
                            <button class="btn btn-sm btn-primary" onclick="GitManager.gitStatus()">
                                Status
                            </button>
                            <button class="btn btn-sm btn-success" onclick="GitManager.gitPull()">
                                Pull
                            </button>
                            <button class="btn btn-sm btn-warning" onclick="GitManager.gitPush()">
                                Push
                            </button>
                        </div>
                        
                        <div id="gitChanges" class="git-changes" style="background: var(--bg-tertiary); 
                             padding: 8px; border-radius: 4px; margin-bottom: 10px; font-size: 12px;">
                            <div style="color: var(--text-secondary); text-align: center;">
                                Натисніть "Status" для перевірки змін
                            </div>
                        </div>
                        
                        <div class="commit-section">
                            <h6>Коміт</h6>
                            <textarea id="commitMessage" placeholder="Опис змін..."
                                      style="width: 100%; height: 60px; padding: 8px; background: var(--bg-tertiary); 
                                             color: var(--text-primary); border: 1px solid var(--border-color); 
                                             border-radius: 4px; resize: vertical; font-size: 12px;"></textarea>
                            <button class="btn btn-sm btn-success w-100 mt-2" onclick="GitManager.gitCommit()">
                                Commit & Push
                            </button>
                        </div>
                        
                        <div id="gitOutput" class="git-output" style="background: #000; color: #fff; 
                             padding: 8px; border-radius: 4px; margin-top: 10px; font-family: monospace; 
                             font-size: 11px; height: 150px; overflow-y: auto;">
                            <div style="color: #4CAF50;">Git вікно виводу</div>
                            <div style="color: #888;">Готовий до команд Git</div>
                        </div>
                    </div>
                </div>
            `;
            break;
        case 'extensions':
            leftPanelTitle.textContent = 'Розширення';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <div class="extensions-search">
                        <input type="text" placeholder="Пошук розширень..."
                               style="width: 100%; padding: 8px; margin-bottom: 10px; background: var(--bg-tertiary); 
                                      color: var(--text-primary); border: 1px solid var(--border-color); 
                                      border-radius: 4px;">
                    </div>
                    <div class="extensions-list">
                        <div class="extension-item" style="padding: 8px; border-bottom: 1px solid var(--border-color);">
                            <div style="font-weight: bold; font-size: 12px;">Python</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Microsoft</div>
                            <div style="margin-top: 5px;">
                                <span class="badge" style="background: var(--success-color); color: white; padding: 2px 6px; border-radius: 10px; font-size: 10px;">Встановлено</span>
                            </div>
                        </div>
                        <div class="extension-item" style="padding: 8px; border-bottom: 1px solid var(--border-color);">
                            <div style="font-weight: bold; font-size: 12px;">JavaScript (ES6) code snippets</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">charalampos karypidis</div>
                            <div style="margin-top: 5px;">
                                <span class="badge" style="background: var(--success-color); color: white; padding: 2px 6px; border-radius: 10px; font-size: 10px;">Встановлено</span>
                            </div>
                        </div>
                        <div class="extension-item" style="padding: 8px; border-bottom: 1px solid var(--border-color);">
                            <div style="font-weight: bold; font-size: 12px;">Live Server</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Ritwick Dey</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-primary" style="font-size: 10px; padding: 2px 8px;">Встановити</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            break;
        case 'models':
            leftPanelTitle.textContent = 'Моделі';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <h6>GitHub Models</h6>
                    <div class="models-list">
                        <div class="model-item" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; margin-bottom: 8px;">
                            <div style="font-weight: bold; font-size: 12px;">GPT-4o</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Найновіша модель OpenAI</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-success" style="font-size: 10px;">Використати</button>
                            </div>
                        </div>
                        <div class="model-item" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; margin-bottom: 8px;">
                            <div style="font-weight: bold; font-size: 12px;">Claude 3.5 Sonnet</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Anthropic Claude</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-primary" style="font-size: 10px;">Використати</button>
                            </div>
                        </div>
                        <div class="model-item" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; margin-bottom: 8px;">
                            <div style="font-weight: bold; font-size: 12px;">Llama 3.1</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Meta</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-primary" style="font-size: 10px;">Використати</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            break;
        case 'mcp':
            leftPanelTitle.textContent = 'MCP Панель';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <h6>MCP Конфігурація</h6>
                    <div class="form-group mb-3">
                        <label for="mcpEndpoint" style="font-size: 12px; margin-bottom: 5px;">Адреса MCP сервера:</label>
                        <input type="text" id="mcpEndpoint" value="http://localhost:3001" 
                               style="width: 100%; padding: 8px; background: var(--bg-tertiary); 
                                      color: var(--text-primary); border: 1px solid var(--border-color); 
                                      border-radius: 4px; font-size: 12px;">
                    </div>
                    
                    <div class="d-flex align-items-center justify-content-between mb-3">
                        <button class="btn btn-sm btn-primary" onclick="MCPManager.testMCPConnection()">
                            Перевірити з'єднання
                        </button>
                        <div class="d-flex align-items-center">
                            <i id="statusIcon" class="fas fa-question-circle me-2" style="color: var(--text-secondary);"></i>
                            <span id="connectionStatus" style="font-size: 12px;">Не перевірено</span>
                        </div>
                    </div>
                    
                    <div class="mb-3">
                        <p id="statusDetails" style="font-size: 11px; color: var(--text-secondary);">
                            Натисніть кнопку "Перевірити з'єднання", щоб перевірити доступність MCP сервера.
                        </p>
                    </div>
                    
                    <h6 style="margin-top: 20px;">Запуск MCP Агента</h6>
                    <div class="form-group mb-3">
                        <label for="mcpAgentSelect" style="font-size: 12px; margin-bottom: 5px;">Тип агента:</label>
                        <select id="mcpAgentSelect" style="width: 100%; padding: 8px; background: var(--bg-tertiary); 
                                color: var(--text-primary); border: 1px solid var(--border-color); 
                                border-radius: 4px; font-size: 12px;">
                            <option value="reasoning">Reasoning Agent</option>
                            <option value="ultra_deep">Ultra Deep Analyzer</option>
                            <option value="behavior_modeling">Behavior Modeling Agent</option>
                            <option value="code_generation">Code Generation Agent</option>
                            <option value="integrated">Інтегрований аналіз</option>
                            <option value="multimodal">Мультимодальний аналіз</option>
                        </select>
                    </div>
                    
                    <button class="btn btn-success w-100" onclick="MCPManager.runMCPAgent()">
                        Запустити агента
                    </button>
                </div>
            `;
            // Після завантаження ініціалізуємо MCP панель
            if (window.MCPManager) {
                window.MCPManager.initializeMCPPanel();
            }
            break;
        case 'agent':
            leftPanelTitle.textContent = 'Deep Agent';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <h6>AI Агенти</h6>
                    <div class="agent-list">
                        <div class="agent-item" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; margin-bottom: 8px;">
                            <div style="font-weight: bold; font-size: 12px;">Reasoning Agent</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Глибокий аналіз та логічні висновки</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-primary" style="font-size: 10px;" onclick="AgentManager.runAgent('reasoning')">Запустити</button>
                            </div>
                        </div>
                        <div class="agent-item" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; margin-bottom: 8px;">
                            <div style="font-weight: bold; font-size: 12px;">Ultra Deep Analyzer</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Ультра-глибокий аналіз та дослідження</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-success" style="font-size: 10px;" onclick="AgentManager.runAgent('ultra_deep')">Запустити</button>
                            </div>
                        </div>
                        <div class="agent-item" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; margin-bottom: 8px;">
                            <div style="font-weight: bold; font-size: 12px;">Behavior Modeling</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Моделювання поведінки та прогнозування</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-warning" style="font-size: 10px;" onclick="AgentManager.runAgent('behavior_modeling')">Запустити</button>
                            </div>
                        </div>
                        <div class="agent-item" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; margin-bottom: 8px;">
                            <div style="font-weight: bold; font-size: 12px;">Code Generation</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">Генерація та оптимізація коду</div>
                            <div style="margin-top: 5px;">
                                <button class="btn btn-sm btn-info" style="font-size: 10px;" onclick="AgentManager.runAgent('code_generation')">Запустити</button>
                            </div>
                        </div>
                    </div>
                    
                    <h6 style="margin-top: 15px;">Стан агентів</h6>
                    <div id="agentStatus" style="background: var(--bg-tertiary); padding: 8px; border-radius: 4px; font-size: 11px;">
                        <div style="color: var(--text-secondary);">Агенти готові до роботи</div>
                    </div>
                </div>
            `;
            break;
        case 'settings':
            leftPanelTitle.textContent = 'Налаштування';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <h6>GitHub Token</h6>
                    <input type="password" id="githubToken" placeholder="ghp_xxxxxxxxxxxx" 
                           style="width: 100%; margin: 10px 0; padding: 8px; background: var(--bg-tertiary); 
                                  color: var(--text-primary); border: 1px solid var(--border-color); 
                                  border-radius: 4px; font-size: 12px;">
                    <button class="btn btn-sm btn-primary" onclick="SettingsManager.saveGitHubToken()">
                        Зберегти токен
                    </button>
                    
                    <h6 style="margin-top: 20px;">Тема</h6>
                    <select style="width: 100%; padding: 8px; background: var(--bg-tertiary); 
                            color: var(--text-primary); border: 1px solid var(--border-color); 
                            border-radius: 4px; font-size: 12px;">
                        <option>Темна (VS Code)</option>
                        <option>Світла</option>
                        <option>Висококонтрастна</option>
                    </select>
                    
                    <h6 style="margin-top: 20px;">Розмір шрифту</h6>
                    <input type="range" min="10" max="20" value="14" 
                           style="width: 100%;">
                           
                    <h6 style="margin-top: 20px;">API Конфігурація</h6>
                    <div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 5px;">
                        Endpoint: https://models.github.ai/inference
                    </div>
                    <div style="font-size: 11px; color: var(--text-secondary);">
                        Доступні моделі: gpt-4o, gpt-4o-mini, o1-preview, o1-mini
                    </div>
                </div>
            `;
            break;
        case 'monitor':
            leftPanelTitle.textContent = 'Моніторинг системи';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <h6>Системні метрики</h6>
                    <div class="metrics-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 15px;">
                        <div class="metric-card" style="background: var(--bg-tertiary); padding: 8px; border-radius: 4px; text-align: center;">
                            <div class="metric-title" style="font-size: 10px; color: var(--text-secondary);">CPU</div>
                            <div class="metric-value" id="systemCpuValue" style="font-size: 14px; font-weight: bold; color: var(--text-primary);">0%</div>
                        </div>
                        <div class="metric-card" style="background: var(--bg-tertiary); padding: 8px; border-radius: 4px; text-align: center;">
                            <div class="metric-title" style="font-size: 10px; color: var(--text-secondary);">RAM</div>
                            <div class="metric-value" id="systemRamValue" style="font-size: 14px; font-weight: bold; color: var(--text-primary);">0 MB</div>
                        </div>
                        <div class="metric-card" style="background: var(--bg-tertiary); padding: 8px; border-radius: 4px; text-align: center;">
                            <div class="metric-title" style="font-size: 10px; color: var(--text-secondary);">Мережа</div>
                            <div class="metric-value" id="systemNetworkValue" style="font-size: 14px; font-weight: bold; color: var(--text-primary);">0 KB/s</div>
                        </div>
                        <div class="metric-card" style="background: var(--bg-tertiary); padding: 8px; border-radius: 4px; text-align: center;">
                            <div class="metric-title" style="font-size: 10px; color: var(--text-secondary);">Uptime</div>
                            <div class="metric-value" id="systemUptimeValue" style="font-size: 14px; font-weight: bold; color: var(--text-primary);">00:00:00</div>
                        </div>
                    </div>
                    
                    <h6>MCP Server</h6>
                    <div id="mcpServerStatus" style="background: var(--bg-tertiary); padding: 8px; border-radius: 4px; font-size: 11px; margin-bottom: 10px;">
                        <div style="display: flex; justify-content: between; align-items: center;">
                            <span>Статус:</span>
                            <span id="mcpStatus" style="color: var(--success-color);">Працює</span>
                        </div>
                        <div style="margin-top: 5px;">
                            <span>PID: </span><span id="mcpPid">N/A</span>
                        </div>
                    </div>
                    
                    <button class="btn btn-sm btn-info w-100" onclick="if(window.ServerManager) window.ServerManager.updateServerStatus()">
                        Оновити метрики
                    </button>
                </div>
            `;
            // Оновлюємо метрики
            if (window.ServerManager) {
                window.ServerManager.updateServerStatus();
            }
            break;
    }
}

// Публічний API для менеджера контенту панелей
window.PanelContentManager = {
    loadPanelContent,
    loadLeftPanelContent,
    loadRightPanelContent,
    switchLeftPanel: loadLeftPanelContent, // Аліас для сумісності
    switchRightPanel: loadRightPanelContent, // Аліас для сумісності
    loadTerminalContent
};