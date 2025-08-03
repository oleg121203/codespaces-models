// React import removed - using JSX transform
import { useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { useWorkflow } from '../contexts/WorkflowContext'
import WorkflowCanvas from '../components/WorkflowCanvas'

const WorkflowEditor = () => {
  const { id } = useParams()
  const { currentWorkflow, loadWorkflow } = useWorkflow()

  // Load workflow if not already loaded
  useEffect(() => {
    if (id && (!currentWorkflow || currentWorkflow.id !== id)) {
      loadWorkflow(id)
    }
  }, [id, currentWorkflow, loadWorkflow])

  if (!currentWorkflow) {
    return (
      <div className="flex flex-1 items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">Loading Workflow...</h3>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col">
      {/* Workflow Header */}
      <div className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <h1 className="text-xl font-semibold text-gray-900">{currentWorkflow.name}</h1>
            <span className="ml-3 inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {currentWorkflow.type === 'agent_builder' ? 'Agent Builder' : 'Workflow Builder'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-sm text-gray-500">
              {currentWorkflow.nodes?.length || 0} nodes •{' '}
              {currentWorkflow.connections?.length || 0} connections
            </div>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <WorkflowCanvas type={currentWorkflow.type} />
    </div>
  )
}

export default WorkflowEditor
