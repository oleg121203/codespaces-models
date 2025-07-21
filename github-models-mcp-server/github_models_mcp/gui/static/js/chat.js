/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/chat.js */
// === ФУНКЦІЇ ЧАТУ ===

let currentChatMode = 'direct'; // 'direct' або 'mcp'

// Функція переключення панелі налаштувань чату
function toggleChatSettings() {
    console.log('🔧 toggleChatSettings: Перемикання панелі налаштувань');
    
    const panel = document.getElementById('chatSettingsPanel');
    const toggleBtn = document.getElementById('settingsToggleBtn');
    
    if (!panel) {
        console.error('❌ toggleChatSettings: Елемент chatSettingsPanel не знайдений');
        return;
    }
    if (!toggleBtn) {
        console.error('❌ toggleChatSettings: Елемент settingsToggleBtn не знайдений');
        return;
    }
    
    console.log('🔧 toggleChatSettings: Поточний стан panel.active:', panel.classList.contains('active'));
    
    if (panel.classList.contains('active')) {
        panel.classList.remove('active');
        toggleBtn.classList.remove('active');
        console.log('✅ toggleChatSettings: Панель схована');
    } else {
        panel.classList.add('active');
        toggleBtn.classList.add('active');
        console.log('✅ toggleChatSettings: Панель показана');
    }
}

// Функція для швидкого перемикання між API та MCP режимами
function toggleAPIMode() {
    if (currentChatMode === 'direct') {
        switchChatMode('mcp');
    } else {
        switchChatMode('direct');
    }
}

// Функції для автоматичного режиму
function toggleAutoMode() {
    const autoModeBtn = document.getElementById('autoModeBtn');
    const modeSelect = document.getElementById('chatModeSelect');
    
    if (autoModeBtn.classList.contains('active')) {
        // Вимикаємо авто-режим
        autoModeBtn.classList.remove('active');
        autoModeBtn.title = 'Автоматичний вибір режиму (вимкнений)';
        modeSelect.style.opacity = '1';
        modeSelect.disabled = false;
    } else {
        // Вмикаємо авто-режим
        autoModeBtn.classList.add('active');
        autoModeBtn.title = 'Автоматичний вибір режиму (увімкнений)';
        modeSelect.style.opacity = '0.6';
        modeSelect.disabled = true;
    }
}

function detectAutoMode(message) {
    const messageText = message.toLowerCase();
    
    // Ключові слова для визначення режиму
    const patterns = {
        'debug': [
            'помилка', 'error', 'баг', 'bug', 'не працює', 'проблема', 'виправ', 'полагодити', 
            'налагодження', 'debug', 'виняток', 'exception', 'падає', 'crash'
        ],
        'analyze': [
            'аналіз', 'analyze', 'проаналізуй', 'розберись', 'що робить', 'як працює', 
            'поясни', 'explain', 'зрозуміти', 'розбір', 'структура', 'алгоритм'
        ],
        'review': [
            'ревю', 'review', 'перевір', 'подивись', 'оціни', 'покращ', 'optimize', 
            'рефакторинг', 'refactor', 'код-ревю', 'якість', 'best practices'
        ],
        'code': [
            'напиши', 'створи', 'згенеруй', 'write', 'create', 'generate', 'код', 'code',
            'функція', 'function', 'клас', 'class', 'метод', 'method', 'реалізуй', 'implement'
        ]
    };
    
    // Перевіряємо наявність ключових слів
    for (const [mode, keywords] of Object.entries(patterns)) {
        for (const keyword of keywords) {
            if (messageText.includes(keyword)) {
                return mode;
            }
        }
    }
    
    // Якщо є активний файл з кодом, за замовчуванням режим analyze
    if (window.activeTab && window.activeTab.content && window.activeTab.content.trim()) {
        return 'analyze';
    }
    
    // За замовчуванням режим chat
    return 'chat';
}

function addChatMessage(sender, message, isLoading = false) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${sender}`;
    
    if (isLoading) {
        messageDiv.id = 'loadingMessage';
        messageDiv.innerHTML = `<strong>AI Assistant:</strong> <span class="loading">Думаю...</span>`;
    } else {
        const senderName = sender === 'user' ? 'Ви' : 'AI Assistant';
        messageDiv.innerHTML = `<strong>${senderName}:</strong> ${message}`;
    }
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeLoadingMessage() {
    const loadingMsg = document.getElementById('loadingMessage');
    if (loadingMsg) {
        loadingMsg.remove();
    }
}

function clearChat() {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = `
        <div class="message message-assistant">
            <strong>AI Assistant:</strong> Чат очищений. Привіт! Я готовий допомогти вам з кодом. Відкрийте файл для редагування або поставте запитання.
        </div>
    `;
}

// Функції перемикання режимів чату
function switchChatMode(mode) {
    console.log('switchChatMode викликана для режиму:', mode);
    currentChatMode = mode;
    
    const directBtn = document.getElementById('directModeBtn');
    const mcpBtn = document.getElementById('mcpModeBtn');
    const modeDescription = document.getElementById('modeDescription');
    
    console.log('Знайдені елементи:', {
        directBtn: !!directBtn,
        mcpBtn: !!mcpBtn,
        modeDescription: !!modeDescription
    });
    
    // Оновлюємо індикатор в основному чаті
    const connectionModeIcon = document.getElementById('connectionModeIcon');
    const connectionModeText = document.getElementById('connectionModeText');
    
    if (mode === 'direct') {
        // Активуємо режим прямого API
        if (directBtn) {
            directBtn.classList.add('active');
            directBtn.classList.remove('inactive');
        }
        if (mcpBtn) {
            mcpBtn.classList.add('inactive');
            mcpBtn.classList.remove('active');
        }
        
        if (modeDescription) modeDescription.textContent = 'Використовується прямий виклик GitHub Models API для швидких відповідей';
        
        // Оновлюємо індикатор
        if (connectionModeIcon) {
            connectionModeIcon.className = 'fas fa-bolt';
            connectionModeIcon.style.color = 'var(--accent-color)';
        }
        if (connectionModeText) {
            connectionModeText.textContent = 'Прямий API';
        }
        
        window.showNotification('info', '💬 Перемкнуто на прямий режим API');
    } else if (mode === 'mcp') {
        // Активуємо режим MCP
        if (mcpBtn) {
            mcpBtn.classList.add('active');
            mcpBtn.classList.remove('inactive');
        }
        if (directBtn) {
            directBtn.classList.add('inactive');
            directBtn.classList.remove('active');
        }
        
        if (modeDescription) modeDescription.textContent = 'Використовується MCP сервер з розширеними можливостями та доступом до файлів';
        
        // Оновлюємо індикатор
        if (connectionModeIcon) {
            connectionModeIcon.className = 'fas fa-network-wired';
            connectionModeIcon.style.color = 'var(--success-color)';
        }
        if (connectionModeText) {
            connectionModeText.textContent = 'MCP Сервер';
        }
        
        window.showNotification('info', '🔌 Перемкнуто на режим MCP сервера');
        if (typeof updateMCPConnectionStatus === 'function') {
            updateMCPConnectionStatus();
        }
    }
}

// Функція відправки повідомлення
function sendMessage() {
    const chatInput = document.getElementById('chatInput');
    
    if (!chatInput) {
        console.error('Елемент chatInput не знайдений');
        return;
    }
    
    const message = chatInput.value.trim();
    
    if (!message) return;
    
    // Додаємо повідомлення користувача в чат
    addChatMessage('user', message);
    
    // Очищаємо поле вводу
    chatInput.value = '';
    
    // Додаємо індикатор завантаження
    addChatMessage('assistant', '', true);
    
    // Визначаємо тип запиту
    let requestMode = currentChatMode;
    const autoModeBtn = document.getElementById('autoModeBtn');
    
    if (autoModeBtn && autoModeBtn.classList.contains('active')) {
        requestMode = detectAutoMode(message);
    }
    
    // Тут буде відправка запиту на сервер через socket.io або fetch
    // Наприклад:
    if (window.socket) {
        window.socket.emit('chat_message', {
            message: message,
            mode: requestMode
        });
    } else {
        setTimeout(() => {
            removeLoadingMessage();
            addChatMessage('assistant', 'Чат недоступний. Перевірте з\'єднання з сервером.');
        }, 1000);
    }
}

// Функція ініціалізації елементів керування чатом
function initializeChatControls() {
    // Ініціалізуємо чат при першому завантаженні
    const rightPanelContent = document.getElementById('rightPanelContent');
    if (rightPanelContent) {
        window.PanelManager.showRightPanel('chat');
    }
    
    // Додаємо привітальне повідомлення
    setTimeout(() => {
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages && chatMessages.childElementCount === 0) {
            addChatMessage('assistant', 'Привіт! Я готовий допомогти вам з вашим проектом. Що ви хочете зробити сьогодні?');
        }
    }, 500);
}

// Експортуємо функції
window.ChatManager = {
    toggleChatSettings,
    toggleAPIMode,
    toggleAutoMode,
    detectAutoMode,
    addChatMessage,
    removeLoadingMessage,
    clearChat,
    switchChatMode,
    sendMessage,
    initializeChatControls,
    getCurrentMode: () => currentChatMode
};