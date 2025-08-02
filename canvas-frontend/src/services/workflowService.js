import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

class WorkflowService {
  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Add response interceptor for error handling
    this.api.interceptors.response.use(
      response => response,
      error => {
        console.error('API Error:', error)
        throw error
      }
    )
  }

  // Workflow Management
  async createWorkflow(workflowData) {
    try {
      const response = await this.api.post('/api/workflows', workflowData)
      return response.data
    } catch (error) {
      throw new Error(`Failed to create workflow: ${error.message}`)
    }
  }

  async getWorkflow(workflowId) {
    try {
      const response = await this.api.get(`/api/workflows/${workflowId}`)
      return response.data
    } catch (error) {
      throw new Error(`Failed to get workflow: ${error.message}`)
    }
  }

  async updateWorkflow(workflowId, workflowData) {
    try {
      const response = await this.api.put(`/api/workflows/${workflowId}`, workflowData)
      return response.data
    } catch (error) {
      throw new Error(`Failed to update workflow: ${error.message}`)
    }
  }

  async deleteWorkflow(workflowId) {
    try {
      await this.api.delete(`/api/workflows/${workflowId}`)
      return true
    } catch (error) {
      throw new Error(`Failed to delete workflow: ${error.message}`)
    }
  }

  async listWorkflows(params = {}) {
    try {
      const response = await this.api.get('/api/workflows', { params })
      return response.data
    } catch (error) {
      throw new Error(`Failed to list workflows: ${error.message}`)
    }
  }

  // Workflow Execution
  async executeWorkflow(workflowId, inputs = {}) {
    try {
      const response = await this.api.post(`/api/workflows/${workflowId}/execute`, {
        inputs,
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to execute workflow: ${error.message}`)
    }
  }

  async validateWorkflow(workflowData) {
    try {
      const response = await this.api.post('/api/workflows/validate', workflowData)
      return response.data
    } catch (error) {
      throw new Error(`Failed to validate workflow: ${error.message}`)
    }
  }

  async getExecutionHistory(workflowId, params = {}) {
    try {
      const response = await this.api.get(`/api/workflows/${workflowId}/executions`, { params })
      return response.data
    } catch (error) {
      throw new Error(`Failed to get execution history: ${error.message}`)
    }
  }

  async getExecutionLogs(executionId) {
    try {
      const response = await this.api.get(`/api/executions/${executionId}/logs`)
      return response.data
    } catch (error) {
      throw new Error(`Failed to get execution logs: ${error.message}`)
    }
  }

  // Agent Management (for Agent Builder workflows)
  async createAgent(agentData) {
    try {
      const response = await this.api.post('/api/agents', agentData)
      return response.data
    } catch (error) {
      throw new Error(`Failed to create agent: ${error.message}`)
    }
  }

  async listAgents(params = {}) {
    try {
      const response = await this.api.get('/api/agents', { params })
      return response.data
    } catch (error) {
      throw new Error(`Failed to list agents: ${error.message}`)
    }
  }

  async testAgent(agentId, testData) {
    try {
      const response = await this.api.post(`/api/agents/${agentId}/test`, testData)
      return response.data
    } catch (error) {
      throw new Error(`Failed to test agent: ${error.message}`)
    }
  }

  async deployAgent(agentId, deploymentConfig) {
    try {
      const response = await this.api.post(`/api/agents/${agentId}/deploy`, deploymentConfig)
      return response.data
    } catch (error) {
      throw new Error(`Failed to deploy agent: ${error.message}`)
    }
  }

  // Model Management
  async getAvailableModels() {
    try {
      const response = await this.api.get('/api/v1/models')
      return response.data
    } catch (error) {
      throw new Error(`Failed to get available models: ${error.message}`)
    }
  }

  async testModelConnection(modelConfig) {
    try {
      const response = await this.api.post('/api/v1/models/test', modelConfig)
      return response.data
    } catch (error) {
      throw new Error(`Failed to test model connection: ${error.message}`)
    }
  }

  // Tools and Functions
  async getAvailableTools() {
    try {
      const response = await this.api.get('/api/tools')
      return response.data
    } catch (error) {
      throw new Error(`Failed to get available tools: ${error.message}`)
    }
  }

  async createCustomTool(toolData) {
    try {
      const response = await this.api.post('/api/tools', toolData)
      return response.data
    } catch (error) {
      throw new Error(`Failed to create custom tool: ${error.message}`)
    }
  }

  async testTool(toolId, testData) {
    try {
      const response = await this.api.post(`/api/tools/${toolId}/test`, testData)
      return response.data
    } catch (error) {
      throw new Error(`Failed to test tool: ${error.message}`)
    }
  }

  // Templates
  async getWorkflowTemplates(type) {
    try {
      const response = await this.api.get('/api/templates', {
        params: { type },
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to get workflow templates: ${error.message}`)
    }
  }

  async createFromTemplate(templateId, customization = {}) {
    try {
      const response = await this.api.post(`/api/templates/${templateId}/create`, customization)
      return response.data
    } catch (error) {
      throw new Error(`Failed to create from template: ${error.message}`)
    }
  }

  async saveAsTemplate(workflowId, templateData) {
    try {
      const response = await this.api.post(
        `/api/workflows/${workflowId}/save-template`,
        templateData
      )
      return response.data
    } catch (error) {
      throw new Error(`Failed to save as template: ${error.message}`)
    }
  }

  // Real-time Features
  createWebSocketConnection(workflowId) {
    const wsUrl = API_BASE_URL.replace('http', 'ws') + `/ws/workflow/${workflowId}`
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('WebSocket connected for workflow:', workflowId)
    }

    ws.onerror = error => {
      console.error('WebSocket error:', error)
    }

    ws.onclose = () => {
      console.log('WebSocket disconnected for workflow:', workflowId)
    }

    return ws
  }

  // Import/Export
  async exportWorkflow(workflowId, format = 'json') {
    try {
      const response = await this.api.get(`/api/workflows/${workflowId}/export`, {
        params: { format },
        responseType: 'blob',
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to export workflow: ${error.message}`)
    }
  }

  async importWorkflow(file, options = {}) {
    try {
      const formData = new FormData()
      formData.append('file', file)
      Object.keys(options).forEach(key => {
        formData.append(key, options[key])
      })

      const response = await this.api.post('/api/workflows/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to import workflow: ${error.message}`)
    }
  }

  // System Status
  async getSystemStatus() {
    try {
      const response = await this.api.get('/api/system/status')
      return response.data
    } catch (error) {
      throw new Error(`Failed to get system status: ${error.message}`)
    }
  }

  async getHealth() {
    try {
      const response = await this.api.get('/api/health')
      return response.data
    } catch (error) {
      throw new Error(`Failed to get health status: ${error.message}`)
    }
  }
}

export default new WorkflowService()
