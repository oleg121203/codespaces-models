import React, { useState, useRef, useCallback, useEffect } from 'react'
import { useWorkflow } from '../contexts/WorkflowContext'
import Node from './Node'
import Connection from './Connection'
import NodePalette from './NodePalette'
import PropertyPanel from './PropertyPanel'
import ViewportControls from './ViewportControls'
import { 
  Save, 
  Undo, 
  Redo, 
  Play, 
  Pause, 
  Square,
  ZoomIn,
  ZoomOut,
  Maximize,
  Grid,
  Settings
} from 'lucide-react'

const WorkflowCanvas = ({ type }) => {
  const {
    currentWorkflow,
    selectedNodes,
    selectedConnections,
    addNode,
    updateNode,
    deleteNode,
    addConnection,
    deleteConnection,
    selectNode,
    selectConnection,
    clearSelection,
    copySelected,
    pasteClipboard,
    undo,
    redo,
    viewport,
    setViewport,
    NodeTypes
  } = useWorkflow()

  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionStart, setConnectionStart] = useState(null)
  const [isPanning, setIsPanning] = useState(false)
  const [lastPanPoint, setLastPanPoint] = useState({ x: 0, y: 0 })
  const [draggedNode, setDraggedNode] = useState(null)
  const [showGrid, setShowGrid] = useState(true)
  const [isExecuting, setIsExecuting] = useState(false)

  // Canvas event handlers
  const handleCanvasClick = useCallback((e) => {
    if (e.target === canvasRef.current) {
      clearSelection()
    }
  }, [clearSelection])

  const handleCanvasDrop = useCallback((e) => {
    e.preventDefault()
    const nodeType = e.dataTransfer.getData('node-type')
    if (!nodeType) return

    const rect = canvasRef.current.getBoundingClientRect()
    const position = {
      x: (e.clientX - rect.left - viewport.x) / viewport.zoom,
      y: (e.clientY - rect.top - viewport.y) / viewport.zoom
    }

    addNode({
      type: nodeType,
      position
    })
  }, [addNode, viewport])

  const handleCanvasDragOver = useCallback((e) => {
    e.preventDefault()
  }, [])

  // Node event handlers
  const handleNodeClick = useCallback((nodeId, e) => {
    e.stopPropagation()
    selectNode(nodeId, e.ctrlKey || e.metaKey)
  }, [selectNode])

  const handleNodeDragStart = useCallback((nodeId, e) => {
    setDraggedNode(nodeId)
    const rect = canvasRef.current.getBoundingClientRect()
    setLastPanPoint({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    })
  }, [])

  const handleNodeDrag = useCallback((e) => {
    if (!draggedNode) return

    const rect = canvasRef.current.getBoundingClientRect()
    const deltaX = (e.clientX - rect.left - lastPanPoint.x) / viewport.zoom
    const deltaY = (e.clientY - rect.top - lastPanPoint.y) / viewport.zoom

    const node = currentWorkflow?.nodes.find(n => n.id === draggedNode)
    if (node) {
      updateNode(draggedNode, {
        position: {
          x: node.position.x + deltaX,
          y: node.position.y + deltaY
        }
      })
    }

    setLastPanPoint({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    })
  }, [draggedNode, lastPanPoint, viewport.zoom, currentWorkflow, updateNode])

  const handleNodeDragEnd = useCallback(() => {
    setDraggedNode(null)
  }, [])

  // Connection event handlers
  const handleConnectionStart = useCallback((nodeId, portType, portId) => {
    setIsConnecting(true)
    setConnectionStart({ nodeId, portType, portId })
  }, [])

  const handleConnectionEnd = useCallback((nodeId, portType, portId) => {
    if (!isConnecting || !connectionStart) return

    const { nodeId: sourceNodeId, portType: sourcePortType, portId: sourcePortId } = connectionStart
    
    // Validate connection
    if (sourceNodeId === nodeId) return
    if (sourcePortType === portType) return // Can't connect same port types

    const sourcePort = sourcePortType === 'output' ? sourcePortId : portId
    const targetPort = sourcePortType === 'output' ? portId : sourcePortId
    const sourceId = sourcePortType === 'output' ? sourceNodeId : nodeId
    const targetId = sourcePortType === 'output' ? nodeId : sourceNodeId

    addConnection(sourceId, targetId, sourcePort, targetPort)
    setIsConnecting(false)
    setConnectionStart(null)
  }, [isConnecting, connectionStart, addConnection])

  // Viewport controls
  const handleZoomIn = useCallback(() => {
    setViewport(prev => ({
      ...prev,
      zoom: Math.min(prev.zoom * 1.2, 3)
    }))
  }, [setViewport])

  const handleZoomOut = useCallback(() => {
    setViewport(prev => ({
      ...prev,
      zoom: Math.max(prev.zoom / 1.2, 0.1)
    }))
  }, [setViewport])

  const handleResetView = useCallback(() => {
    setViewport({ x: 0, y: 0, zoom: 1 })
  }, [setViewport])

  const handleFitToScreen = useCallback(() => {
    if (!currentWorkflow?.nodes.length) return

    const nodes = currentWorkflow.nodes
    const minX = Math.min(...nodes.map(n => n.position.x))
    const maxX = Math.max(...nodes.map(n => n.position.x + 200)) // Assuming node width 200
    const minY = Math.min(...nodes.map(n => n.position.y))
    const maxY = Math.max(...nodes.map(n => n.position.y + 100)) // Assuming node height 100

    const containerRect = containerRef.current.getBoundingClientRect()
    const contentWidth = maxX - minX
    const contentHeight = maxY - minY
    
    const scaleX = containerRect.width / contentWidth
    const scaleY = containerRect.height / contentHeight
    const scale = Math.min(scaleX, scaleY, 1) * 0.8 // 80% of available space

    setViewport({
      x: (containerRect.width - contentWidth * scale) / 2 - minX * scale,
      y: (containerRect.height - contentHeight * scale) / 2 - minY * scale,
      zoom: scale
    })
  }, [currentWorkflow, setViewport])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return

      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          selectedNodes.forEach(nodeId => deleteNode(nodeId))
          selectedConnections.forEach(connId => deleteConnection(connId))
          break
        case 'c':
          if (e.ctrlKey || e.metaKey) {
            copySelected()
          }
          break
        case 'v':
          if (e.ctrlKey || e.metaKey) {
            pasteClipboard()
          }
          break
        case 'z':
          if (e.ctrlKey || e.metaKey) {
            if (e.shiftKey) {
              redo()
            } else {
              undo()
            }
          }
          break
        case 'a':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            // Select all nodes
          }
          break
        case 'Escape':
          clearSelection()
          setIsConnecting(false)
          setConnectionStart(null)
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [selectedNodes, selectedConnections, deleteNode, deleteConnection, copySelected, pasteClipboard, undo, redo, clearSelection])

  // Mouse events for panning
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (draggedNode) {
        handleNodeDrag(e)
      } else if (isPanning) {
        const deltaX = e.clientX - lastPanPoint.x
        const deltaY = e.clientY - lastPanPoint.y
        
        setViewport(prev => ({
          ...prev,
          x: prev.x + deltaX,
          y: prev.y + deltaY
        }))
        
        setLastPanPoint({ x: e.clientX, y: e.clientY })
      }
    }

    const handleMouseUp = () => {
      if (draggedNode) {
        handleNodeDragEnd()
      }
      setIsPanning(false)
      setIsConnecting(false)
      setConnectionStart(null)
    }

    if (draggedNode || isPanning) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [draggedNode, isPanning, lastPanPoint, handleNodeDrag, handleNodeDragEnd, setViewport])

  // Execute workflow
  const handleExecute = useCallback(async () => {
    if (!currentWorkflow || isExecuting) return

    setIsExecuting(true)
    try {
      // Send workflow to MCP server for execution
      const response = await fetch('/api/workflow/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          workflow: currentWorkflow,
          type
        })
      })

      if (response.ok) {
        const result = await response.json()
        console.log('Workflow execution result:', result)
        // Handle execution result
      }
    } catch (error) {
      console.error('Workflow execution failed:', error)
    } finally {
      setIsExecuting(false)
    }
  }, [currentWorkflow, type, isExecuting])

  if (!currentWorkflow) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No workflow selected
          </h3>
          <p className="text-gray-600">
            Create a new workflow or open an existing one to get started.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex h-full">
      {/* Node Palette */}
      <NodePalette type={type} />
      
      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Toolbar */}
        <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center gap-2">
          <button
            onClick={undo}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
            title="Undo"
          >
            <Undo className="w-4 h-4" />
          </button>
          <button
            onClick={redo}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
            title="Redo"
          >
            <Redo className="w-4 h-4" />
          </button>
          
          <div className="h-4 w-px bg-gray-300 mx-1" />
          
          <button
            onClick={handleExecute}
            disabled={isExecuting}
            className={`p-2 rounded ${
              isExecuting 
                ? 'text-gray-400 cursor-not-allowed' 
                : 'text-green-600 hover:text-green-700 hover:bg-green-50'
            }`}
            title={isExecuting ? 'Executing...' : 'Execute Workflow'}
          >
            {isExecuting ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          
          <div className="h-4 w-px bg-gray-300 mx-1" />
          
          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`p-2 rounded ${
              showGrid 
                ? 'text-blue-600 bg-blue-50' 
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
            title="Toggle Grid"
          >
            <Grid className="w-4 h-4" />
          </button>

          <div className="flex-1" />

          {/* Viewport Controls */}
          <ViewportControls
            zoom={viewport.zoom}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onReset={handleResetView}
            onFitToScreen={handleFitToScreen}
          />
        </div>

        {/* Canvas Container */}
        <div 
          ref={containerRef}
          className="flex-1 relative overflow-hidden bg-gray-50"
          onMouseDown={(e) => {
            if (e.target === containerRef.current || e.target === canvasRef.current) {
              setIsPanning(true)
              setLastPanPoint({ x: e.clientX, y: e.clientY })
            }
          }}
        >
          <svg
            ref={canvasRef}
            className="absolute inset-0 w-full h-full cursor-grab"
            style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
            onClick={handleCanvasClick}
            onDrop={handleCanvasDrop}
            onDragOver={handleCanvasDragOver}
          >
            {/* Grid Pattern */}
            {showGrid && (
              <defs>
                <pattern
                  id="grid"
                  width={20 * viewport.zoom}
                  height={20 * viewport.zoom}
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d={`M ${20 * viewport.zoom} 0 L 0 0 0 ${20 * viewport.zoom}`}
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="1"
                  />
                </pattern>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </defs>
            )}

            {/* Transform group for zoom and pan */}
            <g transform={`translate(${viewport.x},${viewport.y}) scale(${viewport.zoom})`}>
              {/* Connections */}
              {currentWorkflow.connections.map(connection => (
                <Connection
                  key={connection.id}
                  connection={connection}
                  nodes={currentWorkflow.nodes}
                  isSelected={selectedConnections.includes(connection.id)}
                  onClick={() => selectConnection(connection.id)}
                  onDelete={() => deleteConnection(connection.id)}
                />
              ))}

              {/* Nodes */}
              {currentWorkflow.nodes.map(node => (
                <Node
                  key={node.id}
                  node={node}
                  isSelected={selectedNodes.includes(node.id)}
                  onClick={(e) => handleNodeClick(node.id, e)}
                  onDragStart={(e) => handleNodeDragStart(node.id, e)}
                  onConnectionStart={handleConnectionStart}
                  onConnectionEnd={handleConnectionEnd}
                  canvasType={type}
                />
              ))}
            </g>
          </svg>
        </div>
      </div>

      {/* Property Panel */}
      <PropertyPanel 
        selectedNodes={selectedNodes.map(id => 
          currentWorkflow.nodes.find(n => n.id === id)
        ).filter(Boolean)}
        selectedConnections={selectedConnections.map(id =>
          currentWorkflow.connections.find(c => c.id === id)
        ).filter(Boolean)}
        onUpdateNode={updateNode}
        canvasType={type}
      />
    </div>
  )
}

export default WorkflowCanvas
