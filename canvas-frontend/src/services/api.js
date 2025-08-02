const API_BASE_URL = 'http://localhost:3001/api/v1'

class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(url, config)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (!data.success && data.error) {
        throw new Error(data.error)
      }

      return data
    } catch (error) {
      console.error('API Request failed:', error)
      throw error
    }
  }

  // Health check
  async checkHealth() {
    const response = await fetch('http://localhost:3000/health')
    return response.json()
  }

  // Canvas Templates
  async getTemplates() {
    return this.request('/canvas/templates')
  }

  // Node Types
  async getNodeTypes(canvasType) {
    return this.request(`/canvas/node-types/${canvasType}`)
  }

  // Canvas State Management
  async getCanvasState(canvasId) {
    return this.request(`/canvas/${canvasId}/state`)
  }

  async updateCanvasState(canvasId, canvasData) {
    return this.request(`/canvas/${canvasId}/state`, {
      method: 'PUT',
      body: JSON.stringify(canvasData),
    })
  }

  // Canvas Operations
  async applyCanvasOperations(canvasId, operations) {
    return this.request(`/canvas/${canvasId}/operations`, {
      method: 'POST',
      body: JSON.stringify({ operations }),
    })
  }

  // Code Generation
  async generateCode(canvasId, target = 'javascript', framework = 'react') {
    return this.request(`/canvas/${canvasId}/generate`, {
      method: 'POST',
      body: JSON.stringify({ target, framework }),
    })
  }

  // Projects
  async getProjects() {
    return this.request('/projects')
  }

  async createProject(projectData) {
    return this.request('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    })
  }

  async getProjectCanvas(projectId) {
    return this.request(`/projects/${projectId}/canvas`)
  }

  // Canvas Operations Helpers
  async addElement(canvasId, elementData) {
    return this.applyCanvasOperations(canvasId, [
      {
        type: 'add_element',
        data: elementData,
      },
    ])
  }

  async updateElement(canvasId, elementId, elementData) {
    return this.applyCanvasOperations(canvasId, [
      {
        type: 'update_element',
        elementId,
        data: elementData,
      },
    ])
  }

  async removeElement(canvasId, elementId) {
    return this.applyCanvasOperations(canvasId, [
      {
        type: 'remove_element',
        elementId,
      },
    ])
  }

  async addConnection(canvasId, connectionData) {
    return this.applyCanvasOperations(canvasId, [
      {
        type: 'add_connection',
        data: connectionData,
      },
    ])
  }

  async removeConnection(canvasId, connectionId) {
    return this.applyCanvasOperations(canvasId, [
      {
        type: 'remove_connection',
        connectionId,
      },
    ])
  }
}

export const apiClient = new ApiClient()
export const api = apiClient
export default apiClient
