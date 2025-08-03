import { useState, useEffect } from 'react'
import {
  X,
  Terminal,
  MessageCircle,
  Send,
  Bot,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Play,
} from 'lucide-react'
import { apiClient } from '../services/api'
import WorkflowExecutor from './WorkflowExecutor'

const BottomPanel = ({ isOpen, onClose, executionLogs, currentWorkflow }) => {
  const [activeTab, setActiveTab] = useState('logs')
  const [isAgentConnected, setIsAgentConnected] = useState(false)
  const [chatMessages, setChatMessages] = useState([])
  const [currentMessage, setCurrentMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState('')
  const [availableModels, setAvailableModels] = useState([])

  // Детекція агентів у workflow
  useEffect(() => {
    const agentNodeTypes = [
      'agent',
      'openai_model',
      'anthropic_model',
      'huggingface_model',
      'github_model',
      'custom_model',
      'model',
    ]

    if (currentWorkflow?.nodes) {
      const hasAgents = currentWorkflow.nodes.some(
        node =>
          agentNodeTypes.includes(node.type) || node.data?.type === 'agent' || node.data?.isAgent
      )
      setIsAgentConnected(hasAgents)
    } else {
      setIsAgentConnected(false)
    }
  }, [currentWorkflow])

  // Завантаження доступних моделей
  useEffect(() => {
    const loadModels = async () => {
      try {
        const response = await apiClient.request('/models')
        if (response.success && response.data?.models) {
          setAvailableModels(response.data.models)
          if (!selectedModel && response.data.models.length > 0) {
            setSelectedModel(response.data.models[0].id)
          }
        }
      } catch (error) {
        console.error('Failed to load models:', error)
      }
    }

    if (isAgentConnected) {
      loadModels()
    }
  }, [isAgentConnected, selectedModel])

  // Відправка повідомлення в чат
  const sendMessage = async () => {
    if (!currentMessage.trim() || isLoading) return

    const message = currentMessage.trim()
    setCurrentMessage('')
    setIsLoading(true)

    // Додаємо повідомлення користувача
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: message,
      timestamp: new Date().toLocaleTimeString(),
    }
    setChatMessages(prev => [...prev, userMessage])

    try {
      // Викликаємо API для отримання відповіді
      const response = await apiClient.request('/chat', {
        message,
        model: selectedModel,
        workflow: currentWorkflow,
      })

      if (response.success) {
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          content: response.data.message,
          timestamp: new Date().toLocaleTimeString(),
        }
        setChatMessages(prev => [...prev, botMessage])
      } else {
        throw new Error(response.error || 'Chat request failed')
      }
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        type: 'error',
        content: `Error: ${error.message}`,
        timestamp: new Date().toLocaleTimeString(),
      }
      setChatMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // Очищення логів
  const clearLogs = () => {
    // Логіка очищення логів передається з батьківського компонента
    if (onClose && typeof onClose === 'function') {
      // Можна додати callback для очищення логів
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-dark-600 bg-dark-800 shadow-2xl">
      <div className="flex h-96 flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-dark-600 p-3">
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('logs')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'logs'
                  ? 'bg-gradient-to-r from-emerald-600 to-blue-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <Terminal className="h-4 w-4" />
              <span>Execution Logs</span>
              {executionLogs && executionLogs.length > 0 && (
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-400"></span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'chat'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <MessageCircle className="h-4 w-4" />
              <span>AI Chat</span>
              {isAgentConnected && (
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-400"></span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('execute')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'execute'
                  ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <Play className="h-4 w-4" />
              <span>Workflow Executor</span>
              {currentWorkflow && currentWorkflow.nodes && currentWorkflow.nodes.length > 0 && (
                <span className="h-2 w-2 animate-pulse rounded-full bg-orange-400"></span>
              )}
            </button>
          </div>

          <div className="flex items-center space-x-2">
            {activeTab === 'logs' && (
              <button
                onClick={clearLogs}
                className="rounded px-2 py-1 text-xs text-dark-400 hover:bg-dark-700 hover:text-white"
              >
                Clear
              </button>
            )}
            {activeTab === 'chat' && (
              <button
                onClick={() => setChatMessages([])}
                className="rounded px-2 py-1 text-xs text-dark-400 hover:bg-dark-700 hover:text-white"
              >
                Clear
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded p-1 text-dark-300 hover:bg-dark-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'logs' && (
            <div className="h-full p-3">
              <div className="h-full overflow-y-auto rounded-lg bg-dark-900 p-3 font-mono text-sm">
                {!executionLogs || executionLogs.length === 0 ? (
                  <div className="py-8 text-center text-dark-400">
                    <Terminal className="mx-auto mb-2 h-8 w-8 opacity-50" />
                    <p>No execution logs yet...</p>
                    <p className="mt-1 text-xs">Logs will appear when you run your workflow</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {executionLogs.map((log, index) => (
                      <div
                        key={index}
                        className="flex space-x-2 rounded px-2 py-1 hover:bg-dark-800/50"
                      >
                        <span className="min-w-[60px] text-xs text-dark-400">{log.timestamp}</span>
                        <span
                          className={`flex min-w-[60px] items-center space-x-1 text-xs font-semibold ${
                            log.level === 'error'
                              ? 'text-red-400'
                              : log.level === 'warning'
                                ? 'text-yellow-400'
                                : log.level === 'success'
                                  ? 'text-green-400'
                                  : 'text-blue-400'
                          }`}
                        >
                          {log.level === 'error' && <XCircle className="h-3 w-3" />}
                          {log.level === 'warning' && <AlertCircle className="h-3 w-3" />}
                          {log.level === 'success' && <CheckCircle className="h-3 w-3" />}
                          {log.level === 'info' && <Clock className="h-3 w-3" />}
                          <span>{log.level.toUpperCase()}</span>
                        </span>
                        <span className="flex-1 text-xs text-gray-300">{log.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex h-full flex-col">
              {/* Chat Header with Model Selection */}
              {isAgentConnected && availableModels.length > 0 && (
                <div className="border-b border-dark-600 p-3">
                  <div className="flex items-center space-x-3">
                    <Bot className="h-4 w-4 text-green-400" />
                    <span className="text-sm text-dark-300">AI Model:</span>
                    <select
                      value={selectedModel}
                      onChange={e => setSelectedModel(e.target.value)}
                      className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-xs text-white focus:border-blue-500 focus:outline-none"
                    >
                      {availableModels.map(model => (
                        <option key={model.id} value={model.id}>
                          {model.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-green-400">Connected</span>
                  </div>
                </div>
              )}

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-3">
                {!isAgentConnected ? (
                  <div className="py-8 text-center text-dark-400">
                    <Bot className="mx-auto mb-2 h-8 w-8 opacity-50" />
                    <p>No AI agents detected in workflow</p>
                    <p className="mt-1 text-xs">Add an AI model or agent node to enable chat</p>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="py-8 text-center text-dark-400">
                    <MessageCircle className="mx-auto mb-2 h-8 w-8 opacity-50" />
                    <p>Start a conversation with your AI agent</p>
                    <p className="mt-1 text-xs">Type a message below to begin</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {chatMessages.map(message => (
                      <div
                        key={message.id}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                            message.type === 'user'
                              ? 'bg-blue-600 text-white'
                              : message.type === 'error'
                                ? 'border border-red-600/50 bg-red-600/20 text-red-300'
                                : 'bg-dark-700 text-gray-300'
                          }`}
                        >
                          <div className="break-words">{message.content}</div>
                          <div className="mt-1 text-xs opacity-70">{message.timestamp}</div>
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="max-w-[80%] rounded-lg bg-dark-700 px-3 py-2 text-sm text-gray-300">
                          <div className="flex items-center space-x-1">
                            <div className="h-2 w-2 animate-bounce rounded-full bg-gray-400"></div>
                            <div
                              className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
                              style={{ animationDelay: '0.1s' }}
                            ></div>
                            <div
                              className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
                              style={{ animationDelay: '0.2s' }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Chat Input */}
              {isAgentConnected && (
                <div className="border-t border-dark-600 p-3">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={currentMessage}
                      onChange={e => setCurrentMessage(e.target.value)}
                      onKeyPress={e => e.key === 'Enter' && sendMessage()}
                      placeholder="Ask your AI agent anything..."
                      disabled={isLoading}
                      className="flex-1 rounded-lg border border-dark-600 bg-dark-700 px-3 py-2 text-sm text-white placeholder-dark-400 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!currentMessage.trim() || isLoading}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-dark-500">
                    Press Enter to send • {selectedModel} selected
                    {currentWorkflow?.nodes && ` • ${currentWorkflow.nodes.length} workflow nodes`}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'execute' && (
            <div className="h-full p-3">
              <WorkflowExecutor className="h-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default BottomPanel
