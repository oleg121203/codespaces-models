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
window.PanelContentManager = {
    loadPanelContent,
    loadRightPanelContent,
    loadTerminalContent
};