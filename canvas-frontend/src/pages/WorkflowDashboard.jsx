import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWorkflow } from '../contexts/WorkflowContext'
import { 
  Brain, 
  Workflow, 
  Plus, 
  FolderOpen, 
  Bot,
  Settings,
  ArrowRight,
  Sparkles
} from 'lucide-react'

const WorkflowDashboard = () => {
  const { workflows, createWorkflow, loadWorkflow, CanvasTypes } = useWorkflow()
  const navigate = useNavigate()
  const [selectedType, setSelectedType] = useState(null)

  const canvasTypes = [
    {
      type: CanvasTypes.AGENT_BUILDER,
      title: 'Agent Builder',
      description: 'Build intelligent multimodal AI agents with visual components',
      icon: Brain,
      color: 'from-purple-500 to-blue-600',
      features: [
        'AI Model Integration',
        'Custom Prompts & Templates', 
        'Memory & Context Management',
        'Tool & Function Calling',
        'Conditional Logic & Loops'
      ]
    },
    {
      type: CanvasTypes.WORKFLOW_BUILDER,
      title: 'Workflow Builder', 
      description: 'Create complex workflows and programs using built agents',
      icon: Workflow,
      color: 'from-green-500 to-teal-600',
      features: [
        'Agent Orchestration',
        'API Integrations',
        'Data Transformations',
        'Parallel Processing',
        'Event-Driven Triggers'
      ]
    }
  ]

  const handleCreateWorkflow = (type) => {
    const name = `New ${type === CanvasTypes.AGENT_BUILDER ? 'Agent' : 'Workflow'}`
    const workflow = createWorkflow(type, name)
    navigate(`/workflow/${workflow.id}`)
  }

  const handleOpenWorkflow = (workflowId) => {
    loadWorkflow(workflowId)
    navigate(`/workflow/${workflowId}`)
  }

  const getTypeIcon = (type) => {
    return type === CanvasTypes.AGENT_BUILDER ? Brain : Workflow
  }

  const getTypeColor = (type) => {
    return type === CanvasTypes.AGENT_BUILDER 
      ? 'text-purple-600 bg-purple-100' 
      : 'text-green-600 bg-green-100'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <h1 className="text-2xl font-bold text-gray-900">Canvas MCP</h1>
                  <p className="text-gray-600">Visual Development Platform</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Canvas Type Selection */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Choose Your Canvas Type
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Create intelligent agents or build complex workflows with our visual development tools
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {canvasTypes.map((canvas) => {
              const IconComponent = canvas.icon
              return (
                <div
                  key={canvas.type}
                  className={`relative bg-white rounded-2xl shadow-lg border-2 transition-all duration-300 hover:shadow-xl hover:scale-105 ${
                    selectedType === canvas.type 
                      ? 'border-blue-500 ring-4 ring-blue-200' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="p-8">
                    {/* Icon and Title */}
                    <div className="flex items-center mb-6">
                      <div className={`w-16 h-16 bg-gradient-to-br ${canvas.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                        <IconComponent className="w-8 h-8 text-white" />
                      </div>
                      <div className="ml-4">
                        <h3 className="text-xl font-bold text-gray-900">{canvas.title}</h3>
                        <p className="text-gray-600">{canvas.description}</p>
                      </div>
                    </div>

                    {/* Features */}
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">Key Features:</h4>
                      <ul className="space-y-2">
                        {canvas.features.map((feature, index) => (
                          <li key={index} className="flex items-center text-sm text-gray-600">
                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-3" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => handleCreateWorkflow(canvas.type)}
                      className={`w-full bg-gradient-to-r ${canvas.color} text-white py-3 px-6 rounded-xl font-medium hover:shadow-lg transition-all duration-300 flex items-center justify-center group`}
                    >
                      <Plus className="w-5 h-5 mr-2" />
                      Create New {canvas.title}
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Recent Workflows */}
        {workflows.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Recent Workflows</h2>
              <button className="flex items-center text-blue-600 hover:text-blue-700 font-medium">
                <FolderOpen className="w-5 h-5 mr-2" />
                View All
              </button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {workflows.slice(0, 6).map((workflow) => {
                const TypeIcon = getTypeIcon(workflow.type)
                return (
                  <div
                    key={workflow.id}
                    onClick={() => handleOpenWorkflow(workflow.id)}
                    className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg hover:border-gray-300 transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getTypeColor(workflow.type)}`}>
                          <TypeIcon className="w-5 h-5" />
                        </div>
                        <div className="ml-3">
                          <h3 className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                            {workflow.name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {workflow.type === CanvasTypes.AGENT_BUILDER ? 'Agent' : 'Workflow'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                      <span>{workflow.nodes?.length || 0} nodes</span>
                      <span>{workflow.connections?.length || 0} connections</span>
                    </div>

                    <div className="text-xs text-gray-400">
                      Updated {new Date(workflow.metadata.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Getting Started */}
        {workflows.length === 0 && (
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Bot className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">
                Get Started with Canvas MCP
              </h3>
              <p className="text-gray-600 mb-6">
                Create your first agent or workflow to begin building intelligent applications.
              </p>
              <div className="flex justify-center gap-4">
                <button
                  onClick={() => handleCreateWorkflow(CanvasTypes.AGENT_BUILDER)}
                  className="bg-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-purple-700 transition-colors"
                >
                  Build an Agent
                </button>
                <button
                  onClick={() => handleCreateWorkflow(CanvasTypes.WORKFLOW_BUILDER)}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors"
                >
                  Create Workflow
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default WorkflowDashboard
