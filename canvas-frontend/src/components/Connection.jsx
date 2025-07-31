import React from 'react'
import { Trash2 } from 'lucide-react'

const Connection = ({ connection, nodes, isSelected, onClick, onDelete }) => {
  // Find source and target nodes
  const sourceNode = nodes.find(n => n.id === connection.sourceId)
  const targetNode = nodes.find(n => n.id === connection.targetId)

  if (!sourceNode || !targetNode) {
    return null
  }

  // Calculate port positions
  const getPortPosition = (node, portType, portId) => {
    const baseX = node.position.x
    const baseY = node.position.y

    if (portType === 'output') {
      return {
        x: baseX + 208, // Right side of node
        y: baseY + 30   // Approximate port position
      }
    } else {
      return {
        x: baseX - 8,   // Left side of node
        y: baseY + 30   // Approximate port position
      }
    }
  }

  const sourcePos = getPortPosition(sourceNode, 'output', connection.sourcePort)
  const targetPos = getPortPosition(targetNode, 'input', connection.targetPort)

  // Calculate curve path
  const dx = targetPos.x - sourcePos.x
  const dy = targetPos.y - sourcePos.y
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
        stroke={isSelected ? '#3B82F6' : '#6B7280'}
        strokeWidth={isSelected ? '3' : '2'}
        strokeDasharray={connection.style?.dashed ? '5,5' : 'none'}
        className="cursor-pointer hover:stroke-blue-500"
        onClick={onClick}
      />

      {/* Arrow Head */}
      <defs>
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
            fill={isSelected ? '#3B82F6' : '#6B7280'}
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
            fill="rgba(220,38,38,0.9)"
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
          />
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
          fill="#6B7280"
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
