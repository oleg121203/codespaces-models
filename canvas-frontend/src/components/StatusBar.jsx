// React import removed - using JSX transform
import { useWorkflow } from '../contexts/WorkflowContext'
import { Activity, Save, Wifi, Clock } from 'lucide-react'

export default function StatusBar() {
  const { 
    currentWorkflow, 
    isModified, 
    canvasType, 
    nodes, 
    connections 
  } = useWorkflow()

  const currentTime = new Date().toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit'
  })

  const getCanvasTypeLabel = () => {
    return canvasType === 'AGENT_BUILDER' ? 'Agent Builder' : 'Workflow Builder'
  }

  const getConnectionStatus = () => {
    // Імітуємо статус з'єднання з сервером
    return 'Connected'
  }

  return (
    <div className="h-8 bg-slate-900/90 backdrop-blur-md border-b border-slate-700/50 flex items-center justify-between px-4 text-xs text-slate-300">
      {/* Ліва частина - інформація про workflow */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Activity className="w-3 h-3 text-blue-400" />
          <span className="text-blue-400 font-medium">{getCanvasTypeLabel()}</span>
        </div>
        
        {currentWorkflow && (
          <div className="flex items-center space-x-1">
            <span className="text-slate-400">•</span>
            <span className="text-slate-200 font-medium">{currentWorkflow.name}</span>
            {isModified && (
              <div className="flex items-center space-x-1 ml-2">
                <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse" />
                <span className="text-orange-400">Unsaved</span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center space-x-3 text-slate-400">
          <span>Nodes: {nodes?.length || 0}</span>
          <span>Connections: {connections?.length || 0}</span>
        </div>
      </div>

      {/* Права частина - статус і час */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-1">
          <Wifi className="w-3 h-3 text-green-400" />
          <span className="text-green-400">{getConnectionStatus()}</span>
        </div>
        
        <div className="flex items-center space-x-1">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>{currentTime}</span>
        </div>
      </div>
    </div>
  )
}
