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
  Grid3X3,
  Settings,
  Menu,
  X,
  Layers,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Terminal,
  FileCode,
  Zap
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
  
  // Panel states
  const [leftPanelOpen, setLeftPanelOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [bottomPanelOpen, setBottomPanelOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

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
      <div className="h-screen bg-gradient-dark flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-accent rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse-glow">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            No workflow selected
          </h3>
          <p className="text-dark-300">
            Create a new workflow or open an existing one to get started.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-gradient-dark flex flex-col overflow-hidden">
      {/* Top Navigation Bar */}
      <div className="bg-dark-800/80 backdrop-blur-md border-b border-dark-600 px-4 py-3 flex items-center justify-between relative z-50">
        <div className="flex items-center gap-3">
          {/* Menu Toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 text-dark-300 hover:text-white hover:bg-dark-700 rounded-lg transition-all"
            title="Menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Left Panel Toggle */}
          <button
            onClick={() => setLeftPanelOpen(!leftPanelOpen)}
            className={`p-2 rounded-lg transition-all ${
              leftPanelOpen 
                ? 'text-accent-primary bg-accent-primary/20' 
                : 'text-dark-300 hover:text-white hover:bg-dark-700'
            }`}
            title="Toggle Components Panel"
          >
            <Layers className="w-5 h-5" />
          </button>

          {/* Workflow Info */}
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              type === 'agent_builder' ? 'bg-purple-500' : 'bg-green-500'
            }`} />
            <h1 className="text-lg font-semibold text-white">
              {currentWorkflow.name}
            </h1>
            <span className="px-2 py-1 rounded-md text-xs font-medium bg-dark-700 text-dark-200">
              {type === 'agent_builder' ? 'Agent Builder' : 'Workflow Builder'}
            </span>
          </div>
        </div>

        {/* Center Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-dark-700/50 rounded-lg p-1">
            <button
              onClick={undo}
              className="p-2 text-dark-300 hover:text-white hover:bg-dark-600 rounded transition-all"
              title="Undo"
            >
              <Undo className="w-4 h-4" />
            </button>
            <button
              onClick={redo}
              className="p-2 text-dark-300 hover:text-white hover:bg-dark-600 rounded transition-all"
              title="Redo"
            >
              <Redo className="w-4 h-4" />
            </button>
          </div>

          <div className="h-6 w-px bg-dark-600 mx-2" />

          <button
            onClick={handleExecute}
            disabled={isExecuting}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              isExecuting 
                ? 'bg-dark-600 text-dark-400 cursor-not-allowed' 
                : 'bg-gradient-accent text-white hover:shadow-glow'
            }`}
            title={isExecuting ? 'Executing...' : 'Execute Workflow'}
          >
            {isExecuting ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {isExecuting ? 'Executing...' : 'Run'}
          </button>

          <div className="h-6 w-px bg-dark-600 mx-2" />

          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`p-2 rounded-lg transition-all ${
              showGrid 
                ? 'text-accent-primary bg-accent-primary/20' 
                : 'text-dark-300 hover:text-white hover:bg-dark-700'
            }`}
            title="Toggle Grid"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <ViewportControls
            zoom={viewport.zoom}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onReset={handleResetView}
            onFitToScreen={handleFitToScreen}
          />

          {/* Right Panel Toggle */}
          <button
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            className={`p-2 rounded-lg transition-all ${
              rightPanelOpen 
                ? 'text-accent-primary bg-accent-primary/20' 
                : 'text-dark-300 hover:text-white hover:bg-dark-700'
            }`}
            title="Toggle Properties Panel"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* Bottom Panel Toggle */}
          <button
            onClick={() => setBottomPanelOpen(!bottomPanelOpen)}
            className={`p-2 rounded-lg transition-all ${
              bottomPanelOpen 
                ? 'text-accent-primary bg-accent-primary/20' 
                : 'text-dark-300 hover:text-white hover:bg-dark-700'
            }`}
            title="Toggle Output Panel"
          >
            <Terminal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex relative">
        {/* Slide-out Menu */}
        {menuOpen && (
          <div className="absolute top-0 left-0 w-80 h-full bg-dark-800/95 backdrop-blur-md border-r border-dark-600 z-40 animate-slide-in-left">
            <div className="p-4">
              <h3 className="text-lg font-semibold text-white mb-4">Workflow Menu</h3>
              <div className="space-y-2">
                <button className="w-full text-left p-3 rounded-lg text-dark-200 hover:text-white hover:bg-dark-700 transition-all">
                  <FileCode className="w-4 h-4 inline mr-2" />
                  Export Workflow
                </button>
                <button className="w-full text-left p-3 rounded-lg text-dark-200 hover:text-white hover:bg-dark-700 transition-all">
                  <Save className="w-4 h-4 inline mr-2" />
                  Save Template
                </button>
                <button className="w-full text-left p-3 rounded-lg text-dark-200 hover:text-white hover:bg-dark-700 transition-all">
                  <Settings className="w-4 h-4 inline mr-2" />
                  Workflow Settings
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Left Panel - Node Palette */}
        <div className={`transition-all duration-300 ${
          leftPanelOpen ? 'w-80' : 'w-0'
        } overflow-hidden bg-dark-800/50 backdrop-blur-sm border-r border-dark-600 relative z-30`}>
          {leftPanelOpen && (
            <div className="w-80 h-full animate-fade-in">
              <NodePalette type={type} />
            </div>
          )}
          
          {/* Left Panel Toggle Button */}
          <button
            onClick={() => setLeftPanelOpen(!leftPanelOpen)}
            className="absolute -right-3 top-1/2 transform -translate-y-1/2 w-6 h-12 bg-dark-700 hover:bg-dark-600 border border-dark-600 rounded-r-lg flex items-center justify-center text-dark-300 hover:text-white transition-all z-40"
          >
            {leftPanelOpen ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </button>
        </div>

        {/* Central Canvas Area */}
        <div className="flex-1 flex flex-col relative">
          {/* Canvas Container */}
          <div 
            ref={containerRef}
            className="flex-1 relative overflow-hidden bg-canvas-bg"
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
                      stroke="#1f1f1f"
                      strokeWidth="1"
                      opacity="0.5"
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

          {/* Bottom Panel - Output/Logs */}
          <div className={`transition-all duration-300 ${
            bottomPanelOpen ? 'h-64' : 'h-0'
          } overflow-hidden bg-dark-800/80 backdrop-blur-sm border-t border-dark-600 relative`}>
            {bottomPanelOpen && (
              <div className="h-64 p-4 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-white">Execution Output</h3>
                  <button
                    onClick={() => setBottomPanelOpen(false)}
                    className="p-1 text-dark-300 hover:text-white hover:bg-dark-700 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-dark-900 rounded-lg p-3 h-48 overflow-y-auto font-mono text-sm text-green-400">
                  <div className="text-dark-400">No execution logs yet...</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Properties */}
        <div className={`transition-all duration-300 ${
          rightPanelOpen ? 'w-80' : 'w-0'
        } overflow-hidden bg-dark-800/50 backdrop-blur-sm border-l border-dark-600 relative z-30`}>
          {rightPanelOpen && (
            <div className="w-80 h-full animate-fade-in">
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
          )}
          
          {/* Right Panel Toggle Button */}
          <button
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            className="absolute -left-3 top-1/2 transform -translate-y-1/2 w-6 h-12 bg-dark-700 hover:bg-dark-600 border border-dark-600 rounded-l-lg flex items-center justify-center text-dark-300 hover:text-white transition-all z-40"
          >
            {rightPanelOpen ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
          </button>
        </div>
      </div>
    </div>
  )
}

export default WorkflowCanvas
