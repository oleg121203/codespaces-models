import React, { useCallback } from 'react'
import { Trash2, Copy, Edit3 } from 'lucide-react'

const Node = ({ 
  node, 
  isSelected, 
  onClick, 
  onDragStart,
  onConnectionStart,
  onConnectionEnd,
  canvasType 
}) => {
  const getNodeIcon = () => {
    // Return appropriate icon based on node type
    return '⚡'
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
    <g>
      {/* Node Background */}
      <rect
        x={node.position.x}
        y={node.position.y}
        width="200"
        height="100"
        rx="12"
        fill={isSelected ? 'url(#selectedGradient)' : (node.style?.backgroundColor || 'url(#nodeGradient)')}
        stroke={isSelected ? '#F59E0B' : (node.style?.borderColor || '#374151')}
        strokeWidth={isSelected ? '3' : '2'}
        className="cursor-move drop-shadow-lg"
        onMouseDown={handleMouseDown}
        filter={isSelected ? "url(#glow)" : "url(#shadow)"}
      />
      
      {/* Gradients and Filters */}
      <defs>
        <linearGradient id="nodeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1F2937" />
          <stop offset="100%" stopColor="#111827" />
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
      {ports.inputs.map((port, index) => (
        <g key={`input-${port.id}`}>
          <circle
            cx={node.position.x - 8}
            cy={node.position.y + 25 + (index * 20)}
            r="6"
            fill="#10B981"
            stroke="#065F46"
            strokeWidth="2"
            className="cursor-pointer hover:r-8 transition-all"
            onMouseDown={(e) => handlePortMouseDown(e, 'input', port.id)}
            onMouseUp={(e) => handlePortMouseUp(e, 'input', port.id)}
          />
          <text
            x={node.position.x + 10}
            y={node.position.y + 30 + (index * 20)}
            fill="#E5E7EB"
            fontSize="10"
            className="pointer-events-none select-none"
          >
            {port.label}
          </text>
        </g>
      ))}

      {/* Output Ports */}
      {ports.outputs.map((port, index) => (
        <g key={`output-${port.id}`}>
          <circle
            cx={node.position.x + 208}
            cy={node.position.y + 25 + (index * 20)}
            r="6"
            fill="#EF4444"
            stroke="#991B1B"
            strokeWidth="2"
            className="cursor-pointer hover:r-8 transition-all"
            onMouseDown={(e) => handlePortMouseDown(e, 'output', port.id)}
            onMouseUp={(e) => handlePortMouseUp(e, 'output', port.id)}
          />
          <text
            x={node.position.x + 190}
            y={node.position.y + 30 + (index * 20)}
            textAnchor="end"
            fill="white"
            fontSize="10"
            className="pointer-events-none select-none"
          >
            {port.label}
          </text>
        </g>
      ))}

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
