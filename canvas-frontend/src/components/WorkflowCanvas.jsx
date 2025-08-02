import React, { useState, useRef, useCallback, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useWorkflow } from '../contexts/WorkflowContext'
import Node from './Node'
import Connection from './Connection'
import TemporaryConnection from './TemporaryConnection'
import ConnectionEditor from './ConnectionEditor'
import NodePalette from './NodePalette'
import PropertyPanel from './PropertyPanel'
import BottomPanel from './BottomPanel'
import ViewportControls from './ViewportControls'
import StatusBar from './StatusBar'
import ResizableHandle from './ResizableHandle'
import { Menu, Settings, Terminal } from 'lucide-react'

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
    updateConnection,
    selectNode,
    selectConnection,
    clearSelection,
    selectedNodes,
    selectedConnections,
  } = useWorkflow()

  // Panel states
  const [leftPanelOpen, setLeftPanelOpen] = useState(false)
  const [rightPanelOpen, setRightPanelOpen] = useState(false)
  const [bottomPanelOpen, setBottomPanelOpen] = useState(false)

  // Panel sizes (in pixels)
  const [leftPanelWidth, setLeftPanelWidth] = useState(320)
  const [rightPanelWidth, setRightPanelWidth] = useState(320)
  const [bottomPanelHeight, setBottomPanelHeight] = useState(256)

  // Panel size constraints
  const MIN_PANEL_WIDTH = 240
  const MAX_PANEL_WIDTH = 600
  const MIN_PANEL_HEIGHT = 200
  const MAX_PANEL_HEIGHT = 500

  // Canvas states
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 })
  const [showGrid, setShowGrid] = useState(true)
  const [isPanning, setIsPanning] = useState(false)
  const [lastPanPoint, setLastPanPoint] = useState({ x: 0, y: 0 })
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionStart, setConnectionStart] = useState(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [tempConnection, setTempConnection] = useState(null)
  const [isDraggingNode, setIsDraggingNode] = useState(false)
  const [draggedNode, setDraggedNode] = useState(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })

  // Connection editor state
  const [editingConnection, setEditingConnection] = useState(null)

  // Execution logs state
  const [executionLogs, setExecutionLogs] = useState([
    {
      timestamp: new Date().toLocaleTimeString(),
      level: 'info',
      message: 'Workflow canvas initialized',
    },
    {
      timestamp: new Date().toLocaleTimeString(),
      level: 'success',
      message: 'Ready for node operations',
    },
  ])

  const canvasRef = useRef(null)
  const containerRef = useRef(null)

  // Add log function
  const addLog = useCallback((level, message) => {
    setExecutionLogs(prev => [
      ...prev,
      {
        timestamp: new Date().toLocaleTimeString(),
        level,
        message,
      },
    ])
  }, [])

  // Panel resize handlers with optimized performance
  const handleLeftPanelResize = useCallback(
    delta => {
      setLeftPanelWidth(prev => {
        // For left panel with position="end", delta is NOT inverted by ResizableHandle
        // When dragging right (positive delta), panel should grow
        const newWidth = prev + delta
        return Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, newWidth))
      })
    },
    [MIN_PANEL_WIDTH, MAX_PANEL_WIDTH]
  )

  const handleRightPanelResize = useCallback(
    delta => {
      setRightPanelWidth(prev => {
        // ResizableHandle with position="start" inverts delta (drag left = positive delta)
        // When dragging left (positive delta), panel should grow
        // When dragging right (negative delta), panel should shrink
        const newWidth = prev + delta // Add because we want: drag left = expand, drag right = shrink
        return Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, newWidth))
      })
    },
    [MIN_PANEL_WIDTH, MAX_PANEL_WIDTH]
  )

  const handleBottomPanelResize = useCallback(
    delta => {
      setBottomPanelHeight(prev => {
        // ResizableHandle with position="start" gives:
        // - Positive delta when dragging up (expanding the bottom panel)
        // - Negative delta when dragging down (shrinking the bottom panel)
        // This is exactly what we want for bottom panel: drag up = expand
        const newHeight = prev + delta // Add delta: drag up (positive) = expand
        return Math.max(MIN_PANEL_HEIGHT, Math.min(MAX_PANEL_HEIGHT, newHeight))
      })
    },
    [MIN_PANEL_HEIGHT, MAX_PANEL_HEIGHT]
  )

  // Load workflow on mount
  useEffect(() => {
    if (id && workflows.length > 0) {
      const workflow = workflows.find(w => w.id === id)
      if (workflow) {
        setCurrentWorkflow(workflow)
      }
    }
  }, [id, workflows, setCurrentWorkflow])

  // Debug: Expose state to global for debugging
  useEffect(() => {
    window.__DEBUG_nodes = currentWorkflow?.nodes || []
    window.__DEBUG_connections = currentWorkflow?.connections || []
  }, [currentWorkflow])

  // Canvas event handlers
  const handleCanvasMouseDown = useCallback(
    e => {
      if (e.target === canvasRef.current || e.target === containerRef.current) {
        clearSelection()
        setIsPanning(true)
        setLastPanPoint({ x: e.clientX, y: e.clientY })
      }
    },
    [clearSelection]
  )

  const handleCanvasMouseMove = useCallback(
    e => {
      if (isDraggingNode && draggedNode) {
        // Update node position
        const canvasRect = canvasRef.current?.getBoundingClientRect()
        if (!canvasRect) return

        const newX = (e.clientX - canvasRect.left - viewport.x) / viewport.zoom - dragOffset.x
        const newY = (e.clientY - canvasRect.top - viewport.y) / viewport.zoom - dragOffset.y

        updateNode(draggedNode.id, {
          ...draggedNode,
          position: { x: newX, y: newY },
        })
      } else if (isPanning && !isConnecting) {
        const deltaX = e.clientX - lastPanPoint.x
        const deltaY = e.clientY - lastPanPoint.y

        setViewport(prev => ({
          ...prev,
          x: prev.x + deltaX,
          y: prev.y + deltaY,
        }))

        setLastPanPoint({ x: e.clientX, y: e.clientY })
      }
    },
    [
      isPanning,
      isConnecting,
      lastPanPoint,
      isDraggingNode,
      draggedNode,
      dragOffset,
      viewport,
      updateNode,
    ]
  )

  const handleCanvasMouseUp = useCallback(() => {
    setIsPanning(false)
    setIsDraggingNode(false)
    setDraggedNode(null)
    setDragOffset({ x: 0, y: 0 })

    if (isConnecting) {
      setIsConnecting(false)
      setConnectionStart(null)
      setTempConnection(null)
    }
  }, [isConnecting])

  // Zoom handlers
  const handleWheel = useCallback(
    e => {
      e.preventDefault()
      const delta = e.deltaY * -0.001
      const newZoom = Math.min(Math.max(viewport.zoom + delta, 0.1), 3)

      setViewport(prev => ({
        ...prev,
        zoom: newZoom,
      }))
    },
    [viewport.zoom]
  )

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
    const bounds = currentWorkflow.nodes.reduce(
      (acc, node) => {
        return {
          minX: Math.min(acc.minX, node.position.x),
          minY: Math.min(acc.minY, node.position.y),
          maxX: Math.max(acc.maxX, node.position.x + 200), // Approximate node width
          maxY: Math.max(acc.maxY, node.position.y + 100), // Approximate node height
        }
      },
      { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
    )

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
  const findAvailablePosition = useCallback(
    (baseX, baseY) => {
      if (!currentWorkflow?.nodes) return { x: baseX, y: baseY }

      const nodeWidth = 200
      const nodeHeight = 100
      const padding = 20

      const isPositionOccupied = (x, y) => {
        return currentWorkflow.nodes.some(node => {
          const nodeRight = node.position.x + nodeWidth
          const nodeBottom = node.position.y + nodeHeight
          const checkRight = x + nodeWidth
          const checkBottom = y + nodeHeight

          // Check if rectangles overlap
          return !(
            x >= nodeRight + padding ||
            checkRight <= node.position.x - padding ||
            y >= nodeBottom + padding ||
            checkBottom <= node.position.y - padding
          )
        })
      }

      // Start from the base position and try to find a free spot
      let currentX = baseX
      let currentY = baseY
      const gridSize = nodeWidth + padding

      // Try positions in a spiral pattern
      for (let radius = 0; radius < 10; radius++) {
        for (let angle = 0; angle < 360; angle += 45) {
          const radians = (angle * Math.PI) / 180
          const testX = baseX + radius * gridSize * Math.cos(radians)
          const testY = baseY + radius * gridSize * Math.sin(radians)

          if (!isPositionOccupied(testX, testY)) {
            return { x: Math.max(50, testX), y: Math.max(50, testY) }
          }
        }
      }

      // Fallback to a simple offset if spiral fails
      return {
        x: baseX + currentWorkflow.nodes.length * 50,
        y: baseY + currentWorkflow.nodes.length * 30,
      }
    },
    [currentWorkflow?.nodes]
  )

  const handleNodeDrop = useCallback(
    (nodeType, position) => {
      console.log('🚀 HANDLE NODE DROP CALLED!', { nodeType, position })

      const containerRect = containerRef.current?.getBoundingClientRect()
      if (!containerRect) {
        console.error('❌ Container ref not found!')
        return
      }

      // Calculate proper canvas coordinates accounting for viewport transform
      const baseCanvasX = (position.x - containerRect.left - viewport.x) / viewport.zoom
      const baseCanvasY = (position.y - containerRect.top - viewport.y) / viewport.zoom

      // Find available position without overlapping
      const availablePosition = findAvailablePosition(baseCanvasX, baseCanvasY)

      console.log('📍 Calculated canvas position:', {
        baseCanvasX,
        baseCanvasY,
        availablePosition,
        viewport,
        containerRect,
      })

      const newNode = {
        id: `node_${Date.now()}`,
        type: nodeType,
        position: availablePosition,
        data: {
          label: nodeType.charAt(0).toUpperCase() + nodeType.slice(1),
          description: `${nodeType} component`,
        },
        inputs: [],
        outputs: [],
      }

      console.log('🎨 Creating new node:', newNode)
      addNode(newNode)
      addLog('success', `Added ${nodeType} node with ID: ${newNode.id}`)
      console.log('✅ addNode called!')
    },
    [addNode, viewport, findAvailablePosition, addLog]
  )

  // Canvas drag and drop handlers
  const handleCanvasDragOver = useCallback(e => {
    // Only prevent default if there's node-type data being dragged
    const hasNodeType = e.dataTransfer.types.includes('node-type')
    if (hasNodeType) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
    }
  }, [])

  const handleCanvasDragEnter = useCallback(e => {
    e.preventDefault()
  }, [])

  const handleCanvasDrop = useCallback(
    e => {
      e.preventDefault()
      const nodeType = e.dataTransfer.getData('node-type')

      // Only handle drops that have node-type data (from node palette)
      if (!nodeType) {
        console.log('🚫 DROP EVENT IGNORED - no node-type data')
        return
      }

      console.log('🎯 DROP EVENT TRIGGERED!', { nodeType, clientX: e.clientX, clientY: e.clientY })
      handleNodeDrop(nodeType, { x: e.clientX, y: e.clientY })
    },
    [handleNodeDrop]
  )

  const handleNodeClick = useCallback(
    (nodeId, e) => {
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
    },
    [selectedNodes, selectNode, clearSelection]
  )

  const handleNodeDragStart = useCallback(
    (nodeId, e) => {
      e.stopPropagation()
      const node = currentWorkflow?.nodes?.find(n => n.id === nodeId)
      if (!node) return

      const canvasRect = canvasRef.current?.getBoundingClientRect()
      if (!canvasRect) return

      const mouseX = (e.clientX - canvasRect.left - viewport.x) / viewport.zoom
      const mouseY = (e.clientY - canvasRect.top - viewport.y) / viewport.zoom

      setIsDraggingNode(true)
      setDraggedNode(node)
      setDragOffset({
        x: mouseX - node.position.x,
        y: mouseY - node.position.y,
      })
    },
    [currentWorkflow?.nodes, viewport]
  )

  const handleConnectionStart = useCallback((nodeId, portType, portId) => {
    console.log('🔗 Connection start:', { nodeId, portType, portId })
    setIsConnecting(true)
    setConnectionStart({ nodeId, portType, portId })
  }, [])

  const handleConnectionEnd = useCallback(
    (nodeId, portType, portId) => {
      console.log('🔗 Connection end:', { nodeId, portType, portId, connectionStart })

      if (connectionStart && connectionStart.nodeId !== nodeId) {
        // Ensure we're connecting output to input or input to output
        const isValidConnection =
          (connectionStart.portType === 'output' && portType === 'input') ||
          (connectionStart.portType === 'input' && portType === 'output')

        if (isValidConnection) {
          const newConnection = {
            id: `connection_${Date.now()}`,
            sourceId: connectionStart.portType === 'output' ? connectionStart.nodeId : nodeId,
            targetId: connectionStart.portType === 'output' ? nodeId : connectionStart.nodeId,
            sourcePort: connectionStart.portType === 'output' ? connectionStart.portId : portId,
            targetPort: connectionStart.portType === 'output' ? portId : connectionStart.portId,
          }

          console.log('✅ Creating connection:', newConnection)
          addConnection(newConnection)
        } else {
          console.log('❌ Invalid connection type')
        }
      }

      setIsConnecting(false)
      setConnectionStart(null)
      setMousePosition({ x: 0, y: 0 })
    },
    [connectionStart, addConnection]
  )

  // Node action handlers
  const handleNodeEdit = useCallback(
    node => {
      addLog('info', `Editing node: ${node.data.label}`)
      // TODO: Open edit modal or navigate to edit view
    },
    [addLog]
  )

  const handleNodeCopy = useCallback(
    node => {
      const copiedNode = {
        ...node,
        id: `node_${Date.now()}`,
        position: {
          x: node.position.x + 50,
          y: node.position.y + 50,
        },
      }
      addNode(copiedNode)
      addLog('success', `Copied node: ${node.data.label}`)
    },
    [addNode, addLog]
  )

  const handleNodeDelete = useCallback(
    node => {
      deleteNode(node.id)
      addLog('warning', `Deleted node: ${node.data.label}`)
    },
    [deleteNode, addLog]
  )

  // Handle mouse move for temporary connection
  const handleMouseMove = e => {
    if (isConnecting && connectionStart) {
      const rect = e.currentTarget.getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top

      setMousePosition({ x: mouseX, y: mouseY })
    }
  }

  const handleConnectionClick = useCallback(
    (connectionId, e) => {
      e.stopPropagation()

      // Double click to edit connection
      if (e.detail === 2) {
        const connection = currentWorkflow.connections.find(c => c.id === connectionId)
        if (connection) {
          setEditingConnection(connection)
        }
        return
      }

      // Single click to select
      clearSelection()
      selectConnection(connectionId)
    },
    [selectConnection, clearSelection, currentWorkflow.connections]
  )

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = e => {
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
      <div className="flex h-screen items-center justify-center bg-gradient-dark">
        <div className="text-center">
          <div className="mb-2 text-lg text-white">Loading workflow...</div>
          <div className="text-dark-400">Please wait while we load your workflow</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gradient-dark">
      {/* Thin Status Bar */}
      <StatusBar />

      {/* Main Content */}
      <div className="relative flex flex-1">
        {/* Left Panel Toggle - Fixed Position */}
        <button
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          className="fixed left-2 top-10 z-50 rounded-lg p-2 text-dark-300 backdrop-blur-md transition-all hover:bg-dark-700/80 hover:text-white"
          title="Toggle Node Palette"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Right Panel Toggle - Fixed Position */}
        <button
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          className="fixed right-2 top-10 z-50 rounded-lg p-2 text-dark-300 backdrop-blur-md transition-all hover:bg-dark-700/80 hover:text-white"
          title="Toggle Properties"
        >
          <Settings className="h-4 w-4" />
        </button>

        {/* Bottom Panel Toggle - Fixed Position */}
        <button
          onClick={() => setBottomPanelOpen(!bottomPanelOpen)}
          className="fixed bottom-4 right-4 z-50 rounded-lg p-2 text-dark-300 backdrop-blur-md transition-all hover:bg-dark-700/80 hover:text-white"
          title="Toggle Output"
        >
          <Terminal className="h-4 w-4" />
        </button>

        {/* Left Panel - Node Palette */}
        <div
          className={`transition-all duration-300 ${
            leftPanelOpen ? '' : 'w-0'
          } relative z-30 overflow-hidden border-r border-dark-600 bg-dark-800/50 backdrop-blur-sm`}
          style={{
            width: leftPanelOpen ? `${leftPanelWidth}px` : '0px',
          }}
        >
          {leftPanelOpen && (
            <div className="h-full animate-fade-in" style={{ width: `${leftPanelWidth}px` }}>
              <NodePalette onNodeDrop={handleNodeDrop} canvasType={canvasType} />

              {/* Resize Handle for Left Panel */}
              <ResizableHandle
                direction="horizontal"
                position="end"
                onResize={handleLeftPanelResize}
                className="bg-transparent hover:bg-blue-400/20"
              />
            </div>
          )}
        </div>

        {/* Main Canvas Area */}
        <div className="relative flex flex-1 flex-col">
          {/* Canvas */}
          <div
            ref={containerRef}
            className="relative flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onWheel={handleWheel}
            onDragOver={handleCanvasDragOver}
            onDragEnter={handleCanvasDragEnter}
            onDrop={handleCanvasDrop}
            style={{
              backgroundImage: showGrid
                ? `
                radial-gradient(circle, rgba(148, 163, 184, 0.1) 1px, transparent 1px)
              `
                : 'none',
              backgroundSize: `${20 * viewport.zoom}px ${20 * viewport.zoom}px`,
              backgroundPosition: `${viewport.x}px ${viewport.y}px`,
            }}
          >
            <svg
              ref={canvasRef}
              width="100%"
              height="100%"
              className="absolute inset-0"
              onMouseMove={handleMouseMove}
              style={{
                transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
                transformOrigin: '0 0',
              }}
            >
              {/* Render Connections */}
              {currentWorkflow.connections.map(connection => (
                <Connection
                  key={connection.id}
                  connection={connection}
                  nodes={currentWorkflow.nodes}
                  isSelected={selectedConnections.includes(connection.id)}
                  onClick={e => handleConnectionClick(connection.id, e)}
                  onDelete={() => deleteConnection(connection.id)}
                />
              ))}

              {/* Render Temporary Connection */}
              {isConnecting && connectionStart && (
                <TemporaryConnection
                  startNode={currentWorkflow.nodes.find(n => n.id === connectionStart.nodeId)}
                  startPortId={connectionStart.portId}
                  startPortType={connectionStart.portType}
                  mousePosition={mousePosition}
                  nodes={currentWorkflow.nodes}
                />
              )}
            </svg>

            {/* Render Nodes as HTML elements with proper positioning */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
                transformOrigin: '0 0',
              }}
            >
              {currentWorkflow.nodes.map(node => (
                <div
                  key={node.id}
                  className="pointer-events-auto absolute"
                  style={{
                    left: node.position.x,
                    top: node.position.y,
                  }}
                >
                  <Node
                    node={node}
                    isSelected={selectedNodes.includes(node.id)}
                    onClick={e => handleNodeClick(node.id, e)}
                    onDragStart={e => handleNodeDragStart(node.id, e)}
                    onConnectionStart={handleConnectionStart}
                    onConnectionEnd={handleConnectionEnd}
                    onNodeEdit={handleNodeEdit}
                    onNodeCopy={handleNodeCopy}
                    onNodeDelete={handleNodeDelete}
                    canvasType={canvasType}
                    viewport={viewport}
                    isConnecting={isConnecting}
                    connectionStart={connectionStart}
                    tempConnection={tempConnection}
                    connections={currentWorkflow?.connections || []}
                  />
                </div>
              ))}
            </div>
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

          {/* Bottom Panel - Enhanced with Chat */}
          <div
            className={`transition-all duration-300 ${
              bottomPanelOpen ? '' : 'h-0'
            } relative overflow-hidden`}
            style={{
              height: bottomPanelOpen ? `${bottomPanelHeight}px` : '0px',
            }}
          >
            {bottomPanelOpen && (
              <>
                {/* Resize Handle for Bottom Panel */}
                <ResizableHandle
                  direction="vertical"
                  position="start"
                  onResize={handleBottomPanelResize}
                  className="bg-transparent hover:bg-blue-400/20"
                />

                <BottomPanel
                  isOpen={bottomPanelOpen}
                  onClose={() => setBottomPanelOpen(false)}
                  executionLogs={executionLogs}
                  currentWorkflow={currentWorkflow}
                />
              </>
            )}
          </div>
        </div>

        {/* Right Panel - Properties */}
        <div
          className={`transition-all duration-300 ${
            rightPanelOpen ? '' : 'w-0'
          } relative z-30 overflow-hidden border-l border-dark-600 bg-dark-800/50 backdrop-blur-sm`}
          style={{
            width: rightPanelOpen ? `${rightPanelWidth}px` : '0px',
          }}
        >
          {rightPanelOpen && (
            <>
              {/* Resize Handle for Right Panel - MOVED TO LEFT EDGE */}
              <ResizableHandle
                direction="horizontal"
                position="start"
                onResize={handleRightPanelResize}
                className="absolute left-0 top-0 z-50 bg-blue-600 transition-colors duration-200 hover:bg-blue-500 active:bg-blue-400"
                thickness={6}
              />

              <div
                className="h-full animate-fade-in pl-1"
                style={{ width: `${rightPanelWidth}px` }}
              >
                <PropertyPanel
                  selectedNodes={selectedNodes
                    .map(id => currentWorkflow.nodes.find(n => n.id === id))
                    .filter(Boolean)}
                  selectedConnections={selectedConnections
                    .map(id => currentWorkflow.connections.find(c => c.id === id))
                    .filter(Boolean)}
                  onUpdateNode={updateNode}
                  canvasType={canvasType}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Connection Editor Modal */}
      {editingConnection && (
        <ConnectionEditor
          connection={editingConnection}
          nodes={currentWorkflow.nodes}
          onUpdate={updatedConnection => {
            updateConnection(editingConnection.id, updatedConnection)
            setEditingConnection(null)
          }}
          onDelete={connectionId => {
            deleteConnection(connectionId)
            setEditingConnection(null)
          }}
          onClose={() => setEditingConnection(null)}
        />
      )}
    </div>
  )
}
