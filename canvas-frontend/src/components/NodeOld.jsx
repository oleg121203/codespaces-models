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
      default: {
        bg: 'from-gray-600 to-gray-700',
        border: 'border-gray-800',
        text: 'text-white'
      }
    }
    return colors[node.type] || colors.default
  }
        opacity: 0.85
      },
      condition: {
        gradient: ['#16A34A', '#15803D'],   // Lime
        stroke: '#166534',
        opacity: 0.85
      },
      tool: {
        gradient: ['#9333EA', '#7C3AED'],   // Violet
        stroke: '#6B21A8',
        opacity: 0.85
      },
      prompt: {
        gradient: ['#DB2777', '#BE185D'],   // Pink
        stroke: '#9D174D',
        opacity: 0.85
      },
      default: {
        gradient: ['#374151', '#1F2937'],   // Gray
        stroke: '#4B5563',
        opacity: 0.85
      }
    }
    return colors[node.type] || colors.default
  }

  // Get port state for visual feedback
  const getPortState = (portType, portId) => {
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
      (portType === 'input' && conn.target === node.id && conn.targetPort === portId) ||
      (portType === 'output' && conn.source === node.id && conn.sourcePort === portId)
    )
    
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

  return (
    <g opacity={colors.opacity}>
      {/* Node Background */}
            {/* Invisible drag area */}
      <rect
        x={node.position.x + 15}
        y={node.position.y + 5}
        width="170"
        height="90"
        fill="transparent"
        className="cursor-move"
        onMouseDown={handleMouseDown}
      />
      
      {/* Node Background */}
      <rect
        x={node.position.x + 10}
        y={node.position.y}
        width="180"
        height="100"
        rx="12"
        fill={isSelected ? 'url(#selectedGradient)' : `url(#nodeGradient-${node.type})`}
        stroke={isSelected ? '#F59E0B' : colors.stroke}
        strokeWidth="2"
        filter="url(#shadow)"
        className="drop-shadow-lg transition-all duration-200 hover:stroke-opacity-80"
        style={{ pointerEvents: 'none' }}
      />
      
      {/* Gradients and Filters */}
      <defs>
        <linearGradient id={`nodeGradient-${node.type}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colors.gradient[0]} />
          <stop offset="100%" stopColor={colors.gradient[1]} />
        </linearGradient>
        <linearGradient id="selectedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge> 
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.3"/>
        </filter>
      </defs>

      {/* Node Content */}
      <text
        x={node.position.x + 100}
        y={node.position.y + 30}
        textAnchor="middle"
        fill="white"
        fontSize="14"
        fontWeight="600"
        className="pointer-events-none select-none"
      >
        {node.data.label}
      </text>

      <text
        x={node.position.x + 100}
        y={node.position.y + 50}
        textAnchor="middle"
        fill="rgba(255,255,255,0.8)"
        fontSize="12"
        className="pointer-events-none select-none"
      >
        {node.type}
      </text>

      {/* Input Ports */}
      {ports.inputs.map((port, index) => {
        const portState = getPortState('input', port.id)
        const portY = node.position.y + 25 + (index * 20)
        
        return (
          <g key={`input-${port.id}`}>
            {/* Port Background Circle */}
            <circle
              cx={node.position.x - 8}
              cy={portY}
              r="8"
              fill="rgba(0,0,0,0.3)"
              stroke="none"
            />
            
            {/* Main Port Circle */}
            <circle
              cx={node.position.x - 8}
              cy={portY}
              r={portState === 'connecting' ? '10' : portState === 'compatible' ? '9' : '8'}
              fill={
                portState === 'connecting' ? '#F59E0B' :
                portState === 'compatible' ? '#10B981' :
                portState === 'connected' ? '#059669' :
                portState === 'inactive' ? '#6B7280' : '#10B981'
              }
              stroke={
                portState === 'connecting' ? '#D97706' :
                portState === 'compatible' ? '#047857' :
                portState === 'connected' ? '#047857' :
                portState === 'inactive' ? '#4B5563' : '#065F46'
              }
              strokeWidth="2"
              className={`cursor-pointer transition-all duration-200 ${
                portState === 'compatible' ? 'animate-pulse' : ''
              }`}
              style={{ pointerEvents: 'all', zIndex: 1000 }}
              onMouseDown={(e) => handlePortMouseDown(e, 'input', port.id)}
              onMouseUp={(e) => handlePortMouseUp(e, 'input', port.id)}
              onMouseEnter={(e) => {
                if (portState === 'compatible') {
                  e.target.setAttribute('r', '10')
                }
              }}
              onMouseLeave={(e) => {
                if (portState === 'compatible') {
                  e.target.setAttribute('r', '9')
                }
              }}
            />
            
            {/* Port Label */}
            <text
              x={node.position.x + 10}
              y={portY + 3}
              fill={portState === 'inactive' ? '#6B7280' : '#E5E7EB'}
              fontSize="10"
              className="pointer-events-none select-none"
            >
              {port.label}
            </text>
            
            {/* Connection Indicator */}
            {portState === 'connected' && (
              <circle
                cx={node.position.x - 8}
                cy={portY}
                r="3"
                fill="#FFFFFF"
                className="pointer-events-none"
              />
            )}
          </g>
        )
      })}

      {/* Output Ports */}
      {ports.outputs.map((port, index) => {
        const portState = getPortState('output', port.id)
        const portY = node.position.y + 25 + (index * 20)
        
        return (
          <g key={`output-${port.id}`}>
            {/* Port Background Circle */}
            <circle
              cx={node.position.x + 208}
              cy={portY}
              r="8"
              fill="rgba(0,0,0,0.3)"
              stroke="none"
            />
            
            {/* Main Port Circle */}
            <circle
              cx={node.position.x + 208}
              cy={portY}
              r={portState === 'connecting' ? '10' : portState === 'compatible' ? '9' : '8'}
              fill={
                portState === 'connecting' ? '#F59E0B' :
                portState === 'compatible' ? '#EF4444' :
                portState === 'connected' ? '#DC2626' :
                portState === 'inactive' ? '#6B7280' : '#EF4444'
              }
              stroke={
                portState === 'connecting' ? '#D97706' :
                portState === 'compatible' ? '#B91C1C' :
                portState === 'connected' ? '#B91C1C' :
                portState === 'inactive' ? '#4B5563' : '#991B1B'
              }
              strokeWidth="2"
              className={`cursor-pointer transition-all duration-200 ${
                portState === 'compatible' ? 'animate-pulse' : ''
              }`}
              style={{ pointerEvents: 'all', zIndex: 1000 }}
              onMouseDown={(e) => handlePortMouseDown(e, 'output', port.id)}
              onMouseUp={(e) => handlePortMouseUp(e, 'output', port.id)}
              onMouseEnter={(e) => {
                if (portState === 'compatible') {
                  e.target.setAttribute('r', '10')
                }
              }}
              onMouseLeave={(e) => {
                if (portState === 'compatible') {
                  e.target.setAttribute('r', '9')
                }
              }}
            />
            
            {/* Port Label */}
            <text
              x={node.position.x + 190}
              y={portY + 3}
              textAnchor="end"
              fill={portState === 'inactive' ? '#6B7280' : 'white'}
              fontSize="10"
              className="pointer-events-none select-none"
            >
              {port.label}
            </text>
            
            {/* Connection Indicator */}
            {portState === 'connected' && (
              <circle
                cx={node.position.x + 208}
                cy={portY}
                r="3"
                fill="#FFFFFF"
                className="pointer-events-none"
              />
            )}
          </g>
        )
      })}

      {/* Node Actions (shown when selected) */}
      {isSelected && (
        <g>
          {/* Edit Button */}
          <circle
            cx={node.position.x + 175}
            cy={node.position.y + 15}
            r="12"
            fill="rgba(0,0,0,0.7)"
            className="cursor-pointer"
          />
          <foreignObject
            x={node.position.x + 168}
            y={node.position.y + 8}
            width="14"
            height="14"
          >
            <Edit3 className="w-3.5 h-3.5 text-white" />
          </foreignObject>

          {/* Copy Button */}
          <circle
            cx={node.position.x + 150}
            cy={node.position.y + 15}
            r="12"
            fill="rgba(0,0,0,0.7)"
            className="cursor-pointer"
          />
          <foreignObject
            x={node.position.x + 143}
            y={node.position.y + 8}
            width="14"
            height="14"
          >
            <Copy className="w-3.5 h-3.5 text-white" />
          </foreignObject>

          {/* Delete Button */}
          <circle
            cx={node.position.x + 125}
            cy={node.position.y + 15}
            r="12"
            fill="rgba(220,38,38,0.9)"
            className="cursor-pointer"
          />
          <foreignObject
            x={node.position.x + 118}
            y={node.position.y + 8}
            width="14"
            height="14"
          >
            <Trash2 className="w-3.5 h-3.5 text-white" />
          </foreignObject>
        </g>
      )}

      {/* Status Indicator */}
      {node.data.status && (
        <circle
          cx={node.position.x + 20}
          cy={node.position.y + 15}
          r="6"
          fill={
            node.data.status === 'running' ? '#F59E0B' :
            node.data.status === 'success' ? '#10B981' :
            node.data.status === 'error' ? '#EF4444' : '#6B7280'
          }
        />
      )}
    </g>
  )
}

export default Node
