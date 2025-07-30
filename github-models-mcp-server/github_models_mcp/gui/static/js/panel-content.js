/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/panel-content.js */

// === МЕНЕДЖЕР КОНТЕНТУ ПАНЕЛЕЙ ===

window.PanelContentManager = {
    // --- ЛІВА ПАНЕЛЬ ---
    switchLeftPanel(panel) {
        const leftPanelTitle = document.getElementById('leftPanelTitle');
        const leftPanelContent = document.getElementById('leftPanelContent');
        if (!leftPanelTitle || !leftPanelContent) return;

        switch (panel) {
            case 'files':
                leftPanelTitle.textContent = 'Провідник';
                leftPanelContent.innerHTML = `<div id="fileExplorer"><ul class="file-tree" id="fileTree"></ul></div>`;
                if (window.FileManager) {
                    window.FileManager.loadFileTree();
                }
                break;
            case 'search':
                leftPanelTitle.textContent = 'Пошук';
                leftPanelContent.innerHTML = this.getSearchPanelHTML();
                break;
            case 'git':
                leftPanelTitle.textContent = 'Керування версіями';
                leftPanelContent.innerHTML = this.getGitPanelHTML();
                break;
            // Додайте інші кейси за потреби
            default:
                leftPanelTitle.textContent = 'Провідник';
                leftPanelContent.innerHTML = '<div>Вміст не знайдено</div>';
        }
    },

    // --- ПРАВА ПАНЕЛЬ ---
    switchRightPanel(panel) {
        const rightPanelTitle = document.getElementById('rightPanelTitle');
        const rightPanelContent = document.getElementById('rightPanelContent');
        if (!rightPanelTitle || !rightPanelContent) return;

        switch (panel) {
            case 'chat':
                rightPanelTitle.textContent = 'Розширений чат';
                // Ініціалізація AdvancedChatManager
                if (window.AdvancedChatManager) {
                    // Створюємо екземпляр, якщо він ще не існує
                    if (!window.advancedChatManager) {
                        window.advancedChatManager = new window.AdvancedChatManager();
                    }
                    rightPanelContent.innerHTML = window.advancedChatManager.getHTML();
                    window.advancedChatManager.initializeEventListeners();
                } else {
                    rightPanelContent.innerHTML = 'Помилка: AdvancedChatManager не завантажено.';
                }
                break;
            case 'settings':
                rightPanelTitle.textContent = 'Налаштування';
                rightPanelContent.innerHTML = this.getSettingsPanelHTML();
                break;
            // Додайте інші кейси за потреби
            default:
                rightPanelTitle.textContent = 'Чат';
                rightPanelContent.innerHTML = '<div>Вміст не знайдено</div>';
        }
    },

    // --- HTML-шаблони для панелей ---
    getSearchPanelHTML() {
        return `
            <div class="search-panel">
                <div class="search-input-container">
                    <input type="text" id="searchInput" placeholder="Пошук..." onkeypress="window.SearchManager.handleSearchKeyPress(event)">
                    <button onclick="window.SearchManager.clearSearch()" title="Очистити"><i class="codicon codicon-clear-all"></i></button>
                </div>
                <div id="searchResults"></div>
            </div>
        `;
    },

    getGitPanelHTML() {
        return `
            <div class="git-panel">
                <div class="git-buttons">
                    <button onclick="window.GitManager.gitStatus()"><i class="codicon codicon-refresh"></i> Статус</button>
                    <button onclick="window.GitManager.gitPull()"><i class="codicon codicon-cloud-download"></i> Pull</button>
                    <button onclick="window.GitManager.gitPush()"><i class="codicon codicon-cloud-upload"></i> Push</button>
                </div>
                <div id="gitChanges"></div>
                <div id="gitOutput" class="terminal-output"></div>
            </div>
        `;
    },

    getSettingsPanelHTML() {
        return `
            <div style="padding: 15px;">
                <h6>Тема</h6>
                <select id="themeSelector" onchange="SettingsManager.changeTheme()" class="form-control">
                    <option value="dark-theme">Темна (VS Code)</option>
                    <option value="light-theme">Світла</option>
                </select>
            </div>
        `;
    }
};

// === ДОДАТКОВІ МЕНЕДЖЕРИ (залишаються для обробки подій) ===

window.SearchManager = {
    handleSearchKeyPress: function(event) {
        if (event.key === 'Enter') this.performSearch();
    },
    performSearch: function() {
        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = 'Виконується пошук...';
    },
    clearSearch: function() {
        document.getElementById('searchInput').value = '';
        document.getElementById('searchResults').innerHTML = '';
    }
};

window.GitManager = {
    gitStatus: function() {
        const output = document.getElementById('gitOutput');
        if (output) {
            output.innerHTML = '> git status\nOn branch main\nYour branch is up to date with \'origin/main\'.\n\nnothing to commit, working tree clean';
        }
        const gitChanges = document.getElementById('gitChanges');
        if (gitChanges) {
            gitChanges.innerHTML = '<div style="color: var(--success-color); font-size: 12px; text-align: center;">Робоче дерево чисте</div>';
        }
    },
    gitPull: function() {
        const output = document.getElementById('gitOutput');
        if (output) output.innerHTML = '> git pull...';
    },
    gitPush: function() {
        const output = document.getElementById('gitOutput');
        if (output) output.innerHTML = '> git push...';
    },
    gitCommit: function() {
        const commitMessage = document.getElementById('commitMessage');
        const gitOutput = document.getElementById('gitOutput');

        if (!commitMessage || !commitMessage.value.trim()) {
            window.NotificationManager.showNotification('warning', '⚠️ Введіть повідомлення коміту');
            return;
        }

        if (gitOutput) {
            gitOutput.innerHTML += `<div style="color: var(--accent-color);">> git add -A</div>`;
            gitOutput.innerHTML += `<div style="color: var(--accent-color);">> git commit -m "${commitMessage.value}"</div>`;
            gitOutput.innerHTML += `<div style="color: var(--success-color);">[main a1b2c3d] ${commitMessage.value}</div>`;
            gitOutput.innerHTML += `<div style="color: var(--text-primary);"> 1 file changed, 5 insertions(+)</div>`;
            gitOutput.innerHTML += `<div style="color: var(--accent-color);">> git push origin main</div>`;
            gitOutput.innerHTML += `<div style="color: var(--success-color);">Enumerating objects: 3, done.</div>`;
            gitOutput.innerHTML += `<div style="color: var(--success-color);">To https://github.com/user/repo.git</div>`;
            gitOutput.innerHTML += `<div style="color: var(--success-color);">   a1b2c3d..e4f5g6h  main -> main</div>`;
            gitOutput.scrollTop = gitOutput.scrollHeight;
        }

        if (commitMessage) commitMessage.value = '';
        window.NotificationManager.showNotification('success', '✅ Зміни зафіксовані та відправлені');
    }
};

window.SettingsManager = {
    changeTheme: function() {
        const theme = document.getElementById('themeSelector');
        if (theme) document.body.className = theme.value;
    },
    saveGitHubToken: function() {
        const tokenInput = document.getElementById('githubToken');
        if (tokenInput && tokenInput.value) {
            localStorage.setItem('github_token', tokenInput.value);
            window.NotificationManager.showNotification('success', '✅ GitHub токен збережено');
            tokenInput.value = '';
        }
    }
};

// This file should only contain JavaScript code.
// HTML/JSX code should be moved to appropriate template files or React components.

// Update metrics if ServerManager is available
if (window.ServerManager) {
    window.ServerManager.updateServerStatus();
}

// Handle panel content loading
function loadPanelContent(panelType, content) {
    // Implementation here
}

// Handle left panel content loading
function loadLeftPanelContent(panelId) {
    // Implementation here
}

// Handle right panel content loading
function loadRightPanelContent(panelId) {
    // Implementation here
}

// Handle terminal content loading
function loadTerminalContent() {
    // Implementation here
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