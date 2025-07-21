/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/sidebar.js */
// === ФУНКЦІЇ БОКОВОЇ ПАНЕЛІ ===

/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/sidebar.js */
// === МОДЕРНІЗОВАНИЙ МЕНЕДЖЕР БОКОВОЇ ПАНЕЛІ ===

class SidebarManager {
    constructor() {
        this.currentActivePanel = 'files';
        this.panelHistory = [];
        this.shortcuts = {
            'files': 'Ctrl+Shift+E',
            'search': 'Ctrl+Shift+F', 
            'git': 'Ctrl+Shift+G',
            'extensions': 'Ctrl+Shift+X',
            'models': 'Ctrl+Shift+M',
            'mcp': 'Ctrl+Shift+P',
            'agent': 'Ctrl+Shift+A',
            'settings': 'Ctrl+,',
            'monitor': 'Ctrl+Shift+Y'
        };
        this.initializeSidebar();
        this.setupKeyboardShortcuts();
    }

    initializeSidebar() {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;
        
        // Очищуємо бічну панель
        sidebar.innerHTML = '';
        
        // Створюємо верхню групу іконок
        const topGroup = this.createSidebarGroup('top', [
            { id: 'files', icon: 'codicon-files', title: 'Провідник', description: 'Управління файлами та папками' },
            { id: 'search', icon: 'codicon-search', title: 'Пошук', description: 'Пошук в файлах' },
            { id: 'git', icon: 'codicon-source-control', title: 'Система управління версіями', description: 'Git та інші VCS' },
            { id: 'extensions', icon: 'codicon-extensions', title: 'Розширення', description: 'Встановлення та управління розширеннями' }
        ]);
        
        // Створюємо групу AI та моделей
        const aiGroup = this.createSidebarGroup('ai', [
            { id: 'models', icon: 'codicon-robot', title: 'AI Моделі', description: 'Вибір та налаштування AI моделей' },
            { id: 'mcp', icon: 'codicon-plug', title: 'MCP Протокол', description: 'Model Context Protocol' },
            { id: 'agent', icon: 'codicon-brain', title: 'Deep Agent', description: 'Розширений AI агент з глибоким мисленням' }
        ]);
        
        // Створюємо нижню групу
        const bottomGroup = this.createSidebarGroup('bottom', [
            { id: 'settings', icon: 'codicon-settings-gear', title: 'Налаштування', description: 'Конфігурація додатку' },
            { id: 'monitor', icon: 'codicon-graph', title: 'Моніторинг', description: 'Статистика та моніторинг сервера' }
        ]);
        
        sidebar.appendChild(topGroup);
        sidebar.appendChild(aiGroup);
        sidebar.appendChild(bottomGroup);
        
        // Активуємо перший елемент
        this.setActivePanel('files');
    }

    createSidebarGroup(groupName, items) {
        const group = document.createElement('div');
        group.className = `sidebar-group sidebar-group-${groupName}`;
        
        items.forEach(item => {
            const sidebarItem = this.createSidebarItem(item);
            group.appendChild(sidebarItem);
        });
        
        return group;
    }

    createSidebarItem(item) {
        const sidebarItem = document.createElement('div');
        sidebarItem.className = 'sidebar-item';
        sidebarItem.dataset.panel = item.id;
        sidebarItem.title = `${item.title} (${this.shortcuts[item.id] || ''})`;
        
        // Створюємо іконку з анімацією
        const iconWrapper = document.createElement('div');
        iconWrapper.className = 'sidebar-icon-wrapper';
        
        const icon = document.createElement('i');
        icon.className = `codicon ${item.icon}`;
        iconWrapper.appendChild(icon);
        
        // Індикатор активності
        const activeIndicator = document.createElement('div');
        activeIndicator.className = 'sidebar-active-indicator';
        
        // Іконка для сповіщень
        const notificationBadge = document.createElement('div');
        notificationBadge.className = 'sidebar-notification-badge';
        notificationBadge.style.display = 'none';
        
        sidebarItem.appendChild(activeIndicator);
        sidebarItem.appendChild(iconWrapper);
        sidebarItem.appendChild(notificationBadge);
        
        // Додаємо слухачі подій
        sidebarItem.addEventListener('click', () => this.switchPanel(item.id));
        sidebarItem.addEventListener('mouseenter', () => this.showTooltip(sidebarItem, item));
        sidebarItem.addEventListener('mouseleave', () => this.hideTooltip());
        
        return sidebarItem;
    }

    setActivePanel(panelId) {
        // Оновлюємо історію панелей
        if (this.currentActivePanel !== panelId) {
            this.panelHistory.push(this.currentActivePanel);
            if (this.panelHistory.length > 10) {
                this.panelHistory.shift();
            }
        }
        
        this.currentActivePanel = panelId;
        
        // Оновлюємо візуальний стан
        document.querySelectorAll('.sidebar-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const activeItem = document.querySelector(`[data-panel="${panelId}"]`);
        if (activeItem) {
            activeItem.classList.add('active');
        }
        
        // Оновлюємо кнопки в toolbar
        this.updateToolbarButtons(panelId);
    }

    updateToolbarButtons(panelId) {
        // Оновлюємо кнопки в toolbar
        document.querySelectorAll('.toolbar-btn').forEach(btn => {
            if (btn.id === panelId + 'Btn') {
                btn.classList.add('panel-active');
            } else if (btn.classList.contains('panel-active') && 
                      !btn.id.includes('chat') && 
                      !btn.id.includes('terminal')) {
                btn.classList.remove('panel-active');
            }
        });
    }

    switchPanel(panelId) {
        this.setActivePanel(panelId);
        
        // Показуємо ліву панель, якщо вона схована
        const leftPanel = document.getElementById('leftPanel');
        if (leftPanel && leftPanel.classList.contains('collapsed')) {
            if (window.PanelManager) {
                window.PanelManager.togglePanel('left');
            }
        }
        
        // Завантажуємо контент панелі
        this.loadPanelContent(panelId);
        
        // Додаємо ефект анімації
        this.animatePanelSwitch(panelId);
    }

    loadPanelContent(panel) {
        const leftPanelTitle = document.getElementById('leftPanelTitle');
        const leftPanelContent = document.getElementById('leftPanelContent');
        
        if (!leftPanelTitle || !leftPanelContent) return;

        switch (panel) {
            case 'files':
                this.loadFilesPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'search':
                this.loadSearchPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'git':
                this.loadGitPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'extensions':
                this.loadExtensionsPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'models':
                this.loadModelsPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'mcp':
                this.loadMCPPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'agent':
                this.loadAgentPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'settings':
                this.loadSettingsPanel(leftPanelTitle, leftPanelContent);
                break;
            case 'monitor':
                this.loadMonitorPanel(leftPanelTitle, leftPanelContent);
                break;
        }
    }

    loadFilesPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-files"></i>
            <span>ПРОВІДНИК</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="FileManager.newFile()" title="Новий файл">
                    <i class="codicon codicon-new-file"></i>
                </button>
                <button class="panel-title-btn" onclick="FileManager.newFolder()" title="Нова папка">
                    <i class="codicon codicon-new-folder"></i>
                </button>
                <button class="panel-title-btn" onclick="FileManager.refreshFiles()" title="Оновити">
                    <i class="codicon codicon-refresh"></i>
                </button>
                <button class="panel-title-btn" onclick="FileManager.collapseAll()" title="Згорнути все">
                    <i class="codicon codicon-collapse-all"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="files-panel">
                <div class="files-toolbar">
                    <div class="files-search">
                        <i class="codicon codicon-search"></i>
                        <input type="text" placeholder="Пошук файлів..." class="files-search-input" 
                               oninput="FileManager.filterFiles(this.value)">
                    </div>
                </div>
                <div id="fileExplorer" class="file-explorer">
                    <ul class="file-tree" id="fileTree">
                        <!-- Файли будуть завантажені динамічно -->
                    </ul>
                </div>
            </div>
        `;
        
        if (window.FileManager) {
            window.FileManager.loadFileTree();
        }
    }

    loadSearchPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-search"></i>
            <span>ПОШУК</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="SearchManager.clearSearch()" title="Очистити">
                    <i class="codicon codicon-clear-all"></i>
                </button>
                <button class="panel-title-btn" onclick="SearchManager.expandAll()" title="Розгорнути все">
                    <i class="codicon codicon-expand-all"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="search-panel">
                <div class="search-input-group">
                    <div class="search-input-container">
                        <input type="text" class="search-input" placeholder="Пошук..." id="searchInput">
                        <button class="search-btn" onclick="SearchManager.search()" title="Пошук">
                            <i class="codicon codicon-search"></i>
                        </button>
                    </div>
                    <div class="search-input-container">
                        <input type="text" class="search-input" placeholder="Замінити..." id="replaceInput">
                        <button class="search-btn" onclick="SearchManager.replace()" title="Замінити">
                            <i class="codicon codicon-replace-all"></i>
                        </button>
                    </div>
                </div>
                
                <div class="search-options">
                    <label class="search-option">
                        <input type="checkbox" id="searchCaseSensitive">
                        <i class="codicon codicon-case-sensitive"></i>
                        Реєстр
                    </label>
                    <label class="search-option">
                        <input type="checkbox" id="searchWholeWord">
                        <i class="codicon codicon-whole-word"></i>
                        Слово цілком
                    </label>
                    <label class="search-option">
                        <input type="checkbox" id="searchRegex">
                        <i class="codicon codicon-regex"></i>
                        Regex
                    </label>
                </div>
                
                <div class="search-results" id="searchResults">
                    <div class="search-placeholder">
                        <i class="codicon codicon-search"></i>
                        <p>Введіть текст для пошуку</p>
                    </div>
                </div>
            </div>
        `;
    }

    loadGitPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-source-control"></i>
            <span>СИСТЕМА УПРАВЛІННЯ ВЕРСІЯМИ</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="GitManager.refresh()" title="Оновити">
                    <i class="codicon codicon-refresh"></i>
                </button>
                <button class="panel-title-btn" onclick="GitManager.commitAll()" title="Зафіксувати все">
                    <i class="codicon codicon-check"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="git-panel">
                <div class="git-commit-section">
                    <textarea class="git-commit-message" placeholder="Повідомлення для комміту..."></textarea>
                    <div class="git-commit-actions">
                        <button class="git-btn primary" onclick="GitManager.commit()">
                            <i class="codicon codicon-check"></i>
                            Зафіксувати
                        </button>
                        <button class="git-btn" onclick="GitManager.commitAndPush()">
                            <i class="codicon codicon-cloud-upload"></i>
                            Зафіксувати та відправити
                        </button>
                    </div>
                </div>
                
                <div class="git-changes-section">
                    <div class="git-section-header">
                        <h6>ЗМІНИ (3)</h6>
                        <div class="git-section-actions">
                            <button class="git-section-btn" title="Додати всі зміни">
                                <i class="codicon codicon-add"></i>
                            </button>
                            <button class="git-section-btn" title="Скасувати всі зміни">
                                <i class="codicon codicon-discard"></i>
                            </button>
                        </div>
                    </div>
                    <div class="git-files-list">
                        <div class="git-file-item modified">
                            <i class="codicon codicon-diff-modified"></i>
                            <span class="git-file-name">terminal.js</span>
                            <div class="git-file-actions">
                                <button class="git-file-btn" title="Додати до індексу">
                                    <i class="codicon codicon-add"></i>
                                </button>
                                <button class="git-file-btn" title="Скасувати зміни">
                                    <i class="codicon codicon-discard"></i>
                                </button>
                            </div>
                        </div>
                        <div class="git-file-item added">
                            <i class="codicon codicon-diff-added"></i>
                            <span class="git-file-name">sidebar.js</span>
                            <div class="git-file-actions">
                                <button class="git-file-btn">
                                    <i class="codicon codicon-add"></i>
                                </button>
                            </div>
                        </div>
                        <div class="git-file-item deleted">
                            <i class="codicon codicon-diff-removed"></i>
                            <span class="git-file-name">old-file.js</span>
                            <div class="git-file-actions">
                                <button class="git-file-btn">
                                    <i class="codicon codicon-add"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="git-staged-section">
                    <div class="git-section-header">
                        <h6>ІНДЕКСОВАНІ ЗМІНИ (0)</h6>
                    </div>
                    <div class="git-staged-placeholder">
                        <p>Немає індексованих змін</p>
                    </div>
                </div>
            </div>
        `;
    }
            
        loadExtensionsPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-extensions"></i>
            <span>РОЗШИРЕННЯ</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="ExtensionsManager.refreshExtensions()" title="Оновити">
                    <i class="codicon codicon-refresh"></i>
                </button>
                <button class="panel-title-btn" onclick="ExtensionsManager.searchExtensions()" title="Пошук розширень">
                    <i class="codicon codicon-search"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="extensions-panel">
                <div class="extensions-search">
                    <input type="text" class="extensions-search-input" placeholder="Пошук розширень в Marketplace...">
                </div>
                
                <div class="extensions-categories">
                    <div class="extensions-category active" data-category="installed">
                        <i class="codicon codicon-check"></i>
                        Встановлені
                    </div>
                    <div class="extensions-category" data-category="popular">
                        <i class="codicon codicon-star"></i>
                        Популярні
                    </div>
                    <div class="extensions-category" data-category="recommended">
                        <i class="codicon codicon-thumbsup"></i>
                        Рекомендовані
                    </div>
                </div>
                
                <div class="extensions-list">
                    <div class="extension-item">
                        <div class="extension-icon">
                            <i class="codicon codicon-extensions"></i>
                        </div>
                        <div class="extension-details">
                            <div class="extension-name">Python</div>
                            <div class="extension-description">Підтримка Python мови</div>
                            <div class="extension-author">Microsoft</div>
                        </div>
                        <div class="extension-actions">
                            <button class="extension-btn installed">
                                <i class="codicon codicon-check"></i>
                                Встановлено
                            </button>
                        </div>
                    </div>
                    
                    <div class="extension-item">
                        <div class="extension-icon">
                            <i class="codicon codicon-extensions"></i>
                        </div>
                        <div class="extension-details">
                            <div class="extension-name">JavaScript (ES6) snippets</div>
                            <div class="extension-description">Корисні сніпети для JS</div>
                            <div class="extension-author">charalampos karypidis</div>
                        </div>
                        <div class="extension-actions">
                            <button class="extension-btn">
                                <i class="codicon codicon-cloud-download"></i>
                                Встановити
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    loadModelsPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-robot"></i>
            <span>AI МОДЕЛІ</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="ModelsManager.refreshModels()" title="Оновити">
                    <i class="codicon codicon-refresh"></i>
                </button>
                <button class="panel-title-btn" onclick="ModelsManager.testModel()" title="Тестувати модель">
                    <i class="codicon codicon-play"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="models-panel">
                <div class="model-selector-section">
                    <h6>АКТИВНА МОДЕЛЬ</h6>
                    <select id="modelSelect" class="model-select" onchange="ModelsManager.selectModel(this.value)">
                        <option value="gpt-4o-mini">GPT-4o Mini</option>
                        <option value="gpt-4o">GPT-4o</option>
                        <option value="gpt-4-turbo">GPT-4 Turbo</option>
                        <option value="o1-mini">O1 Mini</option>
                        <option value="o1-preview">O1 Preview</option>
                        <option value="meta-llama-3.1-405b-instruct">Llama 3.1 405B</option>
                        <option value="meta-llama-3.1-70b-instruct">Llama 3.1 70B</option>
                        <option value="meta-llama-3.1-8b-instruct">Llama 3.1 8B</option>
                        <option value="phi-3.5-moe-instruct">Phi-3.5 MoE</option>
                        <option value="phi-3.5-mini-instruct">Phi-3.5 Mini</option>
                        <option value="phi-3-medium-instruct">Phi-3 Medium</option>
                        <option value="phi-3-mini-instruct">Phi-3 Mini</option>
                        <option value="mistral-nemo">Mistral Nemo</option>
                        <option value="mistral-large">Mistral Large</option>
                        <option value="mistral-large-2407">Mistral Large 2407</option>
                        <option value="ai21-jamba-1.5-large">AI21 Jamba 1.5 Large</option>
                        <option value="ai21-jamba-1.5-mini">AI21 Jamba 1.5 Mini</option>
                        <option value="command-r">Command R</option>
                        <option value="command-r-plus">Command R Plus</option>
                    </select>
                </div>
                
                <div class="model-settings-section">
                    <h6>НАЛАШТУВАННЯ МОДЕЛІ</h6>
                    <div class="model-setting">
                        <label>Температура: <span id="tempValue">0.7</span></label>
                        <input type="range" id="tempSlider" min="0" max="2" step="0.1" value="0.7" 
                               class="model-slider" onchange="ModelsManager.updateTemperature(this.value)">
                    </div>
                    <div class="model-setting">
                        <label>Макс. токенів: <span id="tokensValue">2048</span></label>
                        <input type="range" id="tokensSlider" min="100" max="4096" step="100" value="2048" 
                               class="model-slider" onchange="ModelsManager.updateMaxTokens(this.value)">
                    </div>
                    <div class="model-setting">
                        <label>Top P: <span id="topPValue">1.0</span></label>
                        <input type="range" id="topPSlider" min="0" max="1" step="0.1" value="1.0" 
                               class="model-slider" onchange="ModelsManager.updateTopP(this.value)">
                    </div>
                </div>
                
                <div class="model-info-section">
                    <h6>ІНФОРМАЦІЯ ПРО МОДЕЛЬ</h6>
                    <div class="model-info">
                        <div class="model-info-item">
                            <span class="model-info-label">Розробник:</span>
                            <span class="model-info-value">OpenAI</span>
                        </div>
                        <div class="model-info-item">
                            <span class="model-info-label">Контекст:</span>
                            <span class="model-info-value">128,000 токенів</span>
                        </div>
                        <div class="model-info-item">
                            <span class="model-info-label">Мова:</span>
                            <span class="model-info-value">Багатомовна</span>
                        </div>
                        <div class="model-info-item">
                            <span class="model-info-label">Спеціалізація:</span>
                            <span class="model-info-value">Загальне призначення</span>
                        </div>
                    </div>
                </div>
                
                <div class="model-actions-section">
                    <button class="model-btn primary" onclick="ModelsManager.testModel()">
                        <i class="codicon codicon-play"></i>
                        Тестувати модель
                    </button>
                    <button class="model-btn" onclick="ModelsManager.resetSettings()">
                        <i class="codicon codicon-refresh"></i>
                        Скинути налаштування
                    </button>
                </div>
            </div>
        `;
    }

    loadMCPPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-plug"></i>
            <span>MCP ПРОТОКОЛ</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="MCPManager.refreshConnections()" title="Оновити з'єднання">
                    <i class="codicon codicon-refresh"></i>
                </button>
                <button class="panel-title-btn" onclick="MCPManager.addConnection()" title="Додати з'єднання">
                    <i class="codicon codicon-add"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="mcp-panel">
                <div class="mcp-status-section">
                    <h6>СТАТУС MCP СЕРВЕРА</h6>
                    <div class="mcp-status">
                        <div class="mcp-status-item">
                            <div class="mcp-status-indicator active"></div>
                            <span>Сервер запущено</span>
                        </div>
                        <div class="mcp-status-item">
                            <span class="mcp-status-label">Порт:</span>
                            <span class="mcp-status-value">8000</span>
                        </div>
                        <div class="mcp-status-item">
                            <span class="mcp-status-label">Активні з'єднання:</span>
                            <span class="mcp-status-value">2</span>
                        </div>
                    </div>
                </div>
                
                <div class="mcp-tools-section">
                    <h6>ДОСТУПНІ ІНСТРУМЕНТИ</h6>
                    <div class="mcp-tools-list">
                        <div class="mcp-tool-item">
                            <i class="codicon codicon-file-text"></i>
                            <div class="mcp-tool-details">
                                <div class="mcp-tool-name">read_file</div>
                                <div class="mcp-tool-description">Читання файлів</div>
                            </div>
                            <div class="mcp-tool-status enabled">
                                <i class="codicon codicon-check"></i>
                            </div>
                        </div>
                        
                        <div class="mcp-tool-item">
                            <i class="codicon codicon-edit"></i>
                            <div class="mcp-tool-details">
                                <div class="mcp-tool-name">write_file</div>
                                <div class="mcp-tool-description">Запис у файли</div>
                            </div>
                            <div class="mcp-tool-status enabled">
                                <i class="codicon codicon-check"></i>
                            </div>
                        </div>
                        
                        <div class="mcp-tool-item">
                            <i class="codicon codicon-terminal"></i>
                            <div class="mcp-tool-details">
                                <div class="mcp-tool-name">run_command</div>
                                <div class="mcp-tool-description">Виконання команд</div>
                            </div>
                            <div class="mcp-tool-status enabled">
                                <i class="codicon codicon-check"></i>
                            </div>
                        </div>
                        
                        <div class="mcp-tool-item">
                            <i class="codicon codicon-search"></i>
                            <div class="mcp-tool-details">
                                <div class="mcp-tool-name">search_files</div>
                                <div class="mcp-tool-description">Пошук у файлах</div>
                            </div>
                            <div class="mcp-tool-status disabled">
                                <i class="codicon codicon-close"></i>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="mcp-connections-section">
                    <h6>АКТИВНІ З'ЄДНАННЯ</h6>
                    <div class="mcp-connections-list">
                        <div class="mcp-connection-item">
                            <div class="mcp-connection-status active"></div>
                            <div class="mcp-connection-details">
                                <div class="mcp-connection-name">GitHub Models Client</div>
                                <div class="mcp-connection-info">WebSocket • 127.0.0.1:8000</div>
                            </div>
                            <button class="mcp-connection-btn" title="Від'єднати">
                                <i class="codicon codicon-close"></i>
                            </button>
                        </div>
                        
                        <div class="mcp-connection-item">
                            <div class="mcp-connection-status active"></div>
                            <div class="mcp-connection-details">
                                <div class="mcp-connection-name">Terminal Session</div>
                                <div class="mcp-connection-info">Local • PID: 12345</div>
                            </div>
                            <button class="mcp-connection-btn" title="Від'єднати">
                                <i class="codicon codicon-close"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    loadAgentPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-brain"></i>
            <span>DEEP AGENT</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="AgentManager.refreshAgent()" title="Оновити агента">
                    <i class="codicon codicon-refresh"></i>
                </button>
                <button class="panel-title-btn" onclick="AgentManager.clearMemory()" title="Очистити пам'ять">
                    <i class="codicon codicon-clear-all"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="agent-panel">
                <div class="agent-status-section">
                    <h6>СТАТУС АГЕНТА</h6>
                    <div class="agent-status">
                        <div class="agent-status-indicator active"></div>
                        <span>Агент активний</span>
                    </div>
                    <div class="agent-mode">
                        <label>Режим мислення:</label>
                        <select class="agent-mode-select">
                            <option value="standard">Стандартний</option>
                            <option value="deep" selected>Глибокий</option>
                            <option value="creative">Творчий</option>
                            <option value="analytical">Аналітичний</option>
                        </select>
                    </div>
                </div>
                
                <div class="agent-memory-section">
                    <h6>ПАМ'ЯТЬ АГЕНТА</h6>
                    <div class="agent-memory-stats">
                        <div class="memory-stat">
                            <span class="memory-label">Використано:</span>
                            <span class="memory-value">2.4 MB / 10 MB</span>
                        </div>
                        <div class="memory-stat">
                            <span class="memory-label">Контекстів:</span>
                            <span class="memory-value">15</span>
                        </div>
                        <div class="memory-stat">
                            <span class="memory-label">Сесій:</span>
                            <span class="memory-value">3</span>
                        </div>
                    </div>
                    <div class="memory-progress">
                        <div class="memory-progress-bar" style="width: 24%"></div>
                    </div>
                </div>
                
                <div class="agent-capabilities-section">
                    <h6>МОЖЛИВОСТІ</h6>
                    <div class="agent-capabilities">
                        <div class="capability-item enabled">
                            <i class="codicon codicon-check-all"></i>
                            <span>Глибоке мислення</span>
                        </div>
                        <div class="capability-item enabled">
                            <i class="codicon codicon-file-code"></i>
                            <span>Аналіз коду</span>
                        </div>
                        <div class="capability-item enabled">
                            <i class="codicon codicon-search"></i>
                            <span>Пошук інформації</span>
                        </div>
                        <div class="capability-item enabled">
                            <i class="codicon codicon-terminal"></i>
                            <span>Виконання команд</span>
                        </div>
                        <div class="capability-item disabled">
                            <i class="codicon codicon-globe"></i>
                            <span>Веб-пошук</span>
                        </div>
                    </div>
                </div>
                
                <div class="agent-actions-section">
                    <button class="agent-btn primary" onclick="AgentManager.startDeepThinking()">
                        <i class="codicon codicon-brain"></i>
                        Запустити глибоке мислення
                    </button>
                    <button class="agent-btn" onclick="AgentManager.analyzeProject()">
                        <i class="codicon codicon-graph"></i>
                        Аналізувати проект
                    </button>
                    <button class="agent-btn" onclick="AgentManager.optimizeCode()">
                        <i class="codicon codicon-rocket"></i>
                        Оптимізувати код
                    </button>
                </div>
            </div>
        `;
    }

    loadSettingsPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-settings-gear"></i>
            <span>НАЛАШТУВАННЯ</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="SettingsManager.exportSettings()" title="Експортувати">
                    <i class="codicon codicon-export"></i>
                </button>
                <button class="panel-title-btn" onclick="SettingsManager.importSettings()" title="Імпортувати">
                    <i class="codicon codicon-import"></i>
                </button>
                <button class="panel-title-btn" onclick="SettingsManager.resetSettings()" title="Скинути">
                    <i class="codicon codicon-discard"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="settings-panel">
                <div class="settings-search">
                    <i class="codicon codicon-search"></i>
                    <input type="text" class="settings-search-input" placeholder="Пошук налаштувань...">
                </div>
                
                <div class="settings-categories">
                    <div class="settings-category active" data-category="general">
                        <i class="codicon codicon-settings"></i>
                        Загальні
                    </div>
                    <div class="settings-category" data-category="editor">
                        <i class="codicon codicon-edit"></i>
                        Редактор
                    </div>
                    <div class="settings-category" data-category="terminal">
                        <i class="codicon codicon-terminal"></i>
                        Термінал
                    </div>
                    <div class="settings-category" data-category="ai">
                        <i class="codicon codicon-robot"></i>
                        AI & Моделі
                    </div>
                    <div class="settings-category" data-category="appearance">
                        <i class="codicon codicon-color-mode"></i>
                        Вигляд
                    </div>
                </div>
                
                <div class="settings-content">
                    <div class="settings-section">
                        <h6>ЗАГАЛЬНІ НАЛАШТУВАННЯ</h6>
                        
                        <div class="setting-item">
                            <div class="setting-label">
                                <span>Автозбереження</span>
                                <p class="setting-description">Автоматично зберігати файли після змін</p>
                            </div>
                            <div class="setting-control">
                                <label class="toggle-switch">
                                    <input type="checkbox" checked>
                                    <span class="toggle-slider"></span>
                                </label>
                            </div>
                        </div>
                        
                        <div class="setting-item">
                            <div class="setting-label">
                                <span>Мова інтерфейсу</span>
                                <p class="setting-description">Виберіть мову інтерфейсу</p>
                            </div>
                            <div class="setting-control">
                                <select class="setting-select">
                                    <option value="uk">Українська</option>
                                    <option value="en">English</option>
                                    <option value="ru">Русский</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="setting-item">
                            <div class="setting-label">
                                <span>Тема оформлення</span>
                                <p class="setting-description">Виберіть тему для інтерфейсу</p>
                            </div>
                            <div class="setting-control">
                                <select class="setting-select">
                                    <option value="dark" selected>Темна</option>
                                    <option value="light">Світла</option>
                                    <option value="auto">Автоматично</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    loadMonitorPanel(titleEl, contentEl) {
        titleEl.innerHTML = `
            <i class="codicon codicon-graph"></i>
            <span>МОНІТОРИНГ</span>
            <div class="panel-title-controls">
                <button class="panel-title-btn" onclick="MonitorManager.refreshStats()" title="Оновити">
                    <i class="codicon codicon-refresh"></i>
                </button>
                <button class="panel-title-btn" onclick="MonitorManager.exportLogs()" title="Експортувати логи">
                    <i class="codicon codicon-export"></i>
                </button>
            </div>
        `;
        
        contentEl.innerHTML = `
            <div class="monitor-panel">
                <div class="monitor-stats-section">
                    <h6>СТАТИСТИКА СЕРВЕРА</h6>
                    <div class="monitor-stats">
                        <div class="monitor-stat">
                            <div class="stat-value">99.9%</div>
                            <div class="stat-label">Час роботи</div>
                        </div>
                        <div class="monitor-stat">
                            <div class="stat-value">1,234</div>
                            <div class="stat-label">Запитів</div>
                        </div>
                        <div class="monitor-stat">
                            <div class="stat-value">45ms</div>
                            <div class="stat-label">Середня затримка</div>
                        </div>
                        <div class="monitor-stat">
                            <div class="stat-value">2.1GB</div>
                            <div class="stat-label">Використання пам'яті</div>
                        </div>
                    </div>
                </div>
                
                <div class="monitor-chart-section">
                    <h6>ГРАФІК НАВАНТАЖЕННЯ</h6>
                    <div class="monitor-chart">
                        <div class="chart-placeholder">
                            <i class="codicon codicon-graph-line"></i>
                            <p>Графік навантаження за останні 24 години</p>
                        </div>
                    </div>
                </div>
                
                <div class="monitor-logs-section">
                    <h6>ОСТАННІ ЛОГИ</h6>
                    <div class="monitor-logs">
                        <div class="log-entry info">
                            <span class="log-time">14:35:22</span>
                            <span class="log-level">INFO</span>
                            <span class="log-message">Сервер запущено успішно</span>
                        </div>
                        <div class="log-entry success">
                            <span class="log-time">14:35:25</span>
                            <span class="log-level">SUCCESS</span>
                            <span class="log-message">Підключення до бази даних встановлено</span>
                        </div>
                        <div class="log-entry warning">
                            <span class="log-time">14:36:10</span>
                            <span class="log-level">WARNING</span>
                            <span class="log-message">Висока затримка API запиту</span>
                        </div>
                        <div class="log-entry info">
                            <span class="log-time">14:36:45</span>
                            <span class="log-level">INFO</span>
                            <span class="log-message">Нове підключення клієнта</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    animatePanelSwitch(panelId) {
        const leftPanelContent = document.getElementById('leftPanelContent');
        if (leftPanelContent) {
            leftPanelContent.style.opacity = '0';
            leftPanelContent.style.transform = 'translateX(-10px)';
            
            setTimeout(() => {
                leftPanelContent.style.opacity = '1';
                leftPanelContent.style.transform = 'translateX(0)';
            }, 100);
        }
    }

    showTooltip(element, item) {
        // Видаляємо попередню підказку
        this.hideTooltip();
        
        const tooltip = document.createElement('div');
        tooltip.className = 'sidebar-tooltip';
        tooltip.innerHTML = `
            <div class="tooltip-title">${item.title}</div>
            <div class="tooltip-description">${item.description}</div>
            <div class="tooltip-shortcut">${this.shortcuts[item.id] || ''}</div>
        `;
        
        document.body.appendChild(tooltip);
        
        // Позиціонуємо підказку
        const rect = element.getBoundingClientRect();
        tooltip.style.left = (rect.right + 10) + 'px';
        tooltip.style.top = rect.top + 'px';
        
        // Анімація появи
        setTimeout(() => tooltip.classList.add('visible'), 10);
        
        this.currentTooltip = tooltip;
    }

    hideTooltip() {
        if (this.currentTooltip) {
            this.currentTooltip.remove();
            this.currentTooltip = null;
        }
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (!e.ctrlKey && !e.metaKey) return;
            
            const shortcutMap = {
                'KeyE': 'files',
                'KeyF': 'search', 
                'KeyG': 'git',
                'KeyX': 'extensions',
                'KeyM': 'models',
                'KeyP': 'mcp',
                'KeyA': 'agent',
                'Comma': 'settings',
                'KeyY': 'monitor'
            };
            
            const panelId = shortcutMap[e.code];
            if (panelId) {
                if (e.shiftKey || panelId === 'settings') {
                    e.preventDefault();
                    this.switchPanel(panelId);
                }
            }
        });
    }

    // Публічні методи для сумісності
    static initializeSidebar() {
        if (!window.sidebarManager) {
            window.sidebarManager = new SidebarManager();
        }
        return window.sidebarManager;
    }

    static switchPanel(panelId) {
        const manager = window.sidebarManager || new SidebarManager();
        manager.switchPanel(panelId);
    }

    static showLeftPanel(panelId) {
        SidebarManager.switchPanel(panelId);
    }
}

// Ініціалізація глобального екземпляру та сумісність
window.sidebarManager = new SidebarManager();
window.SidebarManager = SidebarManager;

// Експорт функцій для сумісності зі старим кодом
function initializeSidebar() {
    return SidebarManager.initializeSidebar();
}

function switchPanel(panelId) {
    return SidebarManager.switchPanel(panelId);
}
            
        case 'chat':
            leftPanelTitle.textContent = 'Швидкі команди чату';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <h6>Режими чату:</h6>
                    <select id="chatModelSelect" class="form-select mb-3" onchange="if(window.ChatManager) window.syncFromMainModel(this.value)">
                        <option value="gpt-4o-mini">GPT-4o Mini</option>
                        <option value="gpt-4o">GPT-4o</option>
                        <option value="gpt-4-turbo">GPT-4 Turbo</option>
                        <option value="o1-mini">O1 Mini</option>
                        <option value="o1-preview">O1 Preview</option>
                    </select>
                    
                    <h6>Швидкі команди:</h6>
                    <div class="d-grid gap-2">
                        <button class="btn btn-sm btn-primary" onclick="if(window.sendQuickMessage) sendQuickMessage('Поясни цей код')">
                            🔍 Поясни код
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="if(window.sendQuickMessage) sendQuickMessage('Знайди помилки в коді')">
                            🐛 Знайти помилки
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="if(window.sendQuickMessage) sendQuickMessage('Оптимізуй цей код')">
                            ⚡ Оптимізувати
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="if(window.sendQuickMessage) sendQuickMessage('Додай коментарі до коду')">
                            💬 Додати коментарі
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="if(window.sendQuickMessage) sendQuickMessage('Напиши тести для цього коду')">
                            ✅ Написати тести
                        </button>
                    </div>
                    
                    <div style="margin-top: 20px;">
                        <button class="btn btn-sm btn-secondary w-100" onclick="if(window.ChatManager) window.ChatManager.clearChat()">
                            🗑️ Очистити чат
                        </button>
                    </div>
                </div>
            `;
            break;
            
        // Інші панелі...
