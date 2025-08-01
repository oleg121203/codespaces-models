import { Trash2 } from 'lucide-react'

const Connection = ({ connection, nodes, isSelected, onClick, onDelete, isTemporary = false }) => {
  // Find source and target nodes
  const sourceNode = nodes.find(n => n.id === connection.sourceId)
  const targetNode = nodes.find(n => n.id === connection.targetId)

  if (!sourceNode || !targetNode) {
    return null
  }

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
        y: baseY + 25 + (portIndex * 20)
      }
    } else {
      const portIndex = ports.inputs.findIndex(p => p.id === portId)
      return {
        x: baseX - 8,   // Left side of node  
        y: baseY + 25 + (portIndex * 20)
      }
    }
  }

  // Helper function to get node ports (same as in Node.jsx)
  const getNodePorts = (nodeType) => {
    const ports = {
      inputs: [],
      outputs: []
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

  const sourcePos = getPortPosition(sourceNode, 'output', connection.sourcePortId || connection.sourcePort)
  const targetPos = getPortPosition(targetNode, 'input', connection.targetPortId || connection.targetPort)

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
        stroke={isTemporary ? "#94a3b8" : (isSelected ? '#F59E0B' : '#4B5563')}
        strokeWidth={isTemporary ? "2" : (isSelected ? '3' : '2')}
        strokeDasharray={isTemporary ? "5,5" : (connection.style?.dashed ? '5,5' : 'none')}
        className={`${!isTemporary ? 'cursor-pointer hover:stroke-accent-primary' : ''} transition-all`}
        onClick={!isTemporary ? onClick : undefined}
        filter={isSelected && !isTemporary ? "url(#connectionGlow)" : "none"}
      />

      {/* Gradient and Glow Effects */}
      <defs>
        <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <filter id="connectionGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge> 
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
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
          <polygon
            points="0 0, 10 3.5, 0 7"
            fill={isSelected ? '#F59E0B' : '#4B5563'}
          />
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
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            filter="url(#deleteGlow)"
          />
          <filter id="deleteGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <foreignObject
            x={midX - 7}
            y={midY - 7}
            width="14"
            height="14"
            className="pointer-events-none"
          >
            <Trash2 className="w-3.5 h-3.5 text-white" />
          </foreignObject>
        </g>
      )}

      {/* Connection Label */}
      {connection.label && (
        <text
          x={midX}
          y={midY - 20}
          textAnchor="middle"
          fill="#D1D5DB"
          fontSize="12"
          className="pointer-events-none select-none"
        >
          {connection.label}
        </text>
      )}
    </g>
  )
}

export default Connection
