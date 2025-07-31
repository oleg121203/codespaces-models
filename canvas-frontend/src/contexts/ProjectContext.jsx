import React, { createContext, useContext, useReducer, useEffect } from 'react'
import { apiClient } from '../services/api'
import toast from 'react-hot-toast'

const ProjectContext = createContext()

const initialState = {
  projects: [],
  currentProject: null,
  loading: false,
  error: null,
}

function projectReducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload }
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false }
    
    case 'SET_PROJECTS':
      return { ...state, projects: action.payload, loading: false, error: null }
    
    case 'ADD_PROJECT':
      return { 
        ...state, 
        projects: [...state.projects, action.payload],
        loading: false,
        error: null 
      }
    
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map(project =>
          project.id === action.payload.id ? action.payload : project
        ),
        currentProject: state.currentProject?.id === action.payload.id 
          ? action.payload 
          : state.currentProject
      }
    
    case 'SET_CURRENT_PROJECT':
      return { ...state, currentProject: action.payload }
    
    case 'CLEAR_ERROR':
      return { ...state, error: null }
    
    default:
      return state
  }
}

export function ProjectProvider({ children }) {
  const [state, dispatch] = useReducer(projectReducer, initialState)

  // Load projects on mount
  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      const response = await apiClient.getProjects()
      dispatch({ type: 'SET_PROJECTS', payload: response.data || [] })
    } catch (error) {
      console.error('Failed to load projects:', error)
      dispatch({ type: 'SET_ERROR', payload: error.message })
      toast.error('Failed to load projects')
    }
  }

  const createProject = async (projectData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      const response = await apiClient.createProject(projectData)
      dispatch({ type: 'ADD_PROJECT', payload: response.data })
      toast.success('Project created successfully')
      return response.data
    } catch (error) {
      console.error('Failed to create project:', error)
      dispatch({ type: 'SET_ERROR', payload: error.message })
      toast.error('Failed to create project')
      throw error
    }
  }

  const selectProject = (project) => {
    dispatch({ type: 'SET_CURRENT_PROJECT', payload: project })
  }

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' })
  }

  const value = {
    ...state,
    loadProjects,
    createProject,
    selectProject,
    clearError,
  }

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  )
}

export function useProject() {
  const context = useContext(ProjectContext)
  if (!context) {
    throw new Error('useProject must be used within a ProjectProvider')
  }
  return context
}
