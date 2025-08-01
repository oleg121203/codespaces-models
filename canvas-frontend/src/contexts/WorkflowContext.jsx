import { createContext, useContext, useState, useReducer, useCallback } from 'react'
import { useLocalStorage } from '../hooks/useStorage'
import { string } from '../utils'
import toast from 'react-hot-toast'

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

const CanvasTypes = {
  AGENT_BUILDER: 'agent_builder',
  WORKFLOW_BUILDER: 'workflow_builder'
}

// Workflow reducer
const workflowReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_NODE':
      return {
        ...state,
        nodes: [...state.nodes, action.payload],
        metadata: {
          ...state.metadata,
          updatedAt: new Date().toISOString()
        }
      }

    case 'UPDATE_NODE':
      return {
        ...state,
        nodes: state.nodes.map(node => 
          node.id === action.payload.id 
            ? { ...node, ...action.payload.updates }
            : node
        ),
        metadata: {
          ...state.metadata,
          updatedAt: new Date().toISOString()
        }
      }

    case 'DELETE_NODE':
      return {
        ...state,
        nodes: state.nodes.filter(node => node.id !== action.payload),
        connections: state.connections.filter(conn => 
          conn.sourceId !== action.payload && conn.targetId !== action.payload
        ),
        metadata: {
          ...state.metadata,
          updatedAt: new Date().toISOString()
        }
      }

    case 'ADD_CONNECTION':
      return {
        ...state,
        connections: [...state.connections, action.payload],
        metadata: {
          ...state.metadata,
          updatedAt: new Date().toISOString()
        }
      }

    case 'DELETE_CONNECTION':
      return {
        ...state,
        connections: state.connections.filter(conn => conn.id !== action.payload),
        metadata: {
          ...state.metadata,
          updatedAt: new Date().toISOString()
        }
      }

    case 'SET_WORKFLOW':
      return action.payload

    default:
      return state
  }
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
  // Persistent storage for workflows
  const [workflows, setWorkflows] = useLocalStorage('workflows', [])
  
  // Current workflow state with reducer
  const [currentWorkflow, dispatch] = useReducer(workflowReducer, null)
  
  // UI state
  const [selectedNodes, setSelectedNodes] = useState([])
  const [selectedConnections, setSelectedConnections] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  // Create new workflow
  const createWorkflow = useCallback((type, name) => {
    const newWorkflow = {
      id: string.generateId('workflow'),
      name: name || `Untitled Workflow`,
      type,
      nodes: [],
      connections: [],
      settings: {
        gridSize: 20,
        snapToGrid: true,
        showGrid: true,
        autoSave: true,
        canvasType: type
      },
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: '1.0.0',
        author: 'User'
      }
    }

    setWorkflows(prev => [...prev, newWorkflow])
    dispatch({ type: 'SET_WORKFLOW', payload: newWorkflow })
    toast.success(`Created workflow "${name}"`)
    
    return newWorkflow
  }, [setWorkflows])

  // Load workflow
  const loadWorkflow = useCallback((workflowId) => {
    setIsLoading(true)
    try {
      const workflow = workflows.find(w => w.id === workflowId)
      if (workflow) {
        dispatch({ type: 'SET_WORKFLOW', payload: workflow })
        setSelectedNodes([])
        setSelectedConnections([])
        toast.success(`Loaded workflow "${workflow.name}"`)
      } else {
        toast.error('Workflow not found')
      }
    } catch (error) {
      toast.error('Failed to load workflow')
      console.error('Error loading workflow:', error)
    } finally {
      setIsLoading(false)
    }
  }, [workflows])

  // Node operations
  const addNode = useCallback((nodeData) => {
    if (!currentWorkflow) return

    const newNode = {
      id: string.generateId('node'),
      type: nodeData.type,
      position: nodeData.position || { x: 100, y: 100 },
      data: nodeData.data || {},
      inputs: nodeData.inputs || [],
      outputs: nodeData.outputs || [],
      config: nodeData.config || {},
      metadata: {
        createdAt: new Date().toISOString()
      }
    }

    dispatch({ type: 'ADD_NODE', payload: newNode })
    
    const updatedWorkflow = {
      ...currentWorkflow,
      nodes: [...currentWorkflow.nodes, newNode]
    }
    
    setWorkflows(prev => 
      prev.map(w => w.id === currentWorkflow.id ? updatedWorkflow : w)
    )
    
    toast.success(`Added ${nodeData.type} node`)
    return newNode
  }, [currentWorkflow, setWorkflows])

  const updateNode = useCallback((nodeId, updates) => {
    if (!currentWorkflow) return

    dispatch({ type: 'UPDATE_NODE', payload: { id: nodeId, updates } })
    
    const updatedWorkflow = {
      ...currentWorkflow,
      nodes: currentWorkflow.nodes.map(node => 
        node.id === nodeId ? { ...node, ...updates } : node
      )
    }
    
    setWorkflows(prev => 
      prev.map(w => w.id === currentWorkflow.id ? updatedWorkflow : w)
    )
  }, [currentWorkflow, setWorkflows])

  const deleteNode = useCallback((nodeId) => {
    if (!currentWorkflow) return

    dispatch({ type: 'DELETE_NODE', payload: nodeId })
    
    const updatedWorkflow = {
      ...currentWorkflow,
      nodes: currentWorkflow.nodes.filter(node => node.id !== nodeId),
      connections: currentWorkflow.connections.filter(conn => 
        conn.sourceId !== nodeId && conn.targetId !== nodeId
      )
    }
    
    setWorkflows(prev => 
      prev.map(w => w.id === currentWorkflow.id ? updatedWorkflow : w)
    )
    
    setSelectedNodes(prev => prev.filter(id => id !== nodeId))
    toast.success('Node deleted')
  }, [currentWorkflow, setWorkflows])

  // Connection operations
  const addConnection = useCallback((connectionData) => {
    if (!currentWorkflow) return

    const newConnection = {
      id: string.generateId('connection'),
      sourceId: connectionData.sourceId,
      targetId: connectionData.targetId,
      sourcePort: connectionData.sourcePort || 'output',
      targetPort: connectionData.targetPort || 'input',
      metadata: {
        createdAt: new Date().toISOString()
      }
    }

    dispatch({ type: 'ADD_CONNECTION', payload: newConnection })
    
    const updatedWorkflow = {
      ...currentWorkflow,
      connections: [...currentWorkflow.connections, newConnection]
    }
    
    setWorkflows(prev => 
      prev.map(w => w.id === currentWorkflow.id ? updatedWorkflow : w)
    )
    
    toast.success('Connection created')
    return newConnection
  }, [currentWorkflow, setWorkflows])

  const deleteConnection = useCallback((connectionId) => {
    if (!currentWorkflow) return

    dispatch({ type: 'DELETE_CONNECTION', payload: connectionId })
    
    const updatedWorkflow = {
      ...currentWorkflow,
      connections: currentWorkflow.connections.filter(conn => conn.id !== connectionId)
    }
    
    setWorkflows(prev => 
      prev.map(w => w.id === currentWorkflow.id ? updatedWorkflow : w)
    )
    
    setSelectedConnections(prev => prev.filter(id => id !== connectionId))
    toast.success('Connection deleted')
  }, [currentWorkflow, setWorkflows])

  // Selection operations
  const selectNode = useCallback((nodeId, multiSelect = false) => {
    if (multiSelect) {
      setSelectedNodes(prev => 
        prev.includes(nodeId) 
          ? prev.filter(id => id !== nodeId)
          : [...prev, nodeId]
      )
    } else {
      setSelectedNodes([nodeId])
    }
    setSelectedConnections([])
  }, [])

  const selectConnection = useCallback((connectionId, multiSelect = false) => {
    if (multiSelect) {
      setSelectedConnections(prev => 
        prev.includes(connectionId) 
          ? prev.filter(id => id !== connectionId)
          : [...prev, connectionId]
      )
    } else {
      setSelectedConnections([connectionId])
    }
    setSelectedNodes([])
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedNodes([])
    setSelectedConnections([])
  }, [])

  const value = {
    // State
    workflows,
    currentWorkflow,
    selectedNodes,
    selectedConnections,
    isLoading,
    canvasType: currentWorkflow?.type || CanvasTypes.AGENT_BUILDER,
    
    // Workflow operations
    createWorkflow,
    loadWorkflow,
    setCurrentWorkflow: (workflow) => dispatch({ type: 'SET_WORKFLOW', payload: workflow }),
    
    // Node operations
    addNode,
    updateNode,
    deleteNode,
    
    // Connection operations
    addConnection,
    deleteConnection,
    
    // Selection operations
    selectNode,
    selectConnection,
    clearSelection,
    
    // Constants
    NodeTypes,
    CanvasTypes
  }

  return (
    <WorkflowContext.Provider value={value}>
      {children}
    </WorkflowContext.Provider>
  )
}

export { NodeTypes }
