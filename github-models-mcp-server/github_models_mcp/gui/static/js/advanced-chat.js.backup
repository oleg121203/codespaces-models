/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/advanced-chat.js */
// === РОЗШИРЕНИЙ ЧАТ З РЕЖИМАМИ ГЛИБОКОГО МИСЛЕННЯ ===

class AdvancedChatManager {
    constructor() {
        this.currentMode = 'standard'; // standard, deep_thinking, mcp_agent, reasoning
        this.conversationHistory = [];
        this.currentAgent = null;
        this.streamingActive = false;
        this.isInitialized = false; // Флаг инициализации
        this.savedState = null; // Сохраненное состояние чата
        this.initializeChat();
    }

    initializeChat() {
        console.log('🚀 Ініціалізація розширеного чату...');
        // Не создаем интерфейс сразу, только при вызове initialize()
        this.loadChatModes();
    }

    createChatInterface() {
        return `
            <div class="advanced-chat-container">
                <!-- Заголовок чату з режимами -->
                <div class="chat-header">
                    <div class="chat-modes">
                        <button class="mode-btn active" data-mode="standard" title="Стандартний чат">
                            <i class="codicon codicon-comment"></i>
                            <span>Стандарт</span>
                        </button>
                        <button class="mode-btn" data-mode="deep_thinking" title="Глибоке мислення">
                            <i class="codicon codicon-brain"></i>
                            <span>Глибоке</span>
                        </button>
                        <button class="mode-btn" data-mode="mcp_agent" title="MCP Агент">
                            <i class="codicon codicon-robot"></i>
                            <span>MCP</span>
                        </button>
                        <button class="mode-btn" data-mode="reasoning" title="Логічне мислення">
                            <i class="codicon codicon-lightbulb"></i>
                            <span>Reasoning</span>
                        </button>
                    </div>
                    <div class="chat-controls">
                        <button class="control-btn" id="clearChatBtn" title="Очистити чат">
                            <i class="codicon codicon-clear-all"></i>
                        </button>
                        <button class="control-btn" id="exportChatBtn" title="Експорт чату">
                            <i class="codicon codicon-export"></i>
                        </button>
                        <button class="control-btn" id="chatSettingsBtn" title="Налаштування">
                            <i class="codicon codicon-settings-gear"></i>
                        </button>
                    </div>
                </div>

                <!-- Панель налаштувань -->
                <div class="chat-settings-panel" id="chatSettingsPanel">
                    <div class="settings-section">
                        <label>Модель:</label>
                        <select id="modelSelect" class="vscode-select">
                            <option value="gpt-4o">GPT-4o</option>
                            <option value="gpt-4o-mini" selected>GPT-4o-mini</option>
                            <option value="o1-preview">o1-preview</option>
                            <option value="o1-mini">o1-mini</option>
                        </select>
                    </div>
                    <div class="settings-section">
                        <label>Температура:</label>
                        <input type="range" id="temperatureSlider" min="0" max="1" step="0.1" value="0.7" class="vscode-slider">
                        <span id="temperatureValue">0.7</span>
                    </div>
                    <div class="settings-section">
                        <label>Макс. токенів:</label>
                        <input type="number" id="maxTokensInput" value="2000" min="100" max="4000" class="vscode-input">
                    </div>
                    <div class="settings-section">
                        <label>Системний промпт:</label>
                        <textarea id="systemPromptArea" class="vscode-textarea" placeholder="Введіть системний промпт..."></textarea>
                    </div>
                </div>

                <!-- Область чату -->
                <div class="chat-messages" id="chatMessages">
                    <div class="welcome-message">
                        <div class="mode-info">
                            <h3>🤖 GitHub Models MCP Server</h3>
                            <p>Виберіть режим роботи:</p>
                            <ul>
                                <li><strong>Стандарт:</strong> Швидкі відповіді для повсякденних завдань</li>
                                <li><strong>Глибоке:</strong> Детальний аналіз та обґрунтування</li>
                                <li><strong>MCP:</strong> Робота через Model Context Protocol</li>
                                <li><strong>Reasoning:</strong> Покрокове логічне мислення</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <!-- Індикатор активності -->
                <div class="chat-activity" id="chatActivity" style="display: none;">
                    <div class="activity-indicator">
                        <div class="dots">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                        <span class="activity-text">Обробка запиту...</span>
                    </div>
                </div>

                <!-- Область вводу -->
                <div class="chat-input-area">
                    <div class="input-attachments" id="inputAttachments"></div>
                    <div class="input-wrapper">
                        <div class="input-controls-left">
                            <button class="input-btn" id="attachFileBtn" title="Прикріпити файл">
                                <i class="codicon codicon-attach"></i>
                            </button>
                        </div>
                        <textarea id="chatInput" class="chat-input" 
                                  placeholder="Введіть ваше повідомлення... (Shift+Enter для нового рядка)"
                                  rows="1"></textarea>
                        <div class="input-controls-right">
                            <button class="input-btn" id="voiceInputBtn" title="Голосовий ввід">
                                <i class="codicon codicon-mic"></i>
                            </button>
                            <button class="input-btn primary" id="sendMessageBtn" title="Відправити (Ctrl+Enter)">
                                <i class="codicon codicon-send"></i>
                            </button>
                        </div>
                    </div>
                    <div class="input-footer">
                        <div class="token-counter">
                            <span id="tokenCount">0</span> токенів
                        </div>
                        <div class="mode-indicator">
                            Режим: <span id="currentModeText">Стандарт</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

        // Вставляємо в правую панель
        const rightPanelContent = document.getElementById('rightPanelContent');
        if (rightPanelContent) {
            rightPanelContent.innerHTML = chatContainer;
        }
    }

    setupEventListeners() {
        console.log('🔗 Налаштування обробників подій...');
        
        try {
            // Режими чату
            const modeButtons = document.querySelectorAll('.mode-btn');
            console.log(`📱 Знайдено ${modeButtons.length} кнопок режимів`);
            
            modeButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const mode = e.currentTarget.dataset.mode;
                    console.log('🔄 Переключення режиму на:', mode);
                    this.switchMode(mode);
                });
            });

            // Контроли чату
            const clearBtn = document.getElementById('clearChatBtn');
            const exportBtn = document.getElementById('exportChatBtn');
            const settingsBtn = document.getElementById('chatSettingsBtn');
            
            if (clearBtn) {
                clearBtn.addEventListener('click', () => this.clearChat());
                console.log('🗑️ Обробник очищення налаштовано');
            }
            
            if (exportBtn) {
                exportBtn.addEventListener('click', () => this.exportChat());
                console.log('📤 Обробник експорту налаштовано');
            }
            
            if (settingsBtn) {
                settingsBtn.addEventListener('click', () => this.toggleSettings());
                console.log('⚙️ Обробник налаштувань налаштовано');
            }

            // Ввід повідомлень
            const chatInput = document.getElementById('chatInput');
            const sendBtn = document.getElementById('sendMessageBtn');

            if (chatInput) {
                chatInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        this.sendMessage();
                    } else if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        this.sendMessage();
                    }
                });

                chatInput.addEventListener('input', () => {
                    this.autoResizeTextarea();
                    this.updateTokenCount();
                });
                
                console.log('⌨️ Обробники вводу налаштовано');
            } else {
                console.warn('⚠️ Поле вводу чату не знайдено');
            }

            if (sendBtn) {
                sendBtn.addEventListener('click', () => this.sendMessage());
                console.log('📤 Обробник відправки налаштовано');
            } else {
                console.warn('⚠️ Кнопка відправки не знайдена');
            }

            // Налаштування
            const modelSelect = document.getElementById('modelSelect');
            const tempSlider = document.getElementById('temperatureSlider');
            
            if (modelSelect) {
                modelSelect.addEventListener('change', (e) => {
                    this.updateModel(e.target.value);
                });
                console.log('🤖 Обробник вибору моделі налаштовано');
            }

            if (tempSlider) {
                tempSlider.addEventListener('input', (e) => {
                    const tempValue = document.getElementById('temperatureValue');
                    if (tempValue) {
                        tempValue.textContent = e.target.value;
                    }
                });
                console.log('🌡️ Обробник температури налаштовано');
            }

            // Додаткові кнопки
            const attachBtn = document.getElementById('attachFileBtn');
            const voiceBtn = document.getElementById('voiceInputBtn');
            
            if (attachBtn) {
                attachBtn.addEventListener('click', () => this.attachFile());
                console.log('📎 Обробник прикріплення файлів налаштовано');
            }
            
            if (voiceBtn) {
                voiceBtn.addEventListener('click', () => this.startVoiceInput());
                console.log('🎤 Обробник голосового вводу налаштовано');
            }
            
            console.log('✅ Всі обробники подій налаштовано успішно');
            
        } catch (error) {
            console.error('❌ Помилка налаштування обробників подій:', error);
        }
    }

    switchMode(mode) {
        console.log(`🔄 Переключення в режим: ${mode}`);
        
        // Оновлюємо активну кнопку
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-mode="${mode}"]`)?.classList.add('active');

        // Оновлюємо поточний режим
        this.currentMode = mode;
        
        // Оновлюємо індикатор режиму
        const modeNames = {
            'standard': 'Стандарт',
            'deep_thinking': 'Глибоке мислення',
            'mcp_agent': 'MCP Агент',
            'reasoning': 'Reasoning'
        };
        
        document.getElementById('currentModeText').textContent = modeNames[mode];

        // Оновлюємо системний промпт відповідно до режиму
        this.updateSystemPromptForMode(mode);

        // Показуємо повідомлення про зміну режиму
        this.addSystemMessage(`Режим змінено на: ${modeNames[mode]}`);
    }

    updateSystemPromptForMode(mode) {
        const systemPrompts = {
            'standard': 'Ви - кваліфікований асистент з програмування. Надавайте чіткі та корисні відповіді.',
            'deep_thinking': 'Ви - експерт з глибокого аналізу. Детально обґрунтовуйте свої відповіді, показуйте процес мислення та розглядайте різні варіанти.',
            'mcp_agent': 'Ви працюєте через Model Context Protocol. Використовуйте доступні інструменти та агенти для виконання завдань.',
            'reasoning': 'Ви - логічний аналітик. Розбивайте складні проблеми на кроки, показуйте логічний ланцюжок міркувань.'
        };

        const systemPromptArea = document.getElementById('systemPromptArea');
        if (systemPromptArea) {
            systemPromptArea.value = systemPrompts[mode];
        }
    }

    async sendMessage() {
        const chatInput = document.getElementById('chatInput');
        const message = chatInput.value.trim();
        
        if (!message) return;

        // Додаємо повідомлення користувача
        this.addUserMessage(message);
        
        // Очищуємо поле вводу
        chatInput.value = '';
        this.autoResizeTextarea();
        this.updateTokenCount();

        // Показуємо індикатор активності
        this.showActivity(true);

        try {
            // Відправляємо повідомлення відповідно до режиму
            await this.processMessage(message);
        } catch (error) {
            console.error('Помилка відправки повідомлення:', error);
            this.addErrorMessage('Помилка при обробці повідомлення: ' + error.message);
        } finally {
            this.showActivity(false);
        }
    }

    async processMessage(message) {
        const model = document.getElementById('modelSelect').value;
        const temperature = parseFloat(document.getElementById('temperatureSlider').value);
        const maxTokens = parseInt(document.getElementById('maxTokensInput').value);
        const systemPrompt = document.getElementById('systemPromptArea').value;

        const requestData = {
            message: message,
            mode: this.currentMode,
            model: model,
            temperature: temperature,
            max_tokens: maxTokens,
            system_prompt: systemPrompt,
            conversation_history: this.conversationHistory
        };

        switch (this.currentMode) {
            case 'standard':
                await this.processStandardMessage(requestData);
                break;
            case 'deep_thinking':
                await this.processDeepThinkingMessage(requestData);
                break;
            case 'mcp_agent':
                await this.processMCPMessage(requestData);
                break;
            case 'reasoning':
                await this.processReasoningMessage(requestData);
                break;
        }
    }

    async processStandardMessage(requestData) {
        const response = await fetch('/api/chat/standard', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });

        const data = await response.json();
        if (data.success) {
            this.addAssistantMessage(data.response);
        } else {
            this.addErrorMessage(data.error);
        }
    }

    async processDeepThinkingMessage(requestData) {
        // Streaming response для глибокого мислення
        const response = await fetch('/api/chat/deep-thinking', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });

        if (response.body) {
            const reader = response.body.getReader();
            const messageDiv = this.addAssistantMessage('', true); // Порожнє повідомлення для streaming
            
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                const chunk = new TextDecoder().decode(value);
                const lines = chunk.split('\n');
                
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = JSON.parse(line.slice(6));
                        if (data.content) {
                            this.appendToMessage(messageDiv, data.content);
                        }
                    }
                }
            }
        }
    }

    async processMCPMessage(requestData) {
        const response = await fetch('/api/chat/mcp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });

        const data = await response.json();
        if (data.success) {
            // Показуємо результат від MCP агента
            this.addMCPMessage(data);
        } else {
            this.addErrorMessage(data.error);
        }
    }

    async processReasoningMessage(requestData) {
        const response = await fetch('/api/chat/reasoning', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });

        const data = await response.json();
        if (data.success) {
            this.addReasoningMessage(data);
        } else {
            this.addErrorMessage(data.error);
        }
    }

    addUserMessage(message) {
        const messageDiv = this.createMessageDiv('user', message);
        this.appendMessage(messageDiv);
        this.conversationHistory.push({ role: 'user', content: message });
    }

    addAssistantMessage(message, streaming = false) {
        const messageDiv = this.createMessageDiv('assistant', message, streaming);
        this.appendMessage(messageDiv);
        if (!streaming) {
            this.conversationHistory.push({ role: 'assistant', content: message });
        }
        return messageDiv;
    }

    addMCPMessage(data) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message mcp-message';
        messageDiv.innerHTML = `
            <div class="message-header">
                <i class="codicon codicon-robot"></i>
                <span>MCP Агент</span>
                <small>${data.agent_type}</small>
            </div>
            <div class="message-content">
                <div class="mcp-steps">
                    ${data.steps?.map(step => `
                        <div class="mcp-step">
                            <strong>${step.action}:</strong> ${step.result}
                        </div>
                    `).join('') || ''}
                </div>
                <div class="mcp-result">
                    ${data.response}
                </div>
            </div>
        `;
        this.appendMessage(messageDiv);
    }

    addReasoningMessage(data) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message reasoning-message';
        messageDiv.innerHTML = `
            <div class="message-header">
                <i class="codicon codicon-lightbulb"></i>
                <span>Reasoning</span>
            </div>
            <div class="message-content">
                <div class="reasoning-steps">
                    ${data.reasoning_steps?.map((step, index) => `
                        <div class="reasoning-step">
                            <div class="step-number">${index + 1}</div>
                            <div class="step-content">${step}</div>
                        </div>
                    `).join('') || ''}
                </div>
                <div class="reasoning-conclusion">
                    <strong>Висновок:</strong> ${data.response}
                </div>
            </div>
        `;
        this.appendMessage(messageDiv);
    }

    addSystemMessage(message) {
        const messageDiv = this.createMessageDiv('system', message);
        this.appendMessage(messageDiv);
    }

    addErrorMessage(message) {
        const messageDiv = this.createMessageDiv('error', message);
        this.appendMessage(messageDiv);
    }

    createMessageDiv(type, content, streaming = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${type}-message ${streaming ? 'streaming' : ''}`;
        
        const icons = {
            'user': 'codicon-person',
            'assistant': 'codicon-robot',
            'system': 'codicon-info',
            'error': 'codicon-error'
        };

        messageDiv.innerHTML = `
            <div class="message-header">
                <i class="codicon ${icons[type]}"></i>
                <span>${this.getMessageTypeLabel(type)}</span>
                <small>${new Date().toLocaleTimeString()}</small>
            </div>
            <div class="message-content">${this.formatMessageContent(content)}</div>
        `;

        return messageDiv;
    }

    getMessageTypeLabel(type) {
        const labels = {
            'user': 'Ви',
            'assistant': 'Асистент',
            'system': 'Система',
            'error': 'Помилка'
        };
        return labels[type] || type;
    }

    formatMessageContent(content) {
        // Безопасное экранирование HTML
        const escapeHtml = (text) => {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        };

        // Экранируем содержимое
        let escaped = escapeHtml(content);
        
        // Форматируем markdown
        return escaped
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    }

    appendMessage(messageDiv) {
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    appendToMessage(messageDiv, content) {
        const contentDiv = messageDiv.querySelector('.message-content');
        contentDiv.innerHTML += content;
        
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    showActivity(show) {
        const activityDiv = document.getElementById('chatActivity');
        if (activityDiv) {
            activityDiv.style.display = show ? 'block' : 'none';
        }
    }

    autoResizeTextarea() {
        const textarea = document.getElementById('chatInput');
        if (textarea) {
            textarea.style.height = 'auto';
            textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
        }
    }

    updateTokenCount() {
        const chatInput = document.getElementById('chatInput');
        const tokenCount = document.getElementById('tokenCount');
        if (chatInput && tokenCount) {
            // Приблизний підрахунок токенів (1 токен ≈ 4 символи)
            const count = Math.ceil(chatInput.value.length / 4);
            tokenCount.textContent = count;
        }
    }

    updateModel(model) {
        console.log(`🔄 Модель змінена на: ${model}`);
        if (window.StatusBar) {
            window.StatusBar.updateCurrentModel(model);
        }
    }

    clearChat() {
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            chatMessages.innerHTML = '';
            this.conversationHistory = [];
            this.addSystemMessage('Чат очищено');
        }
    }

    exportChat() {
        const chatData = {
            mode: this.currentMode,
            history: this.conversationHistory,
            timestamp: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    toggleSettings() {
        const settingsPanel = document.getElementById('chatSettingsPanel');
        const settingsBtn = document.getElementById('chatSettingsBtn');
        
        if (settingsPanel && settingsBtn) {
            settingsPanel.classList.toggle('active');
            settingsBtn.classList.toggle('active');
        }
    }

    attachFile() {
        console.log('📎 Прикріплення файлу...');
        // TODO: Реалізувати прикріплення файлів
    }

    // Функция вставки кода удалена

    startVoiceInput() {
        console.log('🎤 Голосовий ввід...');
        // TODO: Реалізувати голосовий ввід
    }

    initialize(containerId) {
        console.log('🚀 Ініціалізація чату в контейнері:', containerId);
        
        const container = document.getElementById(containerId);
        if (!container) {
            console.error('❌ Контейнер не знайдено:', containerId);
            return false;
        }
        
        try {
            console.log('📦 Контейнер знайдено, створюємо інтерфейс...');
            
            // Зберігаємо поточний стан, якщо чат вже був ініціалізований
            this.saveCurrentState();
            
            // Очищуємо контейнер і додаємо інтерфейс чату
            container.innerHTML = '';
            container.innerHTML = this.createChatInterface();
            
            console.log('🎨 HTML інтерфейс створено');
            
            // Перевіряємо, чи створились основні елементи
            const chatMessages = document.getElementById('chatMessages');
            const chatInput = document.getElementById('chatInput');
            
            if (!chatMessages || !chatInput) {
                throw new Error('Основні елементи чату не створились');
            }
            
            console.log('✅ Основні елементи чату знайдено');
            
            // Налаштовуємо обробники подій
            this.setupEventListeners();
            console.log('🔗 Обробники подій налаштовано');
            
            // Відновлюємо збережений стан
            this.restoreState();
            console.log('📝 Стан відновлено');
            
            this.isInitialized = true;
            console.log('✅ Чат успішно ініціалізовано!');
            
            // Додаємо привітальне повідомлення, якщо чат порожній
            if (this.conversationHistory.length === 0) {
                this.addWelcomeMessage();
            }
            
            return true;
            
        } catch (error) {
            console.error('❌ Помилка ініціалізації чату:', error);
            
            // Fallback інтерфейс
            container.innerHTML = `
                <div style="padding: 20px; text-align: center; color: var(--text-secondary);">
                    <h3 style="color: var(--text-primary);">⚠️ Помилка ініціалізації</h3>
                    <p>Не вдалося ініціалізувати чат: ${error.message}</p>
                    <button onclick="location.reload()" style="padding: 8px 16px; background: var(--accent-color); color: white; border: none; border-radius: 4px; cursor: pointer;">
                        Перезавантажити
                    </button>
                </div>
            `;
            return false;
        }
    }
    
    addWelcomeMessage() {
        console.log('👋 Додаємо привітальне повідомлення...');
        const welcomeMessage = {
            role: 'assistant',
            content: `🤖 **Вітаю в GitHub Models MCP Server!**

Доступні режими чату:
• **Стандарт** - звичайна розмова
• **Глибоке** - детальний аналіз
• **MCP** - робота з MCP агентами  
• **Reasoning** - логічне мислення

Оберіть режим та почніть спілкування! 🚀`,
            timestamp: Date.now()
        };
        
        this.conversationHistory.push(welcomeMessage);
        this.renderMessage(welcomeMessage);
    }

    saveCurrentState() {
        if (!this.isInitialized) return;
        
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            this.savedState = {
                html: chatMessages.innerHTML,
                history: [...this.conversationHistory],
                mode: this.currentMode
            };
            console.log('💾 Состояние чата сохранено');
        }
    }

    restoreState() {
        if (!this.savedState) return;
        
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages && this.savedState.html) {
            chatMessages.innerHTML = this.savedState.html;
            this.conversationHistory = [...this.savedState.history];
            this.currentMode = this.savedState.mode;
            console.log('🔄 Состояние чата восстановлено');
        }
    }

    loadChatModes() {
        // Завантажуємо збережені налаштування
        const savedMode = localStorage.getItem('chatMode');
        if (savedMode) {
            this.switchMode(savedMode);
        }
    }
}

// Ініціалізуємо менеджер чату після завантаження DOM
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Ініціалізація AdvancedChatManager...');
    window.AdvancedChatManager = new AdvancedChatManager();
});

// Якщо DOM уже завантажений
if (document.readyState === 'loading') {
    // DOM ще завантажується
} else {
    // DOM вже завантажений
    console.log('🚀 DOM готовий, ініціалізуємо AdvancedChatManager...');
    window.AdvancedChatManager = new AdvancedChatManager();
}
