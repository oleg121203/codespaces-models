/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/advanced-chat-fixed.js */
// === РОЗШИРЕНИЙ ЧАТ З РЕЖИМАМИ ГЛИБОКОГО МИСЛЕННЯ ===

class AdvancedChatManager {
    constructor() {
        this.currentMode = 'standard'; // standard, deep_thinking, mcp_agent, reasoning
        this.conversationHistory = [];
        this.currentAgent = null;
        this.streamingActive = false;
        this.isInitialized = false;
        this.savedState = null;
        this.initializeChat();
    }

    initializeChat() {
        console.log('🚀 Ініціалізація розширеного чату...');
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
                    </div>
                </div>

                <!-- Область повідомлень -->
                <div class="chat-messages" id="chatMessages">
                    <!-- Повідомлення будуть тут -->
                </div>

                <!-- Панель вводу -->
                <div class="chat-input-panel">
                    <div class="input-controls">
                        <button class="input-btn" id="attachFileBtn" title="Прикріпити файл">
                            <i class="codicon codicon-attach"></i>
                        </button>
                        <button class="input-btn" id="voiceInputBtn" title="Голосовий ввід">
                            <i class="codicon codicon-mic"></i>
                        </button>
                    </div>
                    <div class="input-area">
                        <textarea id="chatInput" 
                                placeholder="Введіть ваше повідомлення..." 
                                rows="1"
                                style="resize: none; overflow: hidden; min-height: 20px;"></textarea>
                        <button id="sendMessageBtn" class="send-btn" title="Відправити (Enter)">
                            <i class="codicon codicon-send"></i>
                        </button>
                    </div>
                    <div class="input-info">
                        <span class="token-count" id="tokenCount">0 токенів</span>
                        <span class="model-info" id="modelInfo">gpt-4o-mini</span>
                    </div>
                </div>

                <!-- Налаштування (приховані за замовчуванням) -->
                <div class="chat-settings" id="chatSettings" style="display: none;">
                    <div class="settings-section">
                        <label for="modelSelect">Модель:</label>
                        <select id="modelSelect">
                            <option value="gpt-4o">GPT-4o</option>
                            <option value="gpt-4o-mini" selected>GPT-4o Mini</option>
                            <option value="gpt-4">GPT-4</option>
                            <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                        </select>
                    </div>
                    <div class="settings-section">
                        <label for="temperatureSlider">Температура: <span id="temperatureValue">0.7</span></label>
                        <input type="range" id="temperatureSlider" min="0" max="2" step="0.1" value="0.7">
                    </div>
                </div>
            </div>
        `;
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
            
            if (clearBtn) {
                clearBtn.addEventListener('click', () => this.clearChat());
                console.log('🗑️ Обробник очищення налаштовано');
            }
            
            if (exportBtn) {
                exportBtn.addEventListener('click', () => this.exportChat());
                console.log('📤 Обробник експорту налаштовано');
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
        console.log('🔄 Переключення режиму на:', mode);
        this.currentMode = mode;
        
        // Оновлюємо активну кнопку
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.mode === mode) {
                btn.classList.add('active');
            }
        });
        
        // Зберігаємо в localStorage
        localStorage.setItem('chatMode', mode);
        
        this.updateSystemPromptForMode(mode);
    }

    updateSystemPromptForMode(mode) {
        const systemPrompts = {
            standard: "Ви корисний AI-асистент. Відповідайте зрозуміло та допомагайте користувачу.",
            deep_thinking: "Ви експерт з глибокого аналізу. Аналізуйте питання детально, розглядайте різні аспекти та надавайте комплексні відповіді.",
            mcp_agent: "Ви MCP-агент для роботи з GitHub Models. Допомагайте з налаштуванням, використанням API та вирішенням технічних питань.",
            reasoning: "Ви експерт з логічного мислення. Розкладайте складні проблеми на кроки, показуйте логічний ланцюжок та обґрунтовуйте висновки."
        };
        
        this.systemPrompt = systemPrompts[mode] || systemPrompts.standard;
    }

    async sendMessage() {
        const chatInput = document.getElementById('chatInput');
        const message = chatInput.value.trim();
        
        if (!message) {
            console.warn('⚠️ Порожнє повідомлення');
            return;
        }
        
        console.log('📤 Відправка повідомлення:', message);
        
        // Додаємо повідомлення користувача
        this.addUserMessage(message);
        
        // Очищуємо поле вводу
        chatInput.value = '';
        this.autoResizeTextarea();
        
        // Обробляємо повідомлення
        await this.processMessage(message);
    }

    async processMessage(message) {
        console.log('🔄 Обробка повідомлення в режимі:', this.currentMode);
        
        const requestData = {
            message: message,
            mode: this.currentMode,
            history: this.conversationHistory,
            system_prompt: this.systemPrompt
        };
        
        try {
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
                default:
                    console.warn('⚠️ Невідомий режим:', this.currentMode);
                    await this.processStandardMessage(requestData);
            }
        } catch (error) {
            console.error('❌ Помилка обробки повідомлення:', error);
            this.addErrorMessage(`Помилка: ${error.message}`);
        }
    }

    async processStandardMessage(requestData) {
        console.log('💬 Обробка стандартного повідомлення...');
        // Тимчасова заглушка
        setTimeout(() => {
            this.addAssistantMessage('Це тестова відповідь у стандартному режимі. API ще не підключено.');
        }, 1000);
    }

    async processDeepThinkingMessage(requestData) {
        console.log('🧠 Обробка глибокого мислення...');
        setTimeout(() => {
            this.addAssistantMessage('Це тестова відповідь з глибоким аналізом. Детальний розбір питання буде тут.');
        }, 1500);
    }

    async processMCPMessage(requestData) {
        console.log('🤖 Обробка MCP повідомлення...');
        setTimeout(() => {
            this.addAssistantMessage('Це тестова відповідь MCP агента. Інтеграція з сервером буде налаштована.');
        }, 1200);
    }

    async processReasoningMessage(requestData) {
        console.log('💡 Обробка reasoning повідомлення...');
        setTimeout(() => {
            this.addAssistantMessage('Це тестова відповідь з логічним мисленням. Покроковий аналіз буде тут.');
        }, 1300);
    }

    addUserMessage(message) {
        const messageObj = { role: 'user', content: message, timestamp: Date.now() };
        this.conversationHistory.push(messageObj);
        this.renderMessage(messageObj);
    }

    addAssistantMessage(message) {
        const messageObj = { role: 'assistant', content: message, timestamp: Date.now() };
        this.conversationHistory.push(messageObj);
        this.renderMessage(messageObj);
    }

    addErrorMessage(message) {
        const messageObj = { role: 'error', content: message, timestamp: Date.now() };
        this.renderMessage(messageObj);
    }

    renderMessage(messageObj) {
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) {
            console.error('❌ Область повідомлень не знайдена');
            return;
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${messageObj.role}-message`;
        
        const time = new Date(messageObj.timestamp).toLocaleTimeString();
        
        let roleIcon = '';
        switch (messageObj.role) {
            case 'user':
                roleIcon = '<i class="codicon codicon-person"></i>';
                break;
            case 'assistant':
                roleIcon = '<i class="codicon codicon-robot"></i>';
                break;
            case 'error':
                roleIcon = '<i class="codicon codicon-error"></i>';
                break;
        }
        
        messageDiv.innerHTML = `
            <div class="message-header">
                ${roleIcon}
                <span class="message-role">${messageObj.role}</span>
                <span class="message-time">${time}</span>
            </div>
            <div class="message-content">${this.formatMessage(messageObj.content)}</div>
        `;
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    formatMessage(content) {
        // Базове форматування markdown
        return content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    autoResizeTextarea() {
        const textarea = document.getElementById('chatInput');
        if (textarea) {
            textarea.style.height = 'auto';
            textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
        }
    }

    updateTokenCount() {
        const chatInput = document.getElementById('chatInput');
        const tokenCount = document.getElementById('tokenCount');
        
        if (chatInput && tokenCount) {
            // Приблизний підрахунок токенів
            const text = chatInput.value;
            const approximateTokens = Math.ceil(text.length / 4);
            tokenCount.textContent = `${approximateTokens} токенів`;
        }
    }

    updateModel(model) {
        console.log('🤖 Зміна моделі на:', model);
        const modelInfo = document.getElementById('modelInfo');
        if (modelInfo) {
            modelInfo.textContent = model;
        }
        localStorage.setItem('selectedModel', model);
    }

    clearChat() {
        console.log('🗑️ Очищення чату...');
        this.conversationHistory = [];
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            chatMessages.innerHTML = '';
        }
        this.addWelcomeMessage();
    }

    exportChat() {
        console.log('📤 Експорт чату...');
        const exportData = {
            mode: this.currentMode,
            timestamp: new Date().toISOString(),
            messages: this.conversationHistory
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-export-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    attachFile() {
        console.log('📎 Прикріплення файлу...');
        // TODO: Реалізувати прикріплення файлів
        alert('Функція прикріплення файлів буде реалізована незабаром');
    }

    startVoiceInput() {
        console.log('🎤 Голосовий ввід...');
        // TODO: Реалізувати голосовий ввід
        alert('Функція голосового вводу буде реалізована незабаром');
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
            console.log('💾 Стан чату збережено');
        }
    }

    restoreState() {
        if (!this.savedState) return;
        
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages && this.savedState.html) {
            chatMessages.innerHTML = this.savedState.html;
            this.conversationHistory = [...this.savedState.history];
            this.currentMode = this.savedState.mode;
            console.log('🔄 Стан чату відновлено');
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
    if (!window.AdvancedChatManager) {
        window.AdvancedChatManager = new AdvancedChatManager();
    }
}
