const TemporaryConnection = ({ startNode, startPortId, startPortType, mousePosition, nodes }) => {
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

  // Calculate port position
  const getPortPosition = (node, portType, portId) => {
    const baseX = node.position.x
    const baseY = node.position.y
    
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

  if (!startNode) return null

  const startPos = getPortPosition(startNode, startPortType, startPortId)
  
  // Create curved path to mouse position
  const dx = mousePosition.x - startPos.x
  const dy = mousePosition.y - startPos.y
  const controlPointOffset = Math.max(50, Math.abs(dx) * 0.3)

  const path = `M ${startPos.x},${startPos.y} C ${startPos.x + controlPointOffset},${startPos.y} ${mousePosition.x - controlPointOffset},${mousePosition.y} ${mousePosition.x},${mousePosition.y}`

  return (
    <g>
      {/* Temporary connection path */}
      <path
        d={path}
        stroke="#94a3b8"
        strokeWidth="2"
        fill="none"
        strokeDasharray="5,5"
        opacity="0.7"
        className="pointer-events-none"
      />
      
      {/* End circle at mouse position */}
      <circle
        cx={mousePosition.x}
        cy={mousePosition.y}
        r="4"
        fill="#94a3b8"
        opacity="0.7"
        className="pointer-events-none"
      />
    </g>
  )
}

export default TemporaryConnection
