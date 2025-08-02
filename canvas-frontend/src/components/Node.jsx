import { useCallback } from 'react'
import { Trash2, Copy, Edit3 } from 'lucide-react'

const Node = ({
  node,
  isSelected,
  onClick,
  onDragStart,
  onConnectionStart,
  onConnectionEnd,
  onNodeEdit,
  onNodeCopy,
  onNodeDelete,
  _canvasType,
  isConnecting,
  connectionStart,
  tempConnection,
  connections = []
}) => {
  // Get color scheme based on node type
  const getNodeColors = () => {
    const colors = {
      input: {
        bg: 'from-emerald-600 to-emerald-700',
        border: 'border-emerald-800',
        text: 'text-white'
      },
      output: {
        bg: 'from-red-600 to-red-700',
        border: 'border-red-800',
        text: 'text-white'
      },
      model: {
        bg: 'from-purple-600 to-purple-700',
        border: 'border-purple-800',
        text: 'text-white'
      },
      function: {
        bg: 'from-orange-600 to-orange-700',
        border: 'border-orange-800',
        text: 'text-white'
      },
      memory: {
        bg: 'from-cyan-600 to-cyan-700',
        border: 'border-cyan-800',
        text: 'text-white'
      },
      loop: {
        bg: 'from-yellow-600 to-yellow-700',
        border: 'border-yellow-800',
        text: 'text-white'
      },
      condition: {
        bg: 'from-lime-600 to-lime-700',
        border: 'border-lime-800',
        text: 'text-white'
      },
      tool: {
        bg: 'from-violet-600 to-violet-700',
        border: 'border-violet-800',
        text: 'text-white'
      },
      prompt: {
        bg: 'from-pink-600 to-pink-700',
        border: 'border-pink-800',
        text: 'text-white'
      },
      data_source: {
        bg: 'from-blue-600 to-blue-700',
        border: 'border-blue-800',
        text: 'text-white'
      },
      data_processor: {
        bg: 'from-indigo-600 to-indigo-700',
        border: 'border-indigo-800',
        text: 'text-white'
      },
      visualizer: {
        bg: 'from-teal-600 to-teal-700',
        border: 'border-teal-800',
        text: 'text-white'
      },
      aggregator: {
        bg: 'from-sky-600 to-sky-700',
        border: 'border-sky-800',
        text: 'text-white'
      },
      filter: {
        bg: 'from-amber-600 to-amber-700',
        border: 'border-amber-800',
        text: 'text-white'
      },
      insight_generator: {
        bg: 'from-fuchsia-600 to-fuchsia-700',
        border: 'border-fuchsia-800',
        text: 'text-white'
      },
      report_builder: {
        bg: 'from-rose-600 to-rose-700',
        border: 'border-rose-800',
        text: 'text-white'
      },
      default: {
        bg: 'from-gray-600 to-gray-700',
        border: 'border-gray-800',
        text: 'text-white'
      }
    }
    return colors[node.type] || colors.default
  }

  // Get port state for visual feedback
  const getPortState = (portType, portId) => {
    // Debug log to check connections
    console.log(`🔌 Checking port state for ${node.id}:${portType}:${portId}`, {
      connections: connections || [],
      nodeId: node.id,
      portType,
      portId
    })

    if (isConnecting && connectionStart) {
      if (connectionStart.nodeId === node.id && connectionStart.portType === portType && connectionStart.portId === portId) {
        return 'connecting' // Currently connecting from this port
      }
      if (portType === 'input' && connectionStart.portType === 'output') {
        return 'compatible' // Compatible target port
      }
      if (portType === 'output' && connectionStart.portType === 'input') {
        return 'compatible' // Compatible target port
      }
      return 'inactive' // Incompatible port
    }

    // Check if port has connections - using the connections prop
    const hasConnection = connections?.some(conn =>
      (portType === 'input' && conn.targetId === node.id && conn.targetPort === portId) ||
      (portType === 'output' && conn.sourceId === node.id && conn.sourcePort === portId)
    )

    console.log(`🎯 Port state result for ${node.id}:${portType}:${portId} = ${hasConnection ? 'connected' : 'default'}`)

    return hasConnection ? 'connected' : 'default'
  }

  const getNodePorts = () => {
    const ports = {
      inputs: [],
      outputs: []
    }

    // Define ports based on node type
    switch (node.type) {
      case 'input':
        ports.outputs = [{ id: 'output', label: 'Output' }]
        break
      case 'output':
        ports.inputs = [{ id: 'input', label: 'Input' }]
        break
      case 'model':
        ports.inputs = [
          { id: 'prompt', label: 'Prompt' },
          { id: 'context', label: 'Context' }
        ]
        ports.outputs = [
          { id: 'response', label: 'Response' },
          { id: 'tokens', label: 'Tokens' }
        ]
        break
      case 'function':
        ports.inputs = [{ id: 'input', label: 'Input' }]
        ports.outputs = [{ id: 'output', label: 'Output' }]
        break
      case 'condition':
        ports.inputs = [{ id: 'input', label: 'Input' }]
        ports.outputs = [
          { id: 'true', label: 'True' },
          { id: 'false', label: 'False' }
        ]
        break
      case 'data_source':
        ports.outputs = [
          { id: 'data', label: 'Data' },
          { id: 'metadata', label: 'Metadata' }
        ]
        break
      case 'data_processor':
        ports.inputs = [{ id: 'data', label: 'Data' }]
        ports.outputs = [{ id: 'processed', label: 'Processed' }]
        break
      case 'visualizer':
        ports.inputs = [{ id: 'data', label: 'Data' }]
        ports.outputs = [{ id: 'chart', label: 'Chart' }]
        break
      case 'aggregator':
        ports.inputs = [{ id: 'data', label: 'Data' }]
        ports.outputs = [{ id: 'aggregated', label: 'Aggregated' }]
        break
      case 'filter':
        ports.inputs = [
          { id: 'data', label: 'Data' },
          { id: 'criteria', label: 'Criteria' }
        ]
        ports.outputs = [{ id: 'filtered', label: 'Filtered' }]
        break
      case 'insight_generator':
        ports.inputs = [{ id: 'data', label: 'Data' }]
        ports.outputs = [
          { id: 'insights', label: 'Insights' },
          { id: 'summary', label: 'Summary' }
        ]
        break
      case 'report_builder':
        ports.inputs = [
          { id: 'data', label: 'Data' },
          { id: 'template', label: 'Template' }
        ]
        ports.outputs = [{ id: 'report', label: 'Report' }]
        break
      default:
        ports.inputs = [{ id: 'input', label: 'Input' }]
        ports.outputs = [{ id: 'output', label: 'Output' }]
    }

    return ports
  }

  const ports = getNodePorts()
  const colors = getNodeColors()

  const handleMouseDown = useCallback((e) => {
    e.stopPropagation()
    onClick(e)
    if (!isSelected) return
    onDragStart(e)
  }, [onClick, onDragStart, isSelected])

  const handlePortMouseDown = useCallback((e, portType, portId) => {
    e.stopPropagation()
    onConnectionStart(node.id, portType, portId)
  }, [node.id, onConnectionStart])

  const handlePortMouseUp = useCallback((e, portType, portId) => {
    e.stopPropagation()
    onConnectionEnd(node.id, portType, portId)
  }, [node.id, onConnectionEnd])

  const getPortColor = (portState, portType) => {
    // Зелений для з'єднаних портів, червоний для розз'єднаних
    switch (portState) {
      case 'connecting': return 'bg-amber-500 border-amber-600'
      case 'compatible': return 'bg-blue-500 border-blue-600 animate-pulse'
      case 'connected': return 'bg-green-500 border-green-600' // Зелений для з'єднаних
      case 'inactive': return 'bg-gray-500 border-gray-600'
      default: return 'bg-red-500 border-red-600' // Червоний для розз'єднаних
    }
  }

  return (
    <div
      className={`
        relative w-48 h-24 rounded-xl shadow-lg transition-all duration-200 cursor-pointer opacity-75
        bg-gradient-to-br ${colors.bg} ${colors.border} border-2
        ${isSelected ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-transparent opacity-85' : ''}
        hover:shadow-xl transform hover:scale-105 hover:opacity-85
      `}
      onMouseDown={handleMouseDown}
    >
      {/* Node Content */}
      <div className={`p-3 h-full flex flex-col justify-center ${colors.text}`}>
        <div className="font-semibold text-sm truncate">
          {node.data.label}
        </div>
        <div className="text-xs opacity-80">
          {node.type}
        </div>
      </div>

      {/* Input Ports */}
      <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-1/2">
        {ports.inputs.map((port, index) => {
          const portState = getPortState('input', port.id)
          const portY = -16 + (index * 16) // Distribute ports vertically

          return (
            <div
              key={`input-${port.id}`}
              className="relative group"
              style={{ top: `${portY}px` }}
            >
              <div
                className={`
                  w-4 h-4 rounded-full border-2 cursor-pointer transition-all duration-200
                  ${getPortColor(portState, 'input')}
                  ${portState === 'compatible' ? 'scale-125' : ''}
                  hover:scale-110
                `}
                onMouseDown={(e) => handlePortMouseDown(e, 'input', port.id)}
                onMouseUp={(e) => handlePortMouseUp(e, 'input', port.id)}
              >
                {/* Connection indicator */}
                {portState === 'connected' && (
                  <div className="absolute inset-1 bg-white rounded-full" />
                )}
              </div>

              {/* Port Label */}
              <div className="absolute left-5 top-1/2 transform -translate-y-1/2 text-xs text-gray-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                {port.label}
              </div>
            </div>
          )
        })}
      </div>

      {/* Output Ports */}
      <div className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-1/2">
        {ports.outputs.map((port, index) => {
          const portState = getPortState('output', port.id)
          const portY = -16 + (index * 16) // Distribute ports vertically

          return (
            <div
              key={`output-${port.id}`}
              className="relative group"
              style={{ top: `${portY}px` }}
            >
              <div
                className={`
                  w-4 h-4 rounded-full border-2 cursor-pointer transition-all duration-200
                  ${getPortColor(portState, 'output')}
                  ${portState === 'compatible' ? 'scale-125' : ''}
                  hover:scale-110
                `}
                onMouseDown={(e) => handlePortMouseDown(e, 'output', port.id)}
                onMouseUp={(e) => handlePortMouseUp(e, 'output', port.id)}
              >
                {/* Connection indicator */}
                {portState === 'connected' && (
                  <div className="absolute inset-1 bg-white rounded-full" />
                )}
              </div>

              {/* Port Label */}
              <div className="absolute right-5 top-1/2 transform -translate-y-1/2 text-xs text-gray-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                {port.label}
              </div>
            </div>
          )
        })}
      </div>

      {/* Node Actions (shown when selected) */}
      {isSelected && (
        <div className="absolute top-2 right-2 flex space-x-1">
          {/* Edit Button */}
          <button
            className="w-6 h-6 rounded-full bg-black/70 hover:bg-black/90 flex items-center justify-center transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onNodeEdit?.(node)
            }}
          >
            <Edit3 className="w-3 h-3 text-white" />
          </button>

          {/* Copy Button */}
          <button
            className="w-6 h-6 rounded-full bg-black/70 hover:bg-black/90 flex items-center justify-center transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onNodeCopy?.(node)
            }}
          >
            <Copy className="w-3 h-3 text-white" />
          </button>

          {/* Delete Button */}
          <button
            className="w-6 h-6 rounded-full bg-red-600/90 hover:bg-red-700 flex items-center justify-center transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onNodeDelete?.(node)
            }}
          >
            <Trash2 className="w-3 h-3 text-white" />
          </button>
        </div>
      )}

      {/* Status Indicator */}
      {node.data.status && (
        <div className="absolute top-2 left-2">
          <div className={`
            w-3 h-3 rounded-full
            ${node.data.status === 'running' ? 'bg-amber-500' :
              node.data.status === 'success' ? 'bg-green-500' :
              node.data.status === 'error' ? 'bg-red-500' : 'bg-gray-500'}
          `} />
        </div>
      )}
    </div>
  )
}

export default Node
