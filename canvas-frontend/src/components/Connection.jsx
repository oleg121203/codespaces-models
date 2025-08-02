import { Trash2, AlertCircle, Zap } from 'lucide-react'

const Connection = ({ connection, nodes, isSelected, onClick, onDelete, isTemporary = false }) => {
  // Find source and target nodes
  const sourceNode = nodes.find(n => n.id === connection.sourceId)
  const targetNode = nodes.find(n => n.id === connection.targetId)

  if (!sourceNode || !targetNode) {
    return null
  }

  // Determine connection state and styling
  const hasValue = connection.value !== null && connection.value !== undefined
  const hasError = connection.metadata?.error
  const dataType = connection.dataType || 'any'

  // Get connection color based on data type and state
  const getConnectionColor = () => {
    if (hasError) return '#EF4444' // Red for errors
    if (isTemporary) return '#94A3B8' // Gray for temporary
    if (isSelected) return '#F59E0B' // Amber for selected
    if (hasValue) return '#10B981' // Green for active with data

    // Color by data type
    switch (dataType) {
      case 'string':
        return '#8B5CF6' // Purple
      case 'number':
        return '#3B82F6' // Blue
      case 'boolean':
        return '#F59E0B' // Amber
      case 'object':
        return '#06B6D4' // Cyan
      case 'array':
        return '#84CC16' // Lime
      default:
        return '#6B7280' // Gray
    }
  }

  const connectionColor = getConnectionColor()
  const strokeWidth = isTemporary ? '2' : isSelected ? '3' : hasValue ? '3' : '2'

  // Calculate port positions based on node structure
  const getPortPosition = (node, portType, portId) => {
    const baseX = node.position.x
    const baseY = node.position.y

    // Get ports configuration
    const ports = getNodePorts(node.type)

    if (portType === 'output') {
      const portIndex = ports.outputs.findIndex(p => p.id === portId)
      return {
        x: baseX + 208, // Right side of node
        y: baseY + 25 + portIndex * 20,
      }
    } else {
      const portIndex = ports.inputs.findIndex(p => p.id === portId)
      return {
        x: baseX - 8, // Left side of node
        y: baseY + 25 + portIndex * 20,
      }
    }
  }

  // Helper function to get node ports (same as in Node.jsx)
  const getNodePorts = nodeType => {
    const ports = {
      inputs: [],
      outputs: [],
    }

    switch (nodeType) {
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
      case 'memory':
        ports.inputs = [{ id: 'input', label: 'Input' }]
        ports.outputs = [{ id: 'output', label: 'Output' }]
        break
      case 'loop':
        ports.inputs = [{ id: 'input', label: 'Input' }]
        ports.outputs = [{ id: 'output', label: 'Output' }]
        break
      default:
        ports.inputs = [{ id: 'input', label: 'Input' }]
        ports.outputs = [{ id: 'output', label: 'Output' }]
    }

    return ports
  }

  const sourcePos = getPortPosition(
    sourceNode,
    'output',
    connection.sourcePortId || connection.sourcePort
  )
  const targetPos = getPortPosition(
    targetNode,
    'input',
    connection.targetPortId || connection.targetPort
  )

  // Calculate curve path
  const dx = targetPos.x - sourcePos.x
  const controlPointOffset = Math.abs(dx) * 0.5

  const path = `M ${sourcePos.x} ${sourcePos.y} 
                C ${sourcePos.x + controlPointOffset} ${sourcePos.y} 
                  ${targetPos.x - controlPointOffset} ${targetPos.y} 
                  ${targetPos.x} ${targetPos.y}`

  // Calculate midpoint for delete button
  const midX = (sourcePos.x + targetPos.x) / 2
  const midY = (sourcePos.y + targetPos.y) / 2

  return (
    <g>
      {/* Connection Path */}
      <path
        d={path}
        fill="none"
        stroke={connectionColor}
        strokeWidth={strokeWidth}
        strokeDasharray={isTemporary ? '5,5' : connection.style?.dashed ? '5,5' : 'none'}
        className={`${!isTemporary ? 'hover:stroke-opacity-80 cursor-pointer' : ''} transition-all`}
        onClick={!isTemporary ? onClick : undefined}
        filter={isSelected && !isTemporary ? 'url(#connectionGlow)' : 'none'}
      />

      {/* Data flow animation for active connections */}
      {hasValue && !isTemporary && (
        <circle r="3" fill={connectionColor} className="opacity-75">
          <animateMotion dur="2s" repeatCount="indefinite" path={path} />
        </circle>
      )}

      {/* Gradient and Glow Effects */}
      <defs>
        <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <filter id="connectionGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <marker
          id={`arrowhead-${connection.id}`}
          markerWidth="10"
          markerHeight="7"
          refX="10"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill={connectionColor} />
        </marker>
      </defs>

      <path
        d={path}
        fill="none"
        stroke="transparent"
        strokeWidth="8"
        markerEnd={`url(#arrowhead-${connection.id})`}
        className="cursor-pointer"
        onClick={onClick}
      />

      {/* Delete Button (shown when selected) */}
      {isSelected && (
        <g>
          <circle
            cx={midX}
            cy={midY}
            r="12"
            fill="rgba(239,68,68,0.9)"
            className="cursor-pointer"
            onClick={e => {
              e.stopPropagation()
              onDelete()
            }}
            filter="url(#deleteGlow)"
          />
          <filter id="deleteGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <foreignObject
            x={midX - 7}
            y={midY - 7}
            width="14"
            height="14"
            className="pointer-events-none"
          >
            <Trash2 className="h-3.5 w-3.5 text-white" />
          </foreignObject>
        </g>
      )}

      {/* Connection Label and Value */}
      {(connection.label || hasValue) && (
        <g>
          {connection.label && (
            <text
              x={midX}
              y={midY - 20}
              textAnchor="middle"
              fill="#D1D5DB"
              fontSize="10"
              className="pointer-events-none select-none font-medium"
            >
              {connection.label}
            </text>
          )}

          {hasValue && (
            <g>
              {/* Value background */}
              <rect
                x={midX - 40}
                y={midY + 8}
                width="80"
                height="16"
                fill="rgba(0, 0, 0, 0.8)"
                stroke={connectionColor}
                strokeWidth="1"
                rx="8"
                className="pointer-events-none"
              />

              {/* Value text */}
              <text
                x={midX}
                y={midY + 18}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="9"
                className="pointer-events-none select-none font-mono"
              >
                {typeof connection.value === 'string' && connection.value.length > 10
                  ? connection.value.substring(0, 10) + '...'
                  : String(connection.value)}
              </text>

              {/* Data type indicator */}
              <text
                x={midX}
                y={midY + 32}
                textAnchor="middle"
                fill={connectionColor}
                fontSize="8"
                className="pointer-events-none select-none"
              >
                {dataType}
              </text>
            </g>
          )}
        </g>
      )}

      {/* Error indicator */}
      {hasError && (
        <g>
          <circle cx={midX + 30} cy={midY} r="8" fill="#EF4444" className="pointer-events-none" />
          <text
            x={midX + 30}
            y={midY + 2}
            textAnchor="middle"
            fill="white"
            fontSize="10"
            className="pointer-events-none select-none"
          >
            !
          </text>
        </g>
      )}
    </g>
  )
}

export default Connection
