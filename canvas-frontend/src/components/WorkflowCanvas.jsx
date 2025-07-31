import React, { useState, useRef, useCallback, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useWorkflow } from '../contexts/WorkflowContext'
import Node from './Node'
import Connection from './Connection'
import NodePalette from './NodePalette'
import PropertyPanel from './PropertyPanel'
import ViewportControls from './ViewportControls'
import StatusBar from './StatusBar'
import { 
  Menu,
  Settings,
  Terminal,
  X
} from 'lucide-react'

export default function WorkflowCanvas() {
  const { id } = useParams()
  const {
    workflows,
    currentWorkflow,
    setCurrentWorkflow,
    canvasType,
    updateNode,
    addNode,
    deleteNode,
    addConnection,
    deleteConnection,
    selectNode,
    selectConnection,
    clearSelection,
    selectedNodes,
    selectedConnections
  } = useWorkflow()

  // Panel states
  const [leftPanelOpen, setLeftPanelOpen] = useState(false)
  const [rightPanelOpen, setRightPanelOpen] = useState(false)
  const [bottomPanelOpen, setBottomPanelOpen] = useState(false)

  // Canvas states
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 })
  const [showGrid, setShowGrid] = useState(true)
  const [isPanning, setIsPanning] = useState(false)
  const [lastPanPoint, setLastPanPoint] = useState({ x: 0, y: 0 })
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionStart, setConnectionStart] = useState(null)
  const [tempConnection, setTempConnection] = useState(null)

  const canvasRef = useRef(null)
  const containerRef = useRef(null)

  // Load workflow on mount
  useEffect(() => {
    if (id && workflows.length > 0) {
      const workflow = workflows.find(w => w.id === id)
      if (workflow) {
        setCurrentWorkflow(workflow)
      }
    }
  }, [id, workflows, setCurrentWorkflow])

  // Canvas event handlers
  const handleCanvasMouseDown = useCallback((e) => {
    if (e.target === canvasRef.current || e.target === containerRef.current) {
      clearSelection()
      setIsPanning(true)
      setLastPanPoint({ x: e.clientX, y: e.clientY })
    }
  }, [clearSelection])

  const handleCanvasMouseMove = useCallback((e) => {
    if (isPanning && !isConnecting) {
      const deltaX = e.clientX - lastPanPoint.x
      const deltaY = e.clientY - lastPanPoint.y
      
      setViewport(prev => ({
        ...prev,
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }))
      
      setLastPanPoint({ x: e.clientX, y: e.clientY })
    }
  }, [isPanning, isConnecting, lastPanPoint])

  const handleCanvasMouseUp = useCallback(() => {
    setIsPanning(false)
    if (isConnecting) {
      setIsConnecting(false)
      setConnectionStart(null)
      setTempConnection(null)
    }
  }, [isConnecting])

  // Zoom handlers
  const handleWheel = useCallback((e) => {
    e.preventDefault()
    const delta = e.deltaY * -0.001
    const newZoom = Math.min(Math.max(viewport.zoom + delta, 0.1), 3)
    
    setViewport(prev => ({
      ...prev,
      zoom: newZoom
    }))
  }, [viewport.zoom])

  const handleZoomIn = () => {
    setViewport(prev => ({ ...prev, zoom: Math.min(prev.zoom * 1.2, 3) }))
  }

  const handleZoomOut = () => {
    setViewport(prev => ({ ...prev, zoom: Math.max(prev.zoom / 1.2, 0.1) }))
  }

  const handleResetView = () => {
    setViewport({ x: 0, y: 0, zoom: 1 })
  }

  const handleFitToScreen = () => {
    if (!currentWorkflow?.nodes?.length) return
    
    const padding = 50
    const containerRect = containerRef.current?.getBoundingClientRect()
    if (!containerRect) return

    // Calculate bounds of all nodes
    const bounds = currentWorkflow.nodes.reduce((acc, node) => {
      return {
        minX: Math.min(acc.minX, node.position.x),
        minY: Math.min(acc.minY, node.position.y),
        maxX: Math.max(acc.maxX, node.position.x + 200), // Approximate node width
        maxY: Math.max(acc.maxY, node.position.y + 100)  // Approximate node height
      }
    }, { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity })

    const contentWidth = bounds.maxX - bounds.minX
    const contentHeight = bounds.maxY - bounds.minY
    
    const scaleX = (containerRect.width - padding * 2) / contentWidth
    const scaleY = (containerRect.height - padding * 2) / contentHeight
    const scale = Math.min(scaleX, scaleY, 1)
    
    const centerX = (bounds.minX + bounds.maxX) / 2
    const centerY = (bounds.minY + bounds.maxY) / 2
    
    const offsetX = containerRect.width / 2 - centerX * scale
    const offsetY = containerRect.height / 2 - centerY * scale
    
    setViewport({ x: offsetX, y: offsetY, zoom: scale })
  }

  // Node handlers
  const handleNodeDrop = useCallback((nodeType, position) => {
    const canvasRect = canvasRef.current?.getBoundingClientRect()
    if (!canvasRect) return

    const canvasX = (position.x - canvasRect.left - viewport.x) / viewport.zoom
    const canvasY = (position.y - canvasRect.top - viewport.y) / viewport.zoom

    const newNode = {
      id: `node_${Date.now()}`,
      type: nodeType,
      position: { x: canvasX, y: canvasY },
      data: {},
      inputs: [],
      outputs: []
    }

    addNode(newNode)
  }, [addNode, viewport])

  const handleNodeClick = useCallback((nodeId, e) => {
    e.stopPropagation()
    if (e.ctrlKey || e.metaKey) {
      // Multi-select
      if (selectedNodes.includes(nodeId)) {
        // Remove from selection
        selectNode(nodeId, false)
      } else {
        // Add to selection
        selectNode(nodeId, true)
      }
    } else {
      // Single select
      clearSelection()
      selectNode(nodeId)
    }
  }, [selectedNodes, selectNode, clearSelection])

  const handleConnectionStart = useCallback((nodeId, outputIndex) => {
    setIsConnecting(true)
    setConnectionStart({ nodeId, outputIndex })
  }, [])

  const handleConnectionEnd = useCallback((nodeId, inputIndex) => {
    if (connectionStart && connectionStart.nodeId !== nodeId) {
      const newConnection = {
        id: `connection_${Date.now()}`,
        from: {
          nodeId: connectionStart.nodeId,
          outputIndex: connectionStart.outputIndex
        },
        to: {
          nodeId,
          inputIndex
        }
      }
      addConnection(newConnection)
    }
    
    setIsConnecting(false)
    setConnectionStart(null)
    setTempConnection(null)
  }, [connectionStart, addConnection])

  const handleConnectionClick = useCallback((connectionId, e) => {
    e.stopPropagation()
    clearSelection()
    selectConnection(connectionId)
  }, [selectConnection, clearSelection])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        selectedNodes.forEach(nodeId => deleteNode(nodeId))
        selectedConnections.forEach(connId => deleteConnection(connId))
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [selectedNodes, selectedConnections, deleteNode, deleteConnection])

  if (!currentWorkflow) {
    return (
      <div className="h-screen bg-gradient-dark flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-lg mb-2">Loading workflow...</div>
          <div className="text-dark-400">Please wait while we load your workflow</div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-gradient-dark flex flex-col overflow-hidden">
      {/* Thin Status Bar */}
      <StatusBar />

      {/* Main Content */}
      <div className="flex-1 flex relative">
        {/* Left Panel Toggle - Fixed Position */}
        <button
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          className="fixed top-10 left-2 z-50 p-2 text-dark-300 hover:text-white hover:bg-dark-700/80 rounded-lg transition-all backdrop-blur-md"
          title="Toggle Node Palette"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Right Panel Toggle - Fixed Position */}
        <button
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          className="fixed top-10 right-2 z-50 p-2 text-dark-300 hover:text-white hover:bg-dark-700/80 rounded-lg transition-all backdrop-blur-md"
          title="Toggle Properties"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Bottom Panel Toggle - Fixed Position */}
        <button
          onClick={() => setBottomPanelOpen(!bottomPanelOpen)}
          className="fixed bottom-4 right-4 z-50 p-2 text-dark-300 hover:text-white hover:bg-dark-700/80 rounded-lg transition-all backdrop-blur-md"
          title="Toggle Output"
        >
          <Terminal className="w-4 h-4" />
        </button>

        {/* Left Panel - Node Palette */}
        <div className={`transition-all duration-300 ${
          leftPanelOpen ? 'w-80' : 'w-0'
        } overflow-hidden bg-dark-800/50 backdrop-blur-sm border-r border-dark-600 relative z-30`}>
          {leftPanelOpen && (
            <div className="w-80 h-full animate-fade-in">
              <NodePalette
                onNodeDrop={handleNodeDrop}
                canvasType={canvasType}
              />
            </div>
          )}
        </div>

        {/* Main Canvas Area */}
        <div className="flex-1 flex flex-col relative">
          {/* Canvas */}
          <div 
            ref={containerRef}
            className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing"
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onWheel={handleWheel}
            style={{ 
              backgroundImage: showGrid ? `
                radial-gradient(circle, rgba(148, 163, 184, 0.1) 1px, transparent 1px)
              ` : 'none',
              backgroundSize: `${20 * viewport.zoom}px ${20 * viewport.zoom}px`,
              backgroundPosition: `${viewport.x}px ${viewport.y}px`
            }}
          >
            <svg
              ref={canvasRef}
              width="100%"
              height="100%"
              className="absolute inset-0"
              style={{
                transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
                transformOrigin: '0 0'
              }}
            >
              {/* Render Connections */}
              {currentWorkflow.connections.map(connection => (
                <Connection
                  key={connection.id}
                  connection={connection}
                  nodes={currentWorkflow.nodes}
                  isSelected={selectedConnections.includes(connection.id)}
                  onClick={handleConnectionClick}
                />
              ))}
              
              {/* Render Temporary Connection */}
              {tempConnection && (
                <Connection
                  connection={tempConnection}
                  nodes={currentWorkflow.nodes}
                  isTemporary={true}
                />
              )}
            </svg>

            {/* Render Nodes */}
            {currentWorkflow.nodes.map(node => (
              <Node
                key={node.id}
                node={node}
                isSelected={selectedNodes.includes(node.id)}
                onClick={(e) => handleNodeClick(node.id, e)}
                onConnectionStart={handleConnectionStart}
                onConnectionEnd={handleConnectionEnd}
                canvasType={canvasType}
                viewport={viewport}
              />
            ))}
          </div>

          {/* Viewport Controls - Fixed Position */}
          <div className="absolute bottom-4 left-4 z-40">
            <ViewportControls
              zoom={viewport.zoom}
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onReset={handleResetView}
              onFitToScreen={handleFitToScreen}
            />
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
                canvasType={canvasType}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
