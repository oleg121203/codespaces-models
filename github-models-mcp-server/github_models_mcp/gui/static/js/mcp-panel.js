/**
 * MCP Deep Thinking Panel
 * Popup panel for MCP agent interactions and deep thinking processes
 */

class MCPDeepThinkingPanel {
    constructor() {
        this.panel = null;
        this.isVisible = false;
        this.currentSession = null;
        this.thinkingSteps = [];
        this.isThinking = false;
        
        this.init();
    }

    init() {
        this.createPanel();
        this.setupEventListeners();
    }

    createPanel() {
        // Create main panel container
        this.panel = document.createElement('div');
        this.panel.className = 'mcp-deep-panel';
        this.panel.id = 'mcpDeepPanel';
        this.panel.innerHTML = `
            <div class="panel-header">
                <div class="header-left">
                    <i class="codicon codicon-brain"></i>
                    <span class="panel-title">MCP Deep Thinking</span>
                    <div class="thinking-indicator" id="thinkingIndicator">
                        <div class="dots">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                </div>
                <div class="header-controls">
                    <button class="control-btn" id="mcpMinimize" title="Minimize">
                        <i class="codicon codicon-chevron-down"></i>
                    </button>
                    <button class="control-btn" id="mcpMaximize" title="Maximize">
                        <i class="codicon codicon-chevron-up"></i>
                    </button>
                    <button class="control-btn" id="mcpClose" title="Close">
                        <i class="codicon codicon-close"></i>
                    </button>
                </div>
            </div>
            <div class="panel-content">
                <div class="thinking-workspace">
                    <div class="workspace-tabs">
                        <button class="tab-btn active" data-tab="thinking">
                            <i class="codicon codicon-lightbulb"></i>
                            Thinking Process
                        </button>
                        <button class="tab-btn" data-tab="tools">
                            <i class="codicon codicon-tools"></i>
                            MCP Tools
                        </button>
                        <button class="tab-btn" data-tab="memory">
                            <i class="codicon codicon-database"></i>
                            Memory
                        </button>
                        <button class="tab-btn" data-tab="context">
                            <i class="codicon codicon-graph"></i>
                            Context Graph
                        </button>
                    </div>
                    <div class="workspace-content">
                        <div class="tab-content active" data-tab="thinking">
                            <div class="thinking-steps" id="thinkingSteps">
                                <div class="no-thinking">
                                    <i class="codicon codicon-comment-discussion"></i>
                                    <p>Start a conversation to see deep thinking process</p>
                                </div>
                            </div>
                        </div>
                        <div class="tab-content" data-tab="tools">
                            <div class="mcp-tools">
                                <div class="tool-category">
                                    <h4><i class="codicon codicon-search"></i> Search & Analysis</h4>
                                    <div class="tool-item">
                                        <span class="tool-name">semantic_search</span>
                                        <span class="tool-status available">Available</span>
                                    </div>
                                    <div class="tool-item">
                                        <span class="tool-name">code_analysis</span>
                                        <span class="tool-status available">Available</span>
                                    </div>
                                </div>
                                <div class="tool-category">
                                    <h4><i class="codicon codicon-file-code"></i> Code Operations</h4>
                                    <div class="tool-item">
                                        <span class="tool-name">read_file</span>
                                        <span class="tool-status available">Available</span>
                                    </div>
                                    <div class="tool-item">
                                        <span class="tool-name">write_file</span>
                                        <span class="tool-status available">Available</span>
                                    </div>
                                </div>
                                <div class="tool-category">
                                    <h4><i class="codicon codicon-terminal"></i> System</h4>
                                    <div class="tool-item">
                                        <span class="tool-name">run_command</span>
                                        <span class="tool-status available">Available</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="tab-content" data-tab="memory">
                            <div class="memory-viewer">
                                <div class="memory-stats">
                                    <div class="stat-item">
                                        <span class="stat-label">Conversations</span>
                                        <span class="stat-value">0</span>
                                    </div>
                                    <div class="stat-item">
                                        <span class="stat-label">Patterns</span>
                                        <span class="stat-value">0</span>
                                    </div>
                                    <div class="stat-item">
                                        <span class="stat-label">Context Size</span>
                                        <span class="stat-value">0 KB</span>
                                    </div>
                                </div>
                                <div class="memory-content">
                                    <p class="no-memory">No memory data available</p>
                                </div>
                            </div>
                        </div>
                        <div class="tab-content" data-tab="context">
                            <div class="context-graph">
                                <div class="graph-controls">
                                    <button class="graph-btn" title="Refresh Graph">
                                        <i class="codicon codicon-refresh"></i>
                                    </button>
                                    <button class="graph-btn" title="Export Graph">
                                        <i class="codicon codicon-export"></i>
                                    </button>
                                    <button class="graph-btn" title="Reset View">
                                        <i class="codicon codicon-target"></i>
                                    </button>
                                </div>
                                <div class="graph-container">
                                    <p class="no-graph">Context graph will appear here when analysis starts</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="panel-footer">
                <div class="status-info">
                    <span class="session-info" id="sessionInfo">No active session</span>
                </div>
                <div class="panel-actions">
                    <button class="action-btn" id="clearSession">
                        <i class="codicon codicon-clear-all"></i>
                        Clear
                    </button>
                    <button class="action-btn" id="exportSession">
                        <i class="codicon codicon-save"></i>
                        Export
                    </button>
                </div>
            </div>
        `;

        // Add to body
        document.body.appendChild(this.panel);
    }

    setupEventListeners() {
        // Panel controls
        document.getElementById('mcpClose').addEventListener('click', () => this.hide());
        document.getElementById('mcpMinimize').addEventListener('click', () => this.minimize());
        document.getElementById('mcpMaximize').addEventListener('click', () => this.maximize());

        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tabName = e.currentTarget.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Actions
        document.getElementById('clearSession').addEventListener('click', () => this.clearSession());
        document.getElementById('exportSession').addEventListener('click', () => this.exportSession());

        // Dragging
        this.setupDragging();
        
        // Resizing
        this.setupResizing();
    }

    setupDragging() {
        const header = this.panel.querySelector('.panel-header');
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        header.addEventListener('mousedown', (e) => {
            if (e.target.closest('.header-controls')) return;
            
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = this.panel.offsetLeft;
            startTop = this.panel.offsetTop;
            
            header.style.cursor = 'grabbing';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            this.panel.style.left = `${startLeft + deltaX}px`;
            this.panel.style.top = `${startTop + deltaY}px`;
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                header.style.cursor = 'grab';
            }
        });
    }

    setupResizing() {
        // Add resize handles
        const resizeHandles = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
        
        resizeHandles.forEach(direction => {
            const handle = document.createElement('div');
            handle.className = `resize-handle resize-${direction}`;
            this.panel.appendChild(handle);
            
            this.setupResizeHandle(handle, direction);
        });
    }

    setupResizeHandle(handle, direction) {
        let isResizing = false;
        let startX, startY, startWidth, startHeight, startLeft, startTop;

        handle.addEventListener('mousedown', (e) => {
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = this.panel.offsetWidth;
            startHeight = this.panel.offsetHeight;
            startLeft = this.panel.offsetLeft;
            startTop = this.panel.offsetTop;
            
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            this.handleResize(direction, deltaX, deltaY, startWidth, startHeight, startLeft, startTop);
        });

        document.addEventListener('mouseup', () => {
            isResizing = false;
        });
    }

    handleResize(direction, deltaX, deltaY, startWidth, startHeight, startLeft, startTop) {
        const minWidth = 400;
        const minHeight = 300;
        
        let newWidth = startWidth;
        let newHeight = startHeight;
        let newLeft = startLeft;
        let newTop = startTop;

        if (direction.includes('e')) {
            newWidth = Math.max(minWidth, startWidth + deltaX);
        }
        if (direction.includes('w')) {
            newWidth = Math.max(minWidth, startWidth - deltaX);
            newLeft = startLeft + deltaX;
        }
        if (direction.includes('s')) {
            newHeight = Math.max(minHeight, startHeight + deltaY);
        }
        if (direction.includes('n')) {
            newHeight = Math.max(minHeight, startHeight - deltaY);
            newTop = startTop + deltaY;
        }

        this.panel.style.width = `${newWidth}px`;
        this.panel.style.height = `${newHeight}px`;
        this.panel.style.left = `${newLeft}px`;
        this.panel.style.top = `${newTop}px`;
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.dataset.tab === tabName);
        });
    }

    show() {
        this.panel.classList.add('visible');
        this.isVisible = true;
        
        // Position in bottom-right corner
        const rect = this.panel.getBoundingClientRect();
        this.panel.style.right = '20px';
        this.panel.style.bottom = '20px';
        this.panel.style.left = 'auto';
        this.panel.style.top = 'auto';
    }

    hide() {
        this.panel.classList.remove('visible');
        this.isVisible = false;
    }

    minimize() {
        this.panel.classList.add('minimized');
    }

    maximize() {
        this.panel.classList.remove('minimized');
    }

    toggle() {
        if (this.isVisible) {
            this.hide();
        } else {
            this.show();
        }
    }

    startThinking(message) {
        this.isThinking = true;
        this.currentSession = {
            id: Date.now(),
            message: message,
            startTime: new Date(),
            steps: []
        };

        // Show thinking indicator
        document.getElementById('thinkingIndicator').classList.add('active');
        
        // Update session info
        document.getElementById('sessionInfo').textContent = `Session ${this.currentSession.id} - Thinking...`;
        
        // Clear previous steps
        this.clearThinkingSteps();
        
        // Switch to thinking tab
        this.switchTab('thinking');
        
        // Show panel if hidden
        if (!this.isVisible) {
            this.show();
        }
    }

    addThinkingStep(step) {
        if (!this.currentSession) return;

        this.currentSession.steps.push(step);
        
        const stepsContainer = document.getElementById('thinkingSteps');
        const stepElement = document.createElement('div');
        stepElement.className = 'thinking-step';
        stepElement.innerHTML = `
            <div class="step-header">
                <div class="step-number">${step.number || this.currentSession.steps.length}</div>
                <div class="step-title">${step.title || 'Thinking...'}</div>
                <div class="step-time">${new Date().toLocaleTimeString()}</div>
            </div>
            <div class="step-content">
                <p>${step.content || step.description || 'Processing...'}</p>
                ${step.details ? `<div class="step-details">${step.details}</div>` : ''}
            </div>
        `;

        stepsContainer.appendChild(stepElement);
        stepsContainer.scrollTop = stepsContainer.scrollHeight;
    }

    finishThinking(result) {
        this.isThinking = false;
        
        // Hide thinking indicator
        document.getElementById('thinkingIndicator').classList.remove('active');
        
        // Update session info
        if (this.currentSession) {
            this.currentSession.endTime = new Date();
            this.currentSession.result = result;
            
            const duration = this.currentSession.endTime - this.currentSession.startTime;
            document.getElementById('sessionInfo').textContent = 
                `Session ${this.currentSession.id} - Completed in ${duration}ms`;
        }
        
        // Add final result step
        this.addThinkingStep({
            title: 'Final Result',
            content: result,
            isResult: true
        });
    }

    clearThinkingSteps() {
        const stepsContainer = document.getElementById('thinkingSteps');
        stepsContainer.innerHTML = '<div class="no-thinking"><i class="codicon codicon-loading"></i><p>Thinking process starting...</p></div>';
    }

    clearSession() {
        this.currentSession = null;
        this.thinkingSteps = [];
        this.isThinking = false;
        
        document.getElementById('thinkingIndicator').classList.remove('active');
        document.getElementById('sessionInfo').textContent = 'No active session';
        
        const stepsContainer = document.getElementById('thinkingSteps');
        stepsContainer.innerHTML = '<div class="no-thinking"><i class="codicon codicon-comment-discussion"></i><p>Start a conversation to see deep thinking process</p></div>';
    }

    exportSession() {
        if (!this.currentSession) return;
        
        const exportData = {
            session: this.currentSession,
            steps: this.thinkingSteps,
            exportTime: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `mcp-session-${this.currentSession.id}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    updateToolStatus(toolName, status) {
        const toolItems = document.querySelectorAll('.tool-item');
        toolItems.forEach(item => {
            const name = item.querySelector('.tool-name');
            if (name && name.textContent === toolName) {
                const statusEl = item.querySelector('.tool-status');
                statusEl.textContent = status;
                statusEl.className = `tool-status ${status.toLowerCase()}`;
            }
        });
    }

    updateMemoryStats(stats) {
        const statItems = document.querySelectorAll('.stat-item');
        statItems.forEach(item => {
            const label = item.querySelector('.stat-label').textContent;
            const value = item.querySelector('.stat-value');
            
            if (stats[label.toLowerCase()]) {
                value.textContent = stats[label.toLowerCase()];
            }
        });
    }
}

// Export for use in other modules
window.MCPDeepThinkingPanel = MCPDeepThinkingPanel;
