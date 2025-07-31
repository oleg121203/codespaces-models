import React, { createContext, useContext, useState, useEffect } from 'react'

const CanvasTypes = {
  AGENT_BUILDER: 'agent_builder',    // Для розробки мультимодальних систем
  WORKFLOW_BUILDER: 'workflow_builder' // Для створення програм/воркфлоу
}

const NodeTypes = {
  // Agent Builder Node Types
  INPUT: 'input',
  OUTPUT: 'output', 
  MODEL: 'model',
  PROMPT: 'prompt',
  FUNCTION: 'function',
  CONDITION: 'condition',
  LOOP: 'loop',
  MEMORY: 'memory',
  TOOL: 'tool',
  
  // Workflow Builder Node Types
  START: 'start',
  END: 'end',
  AGENT: 'agent',
  API_CALL: 'api_call',
  DATA_TRANSFORM: 'data_transform',
  DECISION: 'decision',
  PARALLEL: 'parallel',
  MERGE: 'merge',
  TRIGGER: 'trigger',
  ACTION: 'action'
}

const WorkflowContext = createContext()

export const useWorkflow = () => {
  const context = useContext(WorkflowContext)
  if (!context) {
    throw new Error('useWorkflow must be used within a WorkflowProvider')
  }
  return context
}

export const WorkflowProvider = ({ children }) => {
  const [workflows, setWorkflows] = useState([])
  const [currentWorkflow, setCurrentWorkflow] = useState(null)
  const [selectedNodes, setSelectedNodes] = useState([])
  const [selectedConnections, setSelectedConnections] = useState([])
  const [clipboard, setClipboard] = useState([])
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 })

  // Workflow management
  const createWorkflow = (type, name) => {
    const newWorkflow = {
      id: Date.now().toString(),
      name,
      type,
      nodes: [],
      connections: [],
      settings: {
        gridSize: 20,
        snapToGrid: true,
        showGrid: true,
        autoSave: true
      },
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: '1.0.0'
      }
    }

    setWorkflows(prev => [...prev, newWorkflow])
    setCurrentWorkflow(newWorkflow)
    addToHistory(newWorkflow)
    return newWorkflow
  }

  const loadWorkflow = (workflowId) => {
    const workflow = workflows.find(w => w.id === workflowId)
    if (workflow) {
      setCurrentWorkflow(workflow)
      setSelectedNodes([])
      setSelectedConnections([])
    }
  }

  const updateWorkflow = (updates) => {
    if (!currentWorkflow) return

    const updatedWorkflow = {
      ...currentWorkflow,
      ...updates,
      metadata: {
        ...currentWorkflow.metadata,
        updatedAt: new Date().toISOString()
      }
    }

    setCurrentWorkflow(updatedWorkflow)
    setWorkflows(prev => prev.map(w => 
      w.id === currentWorkflow.id ? updatedWorkflow : w
    ))
    addToHistory(updatedWorkflow)
  }

  // Node management
  const addNode = (nodeData) => {
    if (!currentWorkflow) return

    const newNode = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      type: nodeData.type,
      position: nodeData.position || { x: 100, y: 100 },
      data: {
        label: nodeData.label || getDefaultLabel(nodeData.type),
        config: nodeData.config || {},
        inputs: nodeData.inputs || [],
        outputs: nodeData.outputs || []
      },
      style: nodeData.style || getDefaultStyle(nodeData.type)
    }

    updateWorkflow({
      nodes: [...currentWorkflow.nodes, newNode]
    })

    return newNode
  }

  const updateNode = (nodeId, updates) => {
    if (!currentWorkflow) return

    updateWorkflow({
      nodes: currentWorkflow.nodes.map(node =>
        node.id === nodeId 
          ? { ...node, ...updates, data: { ...node.data, ...updates.data } }
          : node
      )
    })
  }

  const deleteNode = (nodeId) => {
    if (!currentWorkflow) return

    updateWorkflow({
      nodes: currentWorkflow.nodes.filter(node => node.id !== nodeId),
      connections: currentWorkflow.connections.filter(
        conn => conn.sourceId !== nodeId && conn.targetId !== nodeId
      )
    })
    setSelectedNodes(prev => prev.filter(id => id !== nodeId))
  }

  const duplicateNode = (nodeId) => {
    if (!currentWorkflow) return

    const node = currentWorkflow.nodes.find(n => n.id === nodeId)
    if (!node) return

    const duplicatedNode = {
      ...node,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      position: {
        x: node.position.x + 50,
        y: node.position.y + 50
      }
    }

    updateWorkflow({
      nodes: [...currentWorkflow.nodes, duplicatedNode]
    })

    return duplicatedNode
  }

  // Connection management
  const addConnection = (sourceId, targetId, sourcePort = 'output', targetPort = 'input') => {
    if (!currentWorkflow) return

    // Check if connection already exists
    const exists = currentWorkflow.connections.some(
      conn => conn.sourceId === sourceId && 
              conn.targetId === targetId &&
              conn.sourcePort === sourcePort &&
              conn.targetPort === targetPort
    )

    if (exists) return

    const newConnection = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      sourceId,
      targetId,
      sourcePort,
      targetPort,
      style: {}
    }

    updateWorkflow({
      connections: [...currentWorkflow.connections, newConnection]
    })

    return newConnection
  }

  const deleteConnection = (connectionId) => {
    if (!currentWorkflow) return

    updateWorkflow({
      connections: currentWorkflow.connections.filter(conn => conn.id !== connectionId)
    })
    setSelectedConnections(prev => prev.filter(id => id !== connectionId))
  }

  // Selection management
  const selectNode = (nodeId, multi = false) => {
    if (multi) {
      setSelectedNodes(prev => 
        prev.includes(nodeId) 
          ? prev.filter(id => id !== nodeId)
          : [...prev, nodeId]
      )
    } else {
      setSelectedNodes([nodeId])
    }
    setSelectedConnections([])
  }

  const selectConnection = (connectionId, multi = false) => {
    if (multi) {
      setSelectedConnections(prev => 
        prev.includes(connectionId) 
          ? prev.filter(id => id !== connectionId)
          : [...prev, connectionId]
      )
    } else {
      setSelectedConnections([connectionId])
    }
    setSelectedNodes([])
  }

  const clearSelection = () => {
    setSelectedNodes([])
    setSelectedConnections([])
  }

  // Clipboard operations
  const copySelected = () => {
    const nodesToCopy = currentWorkflow.nodes.filter(node => 
      selectedNodes.includes(node.id)
    )
    const connectionsToCopy = currentWorkflow.connections.filter(conn =>
      selectedNodes.includes(conn.sourceId) && selectedNodes.includes(conn.targetId)
    )

    setClipboard({
      nodes: nodesToCopy,
      connections: connectionsToCopy
    })
  }

  const pasteClipboard = (position = { x: 100, y: 100 }) => {
    if (!clipboard.nodes || clipboard.nodes.length === 0) return

    const idMapping = {}
    const newNodes = clipboard.nodes.map(node => {
      const newId = Date.now().toString() + Math.random().toString(36).substr(2, 9)
      idMapping[node.id] = newId
      
      return {
        ...node,
        id: newId,
        position: {
          x: node.position.x + position.x,
          y: node.position.y + position.y
        }
      }
    })

    const newConnections = clipboard.connections.map(conn => ({
      ...conn,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      sourceId: idMapping[conn.sourceId],
      targetId: idMapping[conn.targetId]
    }))

    updateWorkflow({
      nodes: [...currentWorkflow.nodes, ...newNodes],
      connections: [...currentWorkflow.connections, ...newConnections]
    })

    setSelectedNodes(newNodes.map(n => n.id))
  }

  // History management
  const addToHistory = (workflow) => {
    const newHistory = history.slice(0, historyIndex + 1)
    newHistory.push(JSON.parse(JSON.stringify(workflow)))
    setHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
  }

  const undo = () => {
    if (historyIndex > 0) {
      const previousWorkflow = history[historyIndex - 1]
      setCurrentWorkflow(previousWorkflow)
      setHistoryIndex(historyIndex - 1)
    }
  }

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const nextWorkflow = history[historyIndex + 1]
      setCurrentWorkflow(nextWorkflow)
      setHistoryIndex(historyIndex + 1)
    }
  }

  // Helper functions
  const getDefaultLabel = (nodeType) => {
    const labels = {
      [NodeTypes.INPUT]: 'Input',
      [NodeTypes.OUTPUT]: 'Output',
      [NodeTypes.MODEL]: 'AI Model',
      [NodeTypes.PROMPT]: 'Prompt',
      [NodeTypes.FUNCTION]: 'Function',
      [NodeTypes.CONDITION]: 'Condition',
      [NodeTypes.LOOP]: 'Loop',
      [NodeTypes.MEMORY]: 'Memory',
      [NodeTypes.TOOL]: 'Tool',
      [NodeTypes.START]: 'Start',
      [NodeTypes.END]: 'End',
      [NodeTypes.AGENT]: 'Agent',
      [NodeTypes.API_CALL]: 'API Call',
      [NodeTypes.DATA_TRANSFORM]: 'Transform',
      [NodeTypes.DECISION]: 'Decision',
      [NodeTypes.PARALLEL]: 'Parallel',
      [NodeTypes.MERGE]: 'Merge',
      [NodeTypes.TRIGGER]: 'Trigger',
      [NodeTypes.ACTION]: 'Action'
    }
    return labels[nodeType] || 'Node'
  }

  const getDefaultStyle = (nodeType) => {
    const styles = {
      [NodeTypes.INPUT]: { backgroundColor: '#10B981', borderColor: '#059669' },
      [NodeTypes.OUTPUT]: { backgroundColor: '#EF4444', borderColor: '#DC2626' },
      [NodeTypes.MODEL]: { backgroundColor: '#8B5CF6', borderColor: '#7C3AED' },
      [NodeTypes.PROMPT]: { backgroundColor: '#F59E0B', borderColor: '#D97706' },
      [NodeTypes.FUNCTION]: { backgroundColor: '#3B82F6', borderColor: '#2563EB' },
      [NodeTypes.CONDITION]: { backgroundColor: '#F97316', borderColor: '#EA580C' },
      [NodeTypes.LOOP]: { backgroundColor: '#06B6D4', borderColor: '#0891B2' },
      [NodeTypes.MEMORY]: { backgroundColor: '#84CC16', borderColor: '#65A30D' },
      [NodeTypes.TOOL]: { backgroundColor: '#6366F1', borderColor: '#4F46E5' },
      [NodeTypes.START]: { backgroundColor: '#10B981', borderColor: '#059669' },
      [NodeTypes.END]: { backgroundColor: '#EF4444', borderColor: '#DC2626' },
      [NodeTypes.AGENT]: { backgroundColor: '#8B5CF6', borderColor: '#7C3AED' },
      [NodeTypes.API_CALL]: { backgroundColor: '#F59E0B', borderColor: '#D97706' },
      [NodeTypes.DATA_TRANSFORM]: { backgroundColor: '#3B82F6', borderColor: '#2563EB' },
      [NodeTypes.DECISION]: { backgroundColor: '#F97316', borderColor: '#EA580C' },
      [NodeTypes.PARALLEL]: { backgroundColor: '#06B6D4', borderColor: '#0891B2' },
      [NodeTypes.MERGE]: { backgroundColor: '#84CC16', borderColor: '#65A30D' },
      [NodeTypes.TRIGGER]: { backgroundColor: '#6366F1', borderColor: '#4F46E5' },
      [NodeTypes.ACTION]: { backgroundColor: '#EC4899', borderColor: '#DB2777' }
    }
    return styles[nodeType] || { backgroundColor: '#6B7280', borderColor: '#4B5563' }
  }

  const value = {
    // State
    workflows,
    currentWorkflow,
    selectedNodes,
    selectedConnections,
    clipboard,
    history,
    historyIndex,
    viewport,
    
    // Workflow operations
    createWorkflow,
    loadWorkflow,
    updateWorkflow,
    
    // Node operations
    addNode,
    updateNode,
    deleteNode,
    duplicateNode,
    
    // Connection operations
    addConnection,
    deleteConnection,
    
    // Selection operations
    selectNode,
    selectConnection,
    clearSelection,
    
    // Clipboard operations
    copySelected,
    pasteClipboard,
    
    // History operations
    undo,
    redo,
    
    // Viewport operations
    setViewport,
    
    // Constants
    CanvasTypes,
    NodeTypes
  }

  return (
    <WorkflowContext.Provider value={value}>
      {children}
    </WorkflowContext.Provider>
  )
}
