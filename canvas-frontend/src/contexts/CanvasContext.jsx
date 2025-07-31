import React, { createContext, useContext, useReducer, useCallback } from 'react'
import { apiClient } from '../services/api'
import toast from 'react-hot-toast'

const CanvasContext = createContext()

const initialState = {
  canvas: null,
  selectedElements: [],
  selectedConnections: [],
  clipboard: null,
  zoom: 1,
  pan: { x: 0, y: 0 },
  mode: 'select', // 'select', 'add', 'connect'
  dragState: null,
  loading: false,
  error: null,
  templates: [],
  isDirty: false,
}

function canvasReducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload }
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false }
    
    case 'SET_CANVAS':
      return { 
        ...state, 
        canvas: action.payload, 
        loading: false, 
        error: null,
        isDirty: false 
      }
    
    case 'SET_TEMPLATES':
      return { ...state, templates: action.payload }
    
    case 'UPDATE_CANVAS':
      return { 
        ...state, 
        canvas: { ...state.canvas, ...action.payload },
        isDirty: true 
      }
    
    case 'ADD_ELEMENT':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          elements: [...(state.canvas?.elements || []), action.payload]
        },
        isDirty: true
      }
    
    case 'UPDATE_ELEMENT':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          elements: state.canvas?.elements?.map(element =>
            element.id === action.payload.id ? { ...element, ...action.payload } : element
          ) || []
        },
        isDirty: true
      }
    
    case 'REMOVE_ELEMENT':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          elements: state.canvas?.elements?.filter(element => element.id !== action.payload) || []
        },
        selectedElements: state.selectedElements.filter(id => id !== action.payload),
        isDirty: true
      }
    
    case 'ADD_CONNECTION':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          connections: [...(state.canvas?.connections || []), action.payload]
        },
        isDirty: true
      }
    
    case 'REMOVE_CONNECTION':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          connections: state.canvas?.connections?.filter(conn => conn.id !== action.payload) || []
        },
        selectedConnections: state.selectedConnections.filter(id => id !== action.payload),
        isDirty: true
      }
    
    case 'SELECT_ELEMENTS':
      return { ...state, selectedElements: action.payload }
    
    case 'SELECT_CONNECTIONS':
      return { ...state, selectedConnections: action.payload }
    
    case 'SET_MODE':
      return { ...state, mode: action.payload }
    
    case 'SET_ZOOM':
      return { ...state, zoom: action.payload }
    
    case 'SET_PAN':
      return { ...state, pan: action.payload }
    
    case 'SET_DRAG_STATE':
      return { ...state, dragState: action.payload }
    
    case 'SET_CLIPBOARD':
      return { ...state, clipboard: action.payload }
    
    case 'MARK_CLEAN':
      return { ...state, isDirty: false }
    
    case 'CLEAR_ERROR':
      return { ...state, error: null }
    
    default:
      return state
  }
}

export function CanvasProvider({ children }) {
  const [state, dispatch] = useReducer(canvasReducer, initialState)

  // Load canvas
  const loadCanvas = useCallback(async (canvasId) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      const response = await apiClient.getCanvasState(canvasId)
      dispatch({ type: 'SET_CANVAS', payload: response.data })
    } catch (error) {
      console.error('Failed to load canvas:', error)
      dispatch({ type: 'SET_ERROR', payload: error.message })
      toast.error('Failed to load canvas')
    }
  }, [])

  // Save canvas
  const saveCanvas = useCallback(async () => {
    if (!state.canvas?.id || !state.isDirty) return

    try {
      const response = await apiClient.updateCanvasState(state.canvas.id, {
        elements: state.canvas.elements,
        connections: state.canvas.connections,
        metadata: state.canvas.metadata,
      })
      dispatch({ type: 'SET_CANVAS', payload: response.data })
      toast.success('Canvas saved')
    } catch (error) {
      console.error('Failed to save canvas:', error)
      dispatch({ type: 'SET_ERROR', payload: error.message })
      toast.error('Failed to save canvas')
    }
  }, [state.canvas, state.isDirty])

  // Load templates
  const loadTemplates = useCallback(async () => {
    try {
      const response = await apiClient.getTemplates()
      dispatch({ type: 'SET_TEMPLATES', payload: response.data || [] })
    } catch (error) {
      console.error('Failed to load templates:', error)
      toast.error('Failed to load templates')
    }
  }, [])

  // Element operations
  const addElement = useCallback(async (elementData) => {
    if (!state.canvas?.id) return

    try {
      const response = await apiClient.addElement(state.canvas.id, elementData)
      dispatch({ type: 'SET_CANVAS', payload: response.data })
    } catch (error) {
      console.error('Failed to add element:', error)
      toast.error('Failed to add element')
    }
  }, [state.canvas?.id])

  const updateElement = useCallback(async (elementId, elementData) => {
    if (!state.canvas?.id) return

    try {
      const response = await apiClient.updateElement(state.canvas.id, elementId, elementData)
      dispatch({ type: 'SET_CANVAS', payload: response.data })
    } catch (error) {
      console.error('Failed to update element:', error)
      toast.error('Failed to update element')
    }
  }, [state.canvas?.id])

  const removeElement = useCallback(async (elementId) => {
    if (!state.canvas?.id) return

    try {
      const response = await apiClient.removeElement(state.canvas.id, elementId)
      dispatch({ type: 'SET_CANVAS', payload: response.data })
    } catch (error) {
      console.error('Failed to remove element:', error)
      toast.error('Failed to remove element')
    }
  }, [state.canvas?.id])

  // Connection operations
  const addConnection = useCallback(async (connectionData) => {
    if (!state.canvas?.id) return

    try {
      const response = await apiClient.addConnection(state.canvas.id, connectionData)
      dispatch({ type: 'SET_CANVAS', payload: response.data })
    } catch (error) {
      console.error('Failed to add connection:', error)
      toast.error('Failed to add connection')
    }
  }, [state.canvas?.id])

  const removeConnection = useCallback(async (connectionId) => {
    if (!state.canvas?.id) return

    try {
      const response = await apiClient.removeConnection(state.canvas.id, connectionId)
      dispatch({ type: 'SET_CANVAS', payload: response.data })
    } catch (error) {
      console.error('Failed to remove connection:', error)
      toast.error('Failed to remove connection')
    }
  }, [state.canvas?.id])

  // Selection operations
  const selectElements = useCallback((elementIds) => {
    dispatch({ type: 'SELECT_ELEMENTS', payload: elementIds })
  }, [])

  const selectConnections = useCallback((connectionIds) => {
    dispatch({ type: 'SELECT_CONNECTIONS', payload: connectionIds })
  }, [])

  // Mode operations
  const setMode = useCallback((mode) => {
    dispatch({ type: 'SET_MODE', payload: mode })
  }, [])

  // Viewport operations
  const setZoom = useCallback((zoom) => {
    dispatch({ type: 'SET_ZOOM', payload: Math.max(0.1, Math.min(3, zoom)) })
  }, [])

  const setPan = useCallback((pan) => {
    dispatch({ type: 'SET_PAN', payload: pan })
  }, [])

  // Generate code
  const generateCode = useCallback(async (target = 'javascript', framework = 'react') => {
    if (!state.canvas?.id) return

    try {
      const response = await apiClient.generateCode(state.canvas.id, target, framework)
      return response.data
    } catch (error) {
      console.error('Failed to generate code:', error)
      toast.error('Failed to generate code')
      throw error
    }
  }, [state.canvas?.id])

  const value = {
    ...state,
    loadCanvas,
    saveCanvas,
    loadTemplates,
    addElement,
    updateElement,
    removeElement,
    addConnection,
    removeConnection,
    selectElements,
    selectConnections,
    setMode,
    setZoom,
    setPan,
    generateCode,
    dispatch,
  }

  return (
    <CanvasContext.Provider value={value}>
      {children}
    </CanvasContext.Provider>
  )
}

export function useCanvas() {
  const context = useContext(CanvasContext)
  if (!context) {
    throw new Error('useCanvas must be used within a CanvasProvider')
  }
  return context
}
