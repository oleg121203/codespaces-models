import { useState } from 'react'
import { Play, Square, AlertCircle, CheckCircle } from 'lucide-react'
import { useWorkflow } from '../contexts/WorkflowContext'

const WorkflowExecutor = ({ className = '' }) => {
  const { currentWorkflow, executeWorkflow, getNodeInputs } = useWorkflow()
  const [isExecuting, setIsExecuting] = useState(false)
  const [lastExecutionResult, setLastExecutionResult] = useState(null)
  const [executionLogs, setExecutionLogs] = useState([])

  // Check if workflow is ready for execution
  const isWorkflowReady = () => {
    if (!currentWorkflow?.nodes || currentWorkflow.nodes.length === 0) return false

    // Check for input nodes
    const hasInputNodes = currentWorkflow.nodes.some(node => node.type === 'input')

    // Check for output nodes
    const hasOutputNodes = currentWorkflow.nodes.some(node => node.type === 'output')

    // Check for connections
    const hasConnections = currentWorkflow.connections && currentWorkflow.connections.length > 0

    return hasInputNodes && hasOutputNodes && hasConnections
  }

  const addLog = (level, message) => {
    setExecutionLogs(prev => [
      ...prev,
      {
        timestamp: new Date().toLocaleTimeString(),
        level,
        message,
      },
    ])
  }

  const handleExecute = async () => {
    if (!isWorkflowReady()) {
      addLog('error', 'Workflow is not ready for execution')
      return
    }

    setIsExecuting(true)
    setLastExecutionResult(null)
    addLog('info', 'Starting workflow execution...')

    try {
      await executeWorkflow()
      setLastExecutionResult({ success: true, message: 'Workflow executed successfully' })
      addLog('success', 'Workflow execution completed')
    } catch (error) {
      console.error('Workflow execution error:', error)
      setLastExecutionResult({ success: false, message: error.message })
      addLog('error', `Execution failed: ${error.message}`)
    } finally {
      setIsExecuting(false)
    }
  }

  const handleStop = () => {
    setIsExecuting(false)
    addLog('warning', 'Workflow execution stopped')
  }

  const clearLogs = () => {
    setExecutionLogs([])
    setLastExecutionResult(null)
  }

  const getWorkflowStatus = () => {
    if (!currentWorkflow?.nodes) return { status: 'empty', message: 'No workflow loaded' }
    if (currentWorkflow.nodes.length === 0)
      return { status: 'empty', message: 'No nodes in workflow' }
    if (!isWorkflowReady()) return { status: 'incomplete', message: 'Workflow incomplete' }
    if (isExecuting) return { status: 'running', message: 'Executing...' }
    if (lastExecutionResult?.success)
      return { status: 'success', message: 'Last execution successful' }
    if (lastExecutionResult?.success === false)
      return { status: 'error', message: 'Last execution failed' }
    return { status: 'ready', message: 'Ready to execute' }
  }

  const status = getWorkflowStatus()

  return (
    <div className={`rounded-lg border border-gray-700 bg-gray-800 p-4 ${className}`}>
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <div
              className={`h-3 w-3 rounded-full ${
                status.status === 'running'
                  ? 'animate-pulse bg-yellow-400'
                  : status.status === 'success'
                    ? 'bg-green-400'
                    : status.status === 'error'
                      ? 'bg-red-400'
                      : status.status === 'ready'
                        ? 'bg-blue-400'
                        : 'bg-gray-400'
              }`}
            />
            <h3 className="font-medium text-white">Workflow Executor</h3>
          </div>
          <span className="text-sm text-gray-400">{status.message}</span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          {isExecuting ? (
            <button
              onClick={handleStop}
              className="flex items-center space-x-1 rounded bg-red-600 px-3 py-1.5 text-sm text-white transition-colors hover:bg-red-700"
            >
              <Square className="h-3 w-3" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              onClick={handleExecute}
              disabled={!isWorkflowReady()}
              className={`flex items-center space-x-1 rounded px-3 py-1.5 text-sm transition-colors ${
                isWorkflowReady()
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'cursor-not-allowed bg-gray-600 text-gray-400'
              }`}
            >
              <Play className="h-3 w-3" />
              <span>Execute</span>
            </button>
          )}

          <button
            onClick={clearLogs}
            className="rounded bg-gray-600 px-3 py-1.5 text-sm text-white transition-colors hover:bg-gray-700"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Workflow Info */}
      <div className="mb-4 grid grid-cols-4 gap-4 text-sm">
        <div className="rounded bg-gray-700 p-2">
          <div className="text-gray-400">Nodes</div>
          <div className="font-medium text-white">{currentWorkflow?.nodes?.length || 0}</div>
        </div>
        <div className="rounded bg-gray-700 p-2">
          <div className="text-gray-400">Connections</div>
          <div className="font-medium text-white">{currentWorkflow?.connections?.length || 0}</div>
        </div>
        <div className="rounded bg-gray-700 p-2">
          <div className="text-gray-400">Input Nodes</div>
          <div className="font-medium text-white">
            {currentWorkflow?.nodes?.filter(n => n.type === 'input').length || 0}
          </div>
        </div>
        <div className="rounded bg-gray-700 p-2">
          <div className="text-gray-400">Output Nodes</div>
          <div className="font-medium text-white">
            {currentWorkflow?.nodes?.filter(n => n.type === 'output').length || 0}
          </div>
        </div>
      </div>

      {/* Execution Result */}
      {lastExecutionResult && (
        <div
          className={`mb-4 flex items-center space-x-2 rounded-lg p-3 ${
            lastExecutionResult.success
              ? 'border border-green-700 bg-green-900/30'
              : 'border border-red-700 bg-red-900/30'
          }`}
        >
          {lastExecutionResult.success ? (
            <CheckCircle className="h-4 w-4 text-green-400" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-400" />
          )}
          <span
            className={`text-sm ${lastExecutionResult.success ? 'text-green-300' : 'text-red-300'}`}
          >
            {lastExecutionResult.message}
          </span>
        </div>
      )}

      {/* Execution Logs */}
      {executionLogs.length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-lg bg-gray-900 p-3">
          <div className="mb-2 text-xs font-medium text-gray-400">Execution Logs</div>
          <div className="space-y-1">
            {executionLogs.map((log, index) => (
              <div key={index} className="flex items-start space-x-2 text-xs">
                <span className="w-16 flex-shrink-0 font-mono text-gray-500">{log.timestamp}</span>
                <span
                  className={`w-12 flex-shrink-0 ${
                    log.level === 'error'
                      ? 'text-red-400'
                      : log.level === 'warning'
                        ? 'text-yellow-400'
                        : log.level === 'success'
                          ? 'text-green-400'
                          : 'text-blue-400'
                  }`}
                >
                  {log.level.toUpperCase()}
                </span>
                <span className="flex-1 text-gray-300">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="mt-4 flex items-center justify-between border-t border-gray-700 pt-4">
        <div className="text-xs text-gray-400">
          {isWorkflowReady() ? 'Ready to execute workflow' : 'Add nodes and connections to execute'}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              if (currentWorkflow) {
                console.log('Current workflow:', currentWorkflow)
                console.log(
                  'Node inputs check:',
                  currentWorkflow.nodes.map(node => ({
                    id: node.id,
                    type: node.type,
                    inputs: getNodeInputs(node.id),
                  }))
                )
              }
            }}
            className="text-xs text-blue-400 transition-colors hover:text-blue-300"
          >
            Debug Info
          </button>
        </div>
      </div>
    </div>
  )
}

export default WorkflowExecutor
