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
      'prompt',
    ]
    const hasAgentNodes = currentWorkflow?.nodes?.some(node => agentNodeTypes.includes(node.type))
    setIsAgentConnected(hasAgentNodes)
  }, [currentWorkflow?.nodes])

  // Завантаження доступних моделей
  useEffect(() => {
    const loadModels = async () => {
      try {
        const response = await apiClient.request('/models')
        if (response.success) {
          setAvailableModels(response.data.models)
          // Автоматично встановлюємо першу доступну модель, якщо ще не вибрана
          if (response.data.models.length > 0 && !selectedModel) {
            setSelectedModel(response.data.models[0].name)
          }
        }
      } catch (error) {
        console.error('Error loading models:', error)
      }
    }

    if (isAgentConnected) {
      loadModels()
    }
  }, [isAgentConnected, selectedModel])

  // Функція виконання workflow
  const executeWorkflow = async (userInput, isFullWorkflow = false) => {
    if (!currentWorkflow?.nodes || currentWorkflow.nodes.length === 0) {
      throw new Error('No workflow nodes found')
    }

    // Знайдемо Input node
    const _inputNode = currentWorkflow.nodes.find(node => node.type === 'input')

    // Знайдемо AI Model node
    const modelNode = currentWorkflow.nodes.find(node =>
      ['openai_model', 'anthropic_model', 'github_model', 'model', 'huggingface_model'].includes(
        node.type
      )
    )

    // Знайдемо Prompt node
    const promptNode = currentWorkflow.nodes.find(node => node.type === 'prompt')

    if (!modelNode) {
      throw new Error('No AI model node found in workflow')
    }

    // Використовуємо модель з workflow або вибрану модель
    const workflowModel = modelNode.data?.model || selectedModel

    // Створимо prompt з workflow або використаємо user input
    let finalPrompt = userInput
    if (promptNode?.data?.template) {
      finalPrompt = promptNode.data.template.replace('{{input}}', userInput)
    }

    // Якщо це повний workflow - симулюємо виконання всіх nodes
    if (isFullWorkflow) {
      // Логування початку виконання
      const _executionId = Date.now()
      console.log(`🚀 Executing workflow: ${currentWorkflow.id || 'unnamed'}`)

      // Симулюємо проходження через кожен node
      for (const node of currentWorkflow.nodes) {
        console.log(`📍 Processing node: ${node.type} (${node.id})`)

        // Додаємо лог для кожного node
        if (window.addExecutionLog) {
          window.addExecutionLog({
            level: 'info',
            message: `Processing ${node.type} node: ${node.data?.label || node.id}`,
            timestamp: new Date().toLocaleTimeString(),
          })
        }
      }
    }

    // Викликаємо API для inference
    const response = await apiClient.request('/models/inference', {
      method: 'POST',
      body: JSON.stringify({
        model: workflowModel,
        messages: [{ role: 'user', content: finalPrompt }],
        parameters: {
          max_tokens: modelNode.data?.max_tokens || 500,
          temperature: modelNode.data?.temperature || 0.7,
          ...modelNode.data?.parameters,
        },
      }),
    })

    return {
      response: response,
      model: workflowModel,
      prompt: finalPrompt,
      executionId: isFullWorkflow ? Date.now() : null,
    }
  }

  // Функція відправки повідомлення
  const sendMessage = async () => {
    if (!currentMessage.trim() || isLoading) return

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: currentMessage,
      timestamp: new Date().toISOString(),
    }

    setChatMessages(prev => [...prev, userMessage])
    const originalMessage = currentMessage
    setCurrentMessage('')
    setIsLoading(true)

    try {
      // Використовуємо workflow для виконання
      const result = await executeWorkflow(originalMessage, true)

      if (result.response.success && result.response.data) {
        const assistantMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content:
            result.response.data.response || result.response.data.content || 'No response received',
          model: result.model,
          prompt: result.prompt !== originalMessage ? result.prompt : undefined,
          timestamp: new Date().toISOString(),
        }
        setChatMessages(prev => [...prev, assistantMessage])

        // Логування успішного виконання
        if (window.addExecutionLog) {
          window.addExecutionLog({
            level: 'success',
            message: `Workflow executed successfully with ${result.model}`,
            timestamp: new Date().toLocaleTimeString(),
          })
        }
      } else {
        throw new Error(result.response.error || 'Failed to get response')
      }
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage = {
        id: Date.now() + 1,
        role: 'error',
        content: `Error: ${error.message || 'Failed to execute workflow'}`,
        timestamp: new Date().toISOString(),
      }
      setChatMessages(prev => [...prev, errorMessage])

      // Логування помилки
      if (window.addExecutionLog) {
        window.addExecutionLog({
          level: 'error',
          message: `Workflow execution failed: ${error.message}`,
          timestamp: new Date().toLocaleTimeString(),
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  // Обробка натискання Enter
  const handleKeyPress = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearLogs = () => {
    // This would trigger a callback to clear logs in parent component
    // For now, we'll just show a message
    console.log('Clear logs requested')
  }

  if (!isOpen) return null

  return (
    <div className="relative h-full border-t border-dark-600 bg-dark-800/80 backdrop-blur-sm">
      <div className="flex h-full flex-col">
        {/* Header with tabs */}
        <div className="flex items-center justify-between border-b border-dark-600 p-3">
          <div className="flex space-x-4">
            <button
              onClick={() => setActiveTab('logs')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'logs'
                  ? 'bg-blue-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <Terminal className="h-4 w-4" />
              <span>Execution Logs</span>
              {executionLogs && executionLogs.length > 0 && (
                <span className="rounded-full bg-blue-500 px-1.5 py-0.5 text-xs text-white">
                  {executionLogs.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'chat'
                  ? 'bg-green-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <MessageCircle className="h-4 w-4" />
              <span>Agent Chat</span>
              {isAgentConnected && <span className="h-2 w-2 rounded-full bg-green-400"></span>}
            </button>
            <button
              onClick={() => setActiveTab('execute')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'execute'
                  ? 'bg-purple-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <Play className="h-4 w-4" />
              <span>Workflow Executor</span>
              {currentWorkflow?.nodes?.length > 0 && (
                <span className="h-2 w-2 rounded-full bg-purple-400"></span>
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
                          <span>[{log.level.toUpperCase()}]</span>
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
              {/* Model Selection */}
              {isAgentConnected && availableModels.length > 0 && (
                <div className="border-b border-dark-600 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-dark-300">Model:</span>
                      <select
                        value={selectedModel}
                        onChange={e => setSelectedModel(e.target.value)}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-sm text-white"
                      >
                        {availableModels.map(model => (
                          <option key={model.name} value={model.name}>
                            {model.displayName || model.name} ({model.provider})
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-dark-500">
                        {availableModels.length} models available
                      </span>
                    </div>

                    {/* Workflow Info */}
                    {currentWorkflow && (
                      <div className="text-xs text-dark-400">
                        Workflow: {currentWorkflow.nodes?.length || 0} nodes
                      </div>
                    )}
                  </div>

                  {/* Workflow Nodes Summary */}
                  {currentWorkflow?.nodes && currentWorkflow.nodes.length > 0 && (
                    <div className="text-xs text-dark-500">
                      <span>Active nodes: </span>
                      {currentWorkflow.nodes.map(node => node.type).join(', ')}
                    </div>
                  )}
                </div>
              )}

              {/* Chat Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto p-3">
                {!isAgentConnected ? (
                  <div className="py-8 text-center">
                    <Bot className="mx-auto mb-2 h-8 w-8 text-dark-400" />
                    <p className="text-dark-400">No agent nodes detected</p>
                    <p className="mt-1 text-xs text-dark-500">
                      Add an Agent, OpenAI Model, or Anthropic Model node to start chatting
                    </p>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="py-8 text-center">
                    <MessageCircle className="mx-auto mb-2 h-8 w-8 text-green-400" />
                    <p className="text-dark-300">Ready to chat with AI models</p>
                    <p className="mt-1 text-xs text-dark-400">
                      Type a message below to start conversation
                    </p>
                  </div>
                ) : (
                  <>
                    {chatMessages.map(message => (
                      <div
                        key={message.id}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg p-3 ${
                            message.role === 'user'
                              ? 'bg-blue-600 text-white'
                              : message.role === 'error'
                                ? 'border border-red-600/30 bg-red-600/20 text-red-300'
                                : 'border border-dark-600 bg-dark-700 text-dark-100'
                          }`}
                        >
                          <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                          {message.prompt && message.prompt !== message.content && (
                            <div className="mt-2 rounded border border-dark-600 bg-dark-800/50 p-2 text-xs">
                              <span className="text-dark-400">Processed prompt: </span>
                              <span className="text-dark-200">{message.prompt}</span>
                            </div>
                          )}
                          <div
                            className={`mt-1 text-xs ${
                              message.role === 'user' ? 'text-blue-200' : 'text-dark-400'
                            }`}
                          >
                            {message.role === 'assistant' && message.model && (
                              <span>{message.model} • </span>
                            )}
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="rounded-lg border border-dark-600 bg-dark-700 p-3">
                          <div className="flex items-center space-x-2">
                            <div className="h-2 w-2 animate-pulse rounded-full bg-blue-400"></div>
                            <div
                              className="h-2 w-2 animate-pulse rounded-full bg-blue-400"
                              style={{ animationDelay: '0.2s' }}
                            ></div>
                            <div
                              className="h-2 w-2 animate-pulse rounded-full bg-blue-400"
                              style={{ animationDelay: '0.4s' }}
                            ></div>
                            <span className="ml-2 text-sm text-dark-300">AI is thinking...</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Chat Input */}
              {isAgentConnected && (
                <div className="border-t border-dark-600 p-3">
                  {/* Quick Actions */}
                  {currentWorkflow?.nodes && currentWorkflow.nodes.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      <button
                        onClick={() => setCurrentMessage('Hello! Can you tell me about yourself?')}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-xs text-dark-300 hover:bg-dark-600"
                      >
                        Test Agent
                      </button>
                      <button
                        onClick={() => setCurrentMessage('What can you help me with?')}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-xs text-dark-300 hover:bg-dark-600"
                      >
                        Capabilities
                      </button>
                      <button
                        onClick={() => setCurrentMessage('Execute a simple task for me')}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-xs text-dark-300 hover:bg-dark-600"
                      >
                        Execute Task
                      </button>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={currentMessage}
                        onChange={e => setCurrentMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type your message here..."
                        disabled={isLoading}
                        className="w-full rounded-lg border border-dark-600 bg-dark-700 px-3 py-2 text-sm text-white placeholder-dark-400 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                    <button
                      onClick={sendMessage}
                      disabled={isLoading || !currentMessage.trim()}
                      className="rounded-lg bg-blue-600 p-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-dark-600"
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
