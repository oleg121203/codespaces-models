import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useWorkflow } from '../contexts/WorkflowContext'
import TopNavigationBar from './TopNavigationBar'
import WorkflowCanvas from './WorkflowCanvas'
import EnhancedFileSystemSDKClean from './EnhancedFileSystemSDKClean'
import MCPIntegration from './MCPIntegration'
import toast from 'react-hot-toast'

export default function IntegratedCanvas() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    workflows,
    currentWorkflow,
    setCurrentWorkflow,
    canvasType,
    createWorkflow,
    saveWorkflow,
    CanvasTypes,
  } = useWorkflow()

  // Main navigation state
  const [activeTab, setActiveTab] = useState(canvasType || 'agent-builder')
  const [showSettings, setShowSettings] = useState(false)

  // Load workflow on mount
  useEffect(() => {
    if (id && workflows) {
      const workflow = workflows.find(w => w.id === id)
      if (workflow) {
        setCurrentWorkflow(workflow)
        // Set active tab based on workflow type
        if (workflow.type === CanvasTypes.AGENT_BUILDER) {
          setActiveTab('agent-builder')
        } else if (workflow.type === CanvasTypes.WORKFLOW_BUILDER) {
          setActiveTab('workflow-builder')
        }
      }
    }
  }, [id, workflows, setCurrentWorkflow, CanvasTypes])

  const handleTabChange = tabId => {
    setActiveTab(tabId)

    // If switching to a canvas type and we have a current workflow,
    // check if we need to switch workflow types
    if (tabId === 'agent-builder' || tabId === 'workflow-builder') {
      const newCanvasType =
        tabId === 'agent-builder' ? CanvasTypes.AGENT_BUILDER : CanvasTypes.WORKFLOW_BUILDER

      if (currentWorkflow && currentWorkflow.type !== newCanvasType) {
        // Ask user if they want to switch workflow type or create new
        const switchType = window.confirm(
          `Current workflow is a ${currentWorkflow.type}. Do you want to create a new ${newCanvasType} workflow instead?`
        )

        if (switchType) {
          handleCreateNewWorkflow(newCanvasType)
        }
      }
    }
  }

  const handleCreateNewWorkflow = async type => {
    try {
      const workflowType =
        type ||
        (activeTab === 'agent-builder' ? CanvasTypes.AGENT_BUILDER : CanvasTypes.WORKFLOW_BUILDER)
      const name = `New ${workflowType === CanvasTypes.AGENT_BUILDER ? 'Agent' : 'Workflow'}`

      const workflow = await createWorkflow(workflowType, name)
      if (workflow?.id) {
        navigate(`/workflow/${workflow.id}`)
        toast.success(`${name} created successfully`)
      }
    } catch (error) {
      console.error('Error creating workflow:', error)
      toast.error('Failed to create workflow')
    }
  }

  const handleSave = async () => {
    if (!currentWorkflow) {
      toast.error('No workflow to save')
      return
    }

    try {
      await saveWorkflow(currentWorkflow)
      toast.success('Workflow saved successfully')
    } catch (error) {
      console.error('Error saving workflow:', error)
      toast.error('Failed to save workflow')
    }
  }

  const handleSettings = () => {
    setShowSettings(true)
  }

  // Create agent from SDK
  const handleCreateAgent = agentConfig => {
    console.log('Creating agent from SDK:', agentConfig)

    // Switch to agent builder tab
    setActiveTab('agent-builder')

    // Create new agent workflow
    handleCreateNewWorkflow(CanvasTypes.AGENT_BUILDER)

    toast.success(`Agent "${agentConfig.name}" creation initiated`)
  }

  // Create workflow from SDK
  const handleCreateWorkflow = workflowConfig => {
    console.log('Creating workflow from SDK:', workflowConfig)

    // Switch to workflow builder tab
    setActiveTab('workflow-builder')

    // Create new workflow
    handleCreateNewWorkflow(CanvasTypes.WORKFLOW_BUILDER)

    toast.success(`Workflow "${workflowConfig.name}" creation initiated`)
  }

  const renderMainContent = () => {
    switch (activeTab) {
      case 'file-sdk':
        return (
          <EnhancedFileSystemSDKClean
            workingDirectory="/workspaces/codespaces-models"
            onCreateAgent={handleCreateAgent}
            onCreateWorkflow={handleCreateWorkflow}
            integrationMode={true}
          />
        )

      case 'mcp-integration':
        return <MCPIntegration workingDirectory="/workspaces/codespaces-models" />

      case 'agent-builder':
      case 'workflow-builder':
      default:
        return <WorkflowCanvas />
    }
  }

  const getWorkflowName = () => {
    if (currentWorkflow) {
      return currentWorkflow.name || 'Untitled Workflow'
    }

    if (activeTab === 'file-sdk') {
      return 'File System SDK'
    }

    if (activeTab === 'mcp-integration') {
      return 'MCP Integration Hub'
    }

    return 'AI Canvas'
  }

  return (
    <div className="flex h-screen flex-col bg-dark-900">
      {/* Top Navigation */}
      <TopNavigationBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        canvasType={canvasType}
        workflowName={getWorkflowName()}
        onSave={handleSave}
        onSettings={handleSettings}
      />

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">{renderMainContent()}</div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="max-h-[80vh] w-96 overflow-y-auto rounded-lg border border-dark-600 bg-dark-800">
            <div className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Settings</h2>
                <button
                  onClick={() => setShowSettings(false)}
                  className="text-gray-400 hover:text-gray-200"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="mb-2 text-sm font-medium text-gray-300">Workflow Settings</h3>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="rounded" />
                      <span className="text-gray-300">Auto-save enabled</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="rounded" />
                      <span className="text-gray-300">Show grid</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="rounded" />
                      <span className="text-gray-300">Snap to grid</span>
                    </label>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-medium text-gray-300">SDK Settings</h3>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="rounded" />
                      <span className="text-gray-300">AI refactoring enabled</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="rounded" />
                      <span className="text-gray-300">Auto-analysis mode</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  onClick={() => setShowSettings(false)}
                  className="px-4 py-2 text-sm text-gray-300 transition-colors hover:text-gray-100"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowSettings(false)
                    toast.success('Settings saved')
                  }}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
