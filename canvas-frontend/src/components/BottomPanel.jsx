import { useState, useEffect } from 'react'
import { X, Terminal, MessageCircle, Send, Bot, Clock, CheckCircle, AlertCircle, XCircle } from 'lucide-react'

const BottomPanel = ({ 
  isOpen, 
  onClose, 
  executionLogs, 
  currentWorkflow
}) => {
  const [activeTab, setActiveTab] = useState('logs')
  const [isAgentConnected, setIsAgentConnected] = useState(false)

  // Детекція агентів у workflow
  useEffect(() => {
    const agentNodeTypes = [
      'agent', 'openai_model', 'anthropic_model', 'huggingface_model', 
      'github_model', 'custom_model', 'model', 'prompt'
    ]
    const hasAgentNodes = currentWorkflow?.nodes?.some(node => 
      agentNodeTypes.includes(node.type)
    )
    setIsAgentConnected(hasAgentNodes)
  }, [currentWorkflow?.nodes])

  const clearLogs = () => {
    // This would trigger a callback to clear logs in parent component
    // For now, we'll just show a message
    console.log('Clear logs requested')
  }

  if (!isOpen) return null

  return (
    <div className="h-full border-t border-dark-600 bg-dark-800/80 backdrop-blur-sm relative">
      <div className="h-full flex flex-col">
        {/* Header with tabs */}
        <div className="flex items-center justify-between p-3 border-b border-dark-600">
          <div className="flex space-x-4">
            <button
              onClick={() => setActiveTab('logs')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                activeTab === 'logs'
                  ? 'bg-blue-600 text-white'
                  : 'text-dark-300 hover:text-white hover:bg-dark-700'
              }`}
            >
              <Terminal className="w-4 h-4" />
              <span>Execution Logs</span>
              {executionLogs && executionLogs.length > 0 && (
                <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {executionLogs.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                activeTab === 'chat'
                  ? 'bg-green-600 text-white'
                  : 'text-dark-300 hover:text-white hover:bg-dark-700'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>Agent Chat</span>
              {isAgentConnected && (
                <span className="w-2 h-2 bg-green-400 rounded-full"></span>
              )}
            </button>
          </div>

          <div className="flex items-center space-x-2">
            {activeTab === 'logs' && (
              <button
                onClick={clearLogs}
                className="px-2 py-1 text-xs text-dark-400 hover:text-white hover:bg-dark-700 rounded"
              >
                Clear
              </button>
            )}
            {activeTab === 'chat' && (
              <button
                onClick={() => console.log('Clear chat requested')}
                className="px-2 py-1 text-xs text-dark-400 hover:text-white hover:bg-dark-700 rounded"
              >
                Clear
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 text-dark-300 hover:text-white hover:bg-dark-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'logs' && (
            <div className="h-full p-3">
              <div className="bg-dark-900 rounded-lg p-3 h-full overflow-y-auto font-mono text-sm">
                {!executionLogs || executionLogs.length === 0 ? (
                  <div className="text-dark-400 text-center py-8">
                    <Terminal className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No execution logs yet...</p>
                    <p className="text-xs mt-1">Logs will appear when you run your workflow</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {executionLogs.map((log, index) => (
                      <div key={index} className="flex space-x-2 hover:bg-dark-800/50 px-2 py-1 rounded">
                        <span className="text-dark-400 text-xs min-w-[60px]">{log.timestamp}</span>
                        <span className={`text-xs font-semibold min-w-[60px] flex items-center space-x-1 ${
                          log.level === 'error' ? 'text-red-400' :
                          log.level === 'warning' ? 'text-yellow-400' :
                          log.level === 'success' ? 'text-green-400' :
                          'text-blue-400'
                        }`}>
                          {log.level === 'error' && <XCircle className="w-3 h-3" />}
                          {log.level === 'warning' && <AlertCircle className="w-3 h-3" />}
                          {log.level === 'success' && <CheckCircle className="w-3 h-3" />}
                          {log.level === 'info' && <Clock className="w-3 h-3" />}
                          <span>[{log.level.toUpperCase()}]</span>
                        </span>
                        <span className="text-gray-300 text-xs flex-1">{log.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="h-full flex flex-col">
              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-3">
                {!isAgentConnected ? (
                  <div className="text-center py-8">
                    <Bot className="w-8 h-8 mx-auto mb-2 text-dark-400" />
                    <p className="text-dark-400">No agent nodes detected</p>
                    <p className="text-xs text-dark-500 mt-1">
                      Add an Agent, OpenAI Model, or Anthropic Model node to start chatting
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 text-green-400" />
                    <p className="text-dark-300">Agent chat functionality</p>
                    <p className="text-xs text-dark-400 mt-1">
                      Chat interface will be implemented here
                    </p>
                  </div>
                )}
              </div>

              {/* Chat Input Placeholder */}
              {isAgentConnected && (
                <div className="border-t border-dark-600 p-3">
                  <div className="flex space-x-2">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        placeholder="Chat interface to be implemented..."
                        disabled
                        className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-400 placeholder-dark-500 cursor-not-allowed"
                      />
                    </div>
                    <button
                      disabled
                      className="bg-dark-600 cursor-not-allowed text-dark-400 p-2 rounded-lg"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-dark-500">
                    Chat functionality will be available soon
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default BottomPanel
