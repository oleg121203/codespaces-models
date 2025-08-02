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
  connections = [],
}) => {
  // Get color scheme based on node type
  const getNodeColors = () => {
    const colors = {
      input: {
        bg: 'from-emerald-600 to-emerald-700',
        border: 'border-emerald-800',
        text: 'text-white',
      },
      output: {
        bg: 'from-red-600 to-red-700',
        border: 'border-red-800',
        text: 'text-white',
      },
      model: {
        bg: 'from-purple-600 to-purple-700',
        border: 'border-purple-800',
        text: 'text-white',
      },
      function: {
        bg: 'from-orange-600 to-orange-700',
        border: 'border-orange-800',
        text: 'text-white',
      },
      memory: {
        bg: 'from-cyan-600 to-cyan-700',
        border: 'border-cyan-800',
        text: 'text-white',
      },
      loop: {
        bg: 'from-yellow-600 to-yellow-700',
        border: 'border-yellow-800',
        text: 'text-white',
      },
      condition: {
        bg: 'from-lime-600 to-lime-700',
        border: 'border-lime-800',
        text: 'text-white',
      },
      tool: {
        bg: 'from-violet-600 to-violet-700',
        border: 'border-violet-800',
        text: 'text-white',
      },
      prompt: {
        bg: 'from-pink-600 to-pink-700',
        border: 'border-pink-800',
        text: 'text-white',
      },
      data_source: {
        bg: 'from-blue-600 to-blue-700',
        border: 'border-blue-800',
        text: 'text-white',
      },
      data_processor: {
        bg: 'from-indigo-600 to-indigo-700',
        border: 'border-indigo-800',
        text: 'text-white',
      },
      visualizer: {
        bg: 'from-teal-600 to-teal-700',
        border: 'border-teal-800',
        text: 'text-white',
      },
      aggregator: {
        bg: 'from-sky-600 to-sky-700',
        border: 'border-sky-800',
        text: 'text-white',
      },
      filter: {
        bg: 'from-amber-600 to-amber-700',
        border: 'border-amber-800',
        text: 'text-white',
      },
      insight_generator: {
        bg: 'from-fuchsia-600 to-fuchsia-700',
        border: 'border-fuchsia-800',
        text: 'text-white',
      },
      report_builder: {
        bg: 'from-rose-600 to-rose-700',
        border: 'border-rose-800',
        text: 'text-white',
      },
      default: {
        bg: 'from-gray-600 to-gray-700',
        border: 'border-gray-800',
        text: 'text-white',
      },
    }
    return colors[node.type] || colors.default
  }

  // Get port state for visual feedback
  const getPortState = (portType, portId) => {
    if (isConnecting && connectionStart) {
      if (
        connectionStart.nodeId === node.id &&
        connectionStart.portType === portType &&
        connectionStart.portId === portId
      ) {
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
    const hasConnection = connections?.some(
      conn =>
        (portType === 'input' && conn.targetId === node.id && conn.targetPort === portId) ||
        (portType === 'output' && conn.sourceId === node.id && conn.sourcePort === portId)
    )

    return hasConnection ? 'connected' : 'default'
  }

  const getNodePorts = () => {
    const ports = {
      inputs: [],
      outputs: [],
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
          { id: 'context', label: 'Context' },
        ]
        ports.outputs = [
          { id: 'response', label: 'Response' },
          { id: 'tokens', label: 'Tokens' },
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
          { id: 'false', label: 'False' },
        ]
        break
      case 'data_source':
        ports.outputs = [
          { id: 'data', label: 'Data' },
          { id: 'metadata', label: 'Metadata' },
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
          { id: 'criteria', label: 'Criteria' },
        ]
        ports.outputs = [{ id: 'filtered', label: 'Filtered' }]
        break
      case 'insight_generator':
        ports.inputs = [{ id: 'data', label: 'Data' }]
        ports.outputs = [
          { id: 'insights', label: 'Insights' },
          { id: 'summary', label: 'Summary' },
        ]
        break
      case 'report_builder':
        ports.inputs = [
          { id: 'data', label: 'Data' },
          { id: 'template', label: 'Template' },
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

  const handleMouseDown = useCallback(
    e => {
      e.stopPropagation()
      onClick(e)
      if (!isSelected) return
      onDragStart(e)
    },
    [onClick, onDragStart, isSelected]
  )

  const handlePortMouseDown = useCallback(
    (e, portType, portId) => {
      e.stopPropagation()
      onConnectionStart(node.id, portType, portId)
    },
    [node.id, onConnectionStart]
  )

  const handlePortMouseUp = useCallback(
    (e, portType, portId) => {
      e.stopPropagation()
      onConnectionEnd(node.id, portType, portId)
    },
    [node.id, onConnectionEnd]
  )

  const getPortColor = (portState, portType, dataType = 'any') => {
    // Color based on state first
    switch (portState) {
      case 'connecting':
        return 'bg-amber-500 border-amber-600'
      case 'compatible':
        return 'bg-blue-500 border-blue-600 animate-pulse'
      case 'connected':
        // Color connected ports by data type
        switch (dataType) {
          case 'string':
            return 'bg-purple-500 border-purple-600'
          case 'number':
            return 'bg-blue-500 border-blue-600'
          case 'boolean':
            return 'bg-amber-500 border-amber-600'
          case 'object':
            return 'bg-cyan-500 border-cyan-600'
          case 'array':
            return 'bg-lime-500 border-lime-600'
          default:
            return 'bg-green-500 border-green-600'
        }
      case 'inactive':
        return 'bg-gray-500 border-gray-600'
      default:
        return 'bg-red-500 border-red-600' // Unconnected
    }
  }

  return (
    <div
      className={`
        relative h-24 w-48 cursor-pointer rounded-xl bg-gradient-to-br opacity-75 shadow-lg transition-all
        duration-200 ${colors.bg} ${colors.border} border-2
        ${isSelected ? 'opacity-85 ring-2 ring-amber-400 ring-offset-2 ring-offset-transparent' : ''}
        transform hover:scale-105 hover:opacity-85 hover:shadow-xl
      `}
      onMouseDown={handleMouseDown}
    >
      {/* Node Content */}
      <div className={`flex h-full flex-col justify-center p-3 ${colors.text}`}>
        <div className="truncate text-sm font-semibold">{node.data.label}</div>
        <div className="text-xs opacity-80">{node.type}</div>
      </div>

      {/* Input Ports */}
      <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 transform">
        {ports.inputs.map((port, index) => {
          const portState = getPortState('input', port.id)
          const portY = -16 + index * 16 // Distribute ports vertically

          // Get connection info for this port
          const connection = connections.find(
            conn => conn.targetId === node.id && conn.targetPort === port.id
          )
          const dataType = connection?.dataType || 'any'
          const hasValue = connection?.value !== null && connection?.value !== undefined

          return (
            <div key={`input-${port.id}`} className="group relative" style={{ top: `${portY}px` }}>
              <div
                className={`
                  h-4 w-4 cursor-pointer rounded-full border-2 transition-all duration-200
                  ${getPortColor(portState, 'input', dataType)}
                  ${portState === 'compatible' ? 'scale-125' : ''}
                  hover:scale-110
                `}
                onMouseDown={e => handlePortMouseDown(e, 'input', port.id)}
                onMouseUp={e => handlePortMouseUp(e, 'input', port.id)}
              >
                {/* Connection indicator */}
                {portState === 'connected' && (
                  <div className="absolute inset-1 rounded-full bg-white" />
                )}

                {/* Value indicator */}
                {hasValue && (
                  <div className="absolute -right-1 -top-1 h-2 w-2 animate-pulse rounded-full bg-yellow-400" />
                )}
              </div>

              {/* Port Label with value */}
              <div className="absolute left-5 top-1/2 -translate-y-1/2 transform whitespace-nowrap text-xs opacity-0 transition-opacity group-hover:opacity-100">
                <div className="rounded border border-gray-700 bg-gray-900 px-2 py-1">
                  <div className="font-medium text-gray-300">{port.label}</div>
                  {dataType !== 'any' && <div className="text-xs text-gray-400">{dataType}</div>}
                  {hasValue && (
                    <div className="max-w-20 truncate text-xs text-yellow-400">
                      {typeof connection.value === 'string' && connection.value.length > 15
                        ? connection.value.substring(0, 15) + '...'
                        : String(connection.value)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Output Ports */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 transform">
        {ports.outputs.map((port, index) => {
          const portState = getPortState('output', port.id)
          const portY = -16 + index * 16 // Distribute ports vertically

          // Get connections for this output port
          const outputConnections = connections.filter(
            conn => conn.sourceId === node.id && conn.sourcePort === port.id
          )
          const hasConnections = outputConnections.length > 0
          const hasValue = outputConnections.some(
            conn => conn.value !== null && conn.value !== undefined
          )

          return (
            <div key={`output-${port.id}`} className="group relative" style={{ top: `${portY}px` }}>
              <div
                className={`
                  h-4 w-4 cursor-pointer rounded-full border-2 transition-all duration-200
                  ${getPortColor(portState, 'output', hasConnections ? outputConnections[0]?.dataType : 'any')}
                  ${portState === 'compatible' ? 'scale-125' : ''}
                  hover:scale-110
                `}
                onMouseDown={e => handlePortMouseDown(e, 'output', port.id)}
                onMouseUp={e => handlePortMouseUp(e, 'output', port.id)}
              >
                {/* Connection indicator */}
                {portState === 'connected' && (
                  <div className="absolute inset-1 rounded-full bg-white" />
                )}

                {/* Value indicator */}
                {hasValue && (
                  <div className="absolute -right-1 -top-1 h-2 w-2 animate-pulse rounded-full bg-yellow-400" />
                )}

                {/* Multiple connections indicator */}
                {outputConnections.length > 1 && (
                  <div className="absolute -bottom-1 -right-1 flex h-2 w-2 items-center justify-center rounded-full bg-blue-400 text-xs">
                    <span className="text-xs font-bold text-white">{outputConnections.length}</span>
                  </div>
                )}
              </div>

              {/* Port Label with connections info */}
              <div className="absolute right-5 top-1/2 -translate-y-1/2 transform whitespace-nowrap text-xs opacity-0 transition-opacity group-hover:opacity-100">
                <div className="rounded border border-gray-700 bg-gray-900 px-2 py-1">
                  <div className="font-medium text-gray-300">{port.label}</div>
                  {hasConnections && (
                    <div className="text-xs text-gray-400">
                      {outputConnections.length} connection{outputConnections.length > 1 ? 's' : ''}
                    </div>
                  )}
                  {hasValue && outputConnections[0] && (
                    <div className="max-w-20 truncate text-xs text-yellow-400">
                      {typeof outputConnections[0].value === 'string' &&
                      outputConnections[0].value.length > 15
                        ? outputConnections[0].value.substring(0, 15) + '...'
                        : String(outputConnections[0].value)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Node Actions (shown when selected) */}
      {isSelected && (
        <div className="absolute right-2 top-2 flex space-x-1">
          {/* Edit Button */}
          <button
            className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 transition-colors hover:bg-black/90"
            onClick={e => {
              e.stopPropagation()
              onNodeEdit?.(node)
            }}
          >
            <Edit3 className="h-3 w-3 text-white" />
          </button>

          {/* Copy Button */}
          <button
            className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 transition-colors hover:bg-black/90"
            onClick={e => {
              e.stopPropagation()
              onNodeCopy?.(node)
            }}
          >
            <Copy className="h-3 w-3 text-white" />
          </button>

          {/* Delete Button */}
          <button
            className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600/90 transition-colors hover:bg-red-700"
            onClick={e => {
              e.stopPropagation()
              onNodeDelete?.(node)
            }}
          >
            <Trash2 className="h-3 w-3 text-white" />
          </button>
        </div>
      )}

      {/* Status Indicator */}
      {node.data.status && (
        <div className="absolute left-2 top-2">
          <div
            className={`
            h-3 w-3 rounded-full
            ${
              node.data.status === 'running'
                ? 'bg-amber-500'
                : node.data.status === 'success'
                  ? 'bg-green-500'
                  : node.data.status === 'error'
                    ? 'bg-red-500'
                    : 'bg-gray-500'
            }
          `}
          />
        </div>
      )}
    </div>
  )
}

export default Node
