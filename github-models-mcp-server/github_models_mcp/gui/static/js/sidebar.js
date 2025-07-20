/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/sidebar.js */
// === ФУНКЦІЇ БОКОВОЇ ПАНЕЛІ ===

// Ініціалізація бокової панелі
function initializeSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    
    // Створюємо елементи бокової панелі
    const sidebarItems = [
        { id: 'files', icon: 'fa-folder', title: 'Файли' },
        { id: 'models', icon: 'fa-robot', title: 'Моделі' },
        { id: 'chat', icon: 'fa-comments', title: 'Чат' },
        { id: 'agent', icon: 'fa-brain', title: 'Deep Agent' },
        { id: 'workflow', icon: 'fa-cogs', title: 'Workflow' },
        { id: 'mcp', icon: 'fa-network-wired', title: 'MCP Панель' },
        { id: 'settings', icon: 'fa-sliders-h', title: 'Налаштування' },
        { id: 'monitor', icon: 'fa-chart-line', title: 'Моніторинг сервера' }
    ];
    
    sidebarItems.forEach((item, index) => {
        const sidebarItem = document.createElement('div');
        sidebarItem.className = 'sidebar-item';
        if (index === 0) sidebarItem.classList.add('active');
        sidebarItem.dataset.panel = item.id;
        sidebarItem.title = item.title;
        sidebarItem.innerHTML = `<i class="fas ${item.icon}"></i>`;
        
        sidebarItem.addEventListener('click', function() {
            // Видалити активність з інших елементів
            document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
            this.classList.add('active');
            
            const panel = this.dataset.panel;
            switchPanel(panel);
        });
        
        sidebar.appendChild(sidebarItem);
    });
}

// Функція перемикання панелей
function switchPanel(panel) {
    const leftPanelTitle = document.getElementById('leftPanelTitle');
    const leftPanelContent = document.getElementById('leftPanelContent');
    
    switch (panel) {
        case 'files':
            leftPanelTitle.textContent = 'Провідник файлів';
            leftPanelContent.innerHTML = `
                <div id="fileExplorer">
                    <ul class="file-tree" id="fileTree">
                        <!-- Файли будуть завантажені динамічно -->
                    </ul>
                </div>
            `;
            if (window.FileManager) {
                window.FileManager.loadFileTree();
            }
            break;
            
        case 'models':
            leftPanelTitle.textContent = 'Вибір моделі';
            leftPanelContent.innerHTML = `
                <div style="padding: 10px;">
                    <h6>Оберіть модель:</h6>
                    <select id="modelSelect" class="form-select" onchange="if(window.ChatManager) window.syncFromMainModel(this.value)">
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
                    
                    <div style="margin-top: 20px;">
                        <h6>Налаштування моделі:</h6>
                        <div style="margin: 10px 0;">
                            <label>Температура: <span id="tempValue">0.7</span></label>
                            <input type="range" id="tempSlider" min="0" max="2" step="0.1" value="0.7" 
                                   style="width: 100%;" onchange="document.getElementById('tempValue').textContent = this.value">
                        </div>
                        <div style="margin: 10px 0;">
                            <label>Макс. токенів: <span id="tokensValue">2048</span></label>
                            <input type="range" id="tokensSlider" min="100" max="4096" step="100" value="2048" 
                                   style="width: 100%;" onchange="document.getElementById('tokensValue').textContent = this.value">
                        </div>
                    </div>
                </div>
            `;
            break;
            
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
        default:
            if (window.PanelContentManager) {
                window.PanelContentManager.loadPanelContent(panel);
            }
    }
}

// Експортуємо функції
window.SidebarManager = {
    initializeSidebar,
    switchPanel
};