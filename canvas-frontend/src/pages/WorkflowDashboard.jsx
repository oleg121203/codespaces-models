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
      color: 'from-purple-600 to-blue-700',
      bgColor: 'bg-gradient-to-br from-purple-900/20 to-blue-900/20',
      borderColor: 'border-purple-600/50',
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
      color: 'from-green-600 to-teal-700',
      bgColor: 'bg-gradient-to-br from-green-900/20 to-teal-900/20',
      borderColor: 'border-green-600/50',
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
      ? 'text-purple-400 bg-purple-900/30' 
      : 'text-green-400 bg-green-900/30'
  }

  return (
    <div className="min-h-screen bg-gradient-dark">
      {/* Header */}
      <div className="bg-dark-800/80 backdrop-blur-md border-b border-dark-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-accent rounded-2xl flex items-center justify-center shadow-glow">
                  <Sparkles className="w-7 h-7 text-white" />
                </div>
                <div className="ml-4">
                  <h1 className="text-3xl font-bold text-white">Canvas MCP</h1>
                  <p className="text-dark-300">Visual Development Platform</p>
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
            <h2 className="text-4xl font-bold text-white mb-4">
              Choose Your Canvas Type
            </h2>
            <p className="text-lg text-dark-300 max-w-2xl mx-auto">
              Create intelligent agents or build complex workflows with our visual development tools
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {canvasTypes.map((canvas) => {
              const IconComponent = canvas.icon
              return (
                <div
                  key={canvas.type}
                  className={`relative bg-dark-800/50 backdrop-blur-sm rounded-2xl shadow-2xl border-2 transition-all duration-300 hover:shadow-glow hover:scale-105 cursor-pointer ${
                    selectedType === canvas.type 
                      ? 'border-accent-primary ring-4 ring-accent-primary/30' 
                      : 'border-dark-600 hover:border-dark-500'
                  } ${canvas.bgColor}`}
                >
                  <div className="p-8">
                    {/* Icon and Title */}
                    <div className="flex items-center mb-6">
                      <div className={`w-16 h-16 bg-gradient-to-br ${canvas.color} rounded-2xl flex items-center justify-center shadow-glow`}>
                        <IconComponent className="w-8 h-8 text-white" />
                      </div>
                      <div className="ml-4">
                        <h3 className="text-xl font-bold text-white">{canvas.title}</h3>
                        <p className="text-dark-300">{canvas.description}</p>
                      </div>
                    </div>

                    {/* Features */}
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-dark-200 mb-3">Key Features:</h4>
                      <ul className="space-y-2">
                        {canvas.features.map((feature, index) => (
                          <li key={index} className="flex items-center text-sm text-dark-300">
                            <div className="w-1.5 h-1.5 bg-accent-primary rounded-full mr-3" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => handleCreateWorkflow(canvas.type)}
                      className={`w-full bg-gradient-to-r ${canvas.color} text-white py-3 px-6 rounded-xl font-medium hover:shadow-glow transition-all duration-300 flex items-center justify-center group`}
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
              <h2 className="text-3xl font-bold text-white">Recent Workflows</h2>
              <button className="flex items-center text-accent-primary hover:text-accent-secondary font-medium transition-colors">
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
                    className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-600 p-6 hover:shadow-glow hover:border-dark-500 transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getTypeColor(workflow.type)}`}>
                          <TypeIcon className="w-5 h-5" />
                        </div>
                        <div className="ml-3">
                          <h3 className="font-medium text-white group-hover:text-accent-primary transition-colors">
                            {workflow.name}
                          </h3>
                          <p className="text-sm text-dark-300">
                            {workflow.type === CanvasTypes.AGENT_BUILDER ? 'Agent' : 'Workflow'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm text-dark-400 mb-4">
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
