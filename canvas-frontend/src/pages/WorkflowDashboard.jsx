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
  Sparkles,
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
        'Conditional Logic & Loops',
      ],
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
        'Event-Driven Triggers',
      ],
    },
  ]

  const handleCreateWorkflow = async type => {
    const name = `New ${type === CanvasTypes.AGENT_BUILDER ? 'Agent' : 'Workflow'}`
    console.log('📋 Dashboard: Creating workflow', { type, name })

    try {
      const workflow = await createWorkflow(type, name)
      console.log('📋 Dashboard: Workflow created, navigating to:', workflow?.id)

      if (workflow?.id) {
        navigate(`/workflow/${workflow.id}`)
      } else {
        console.error('❌ Dashboard: No workflow ID returned')
      }
    } catch (error) {
      console.error('❌ Dashboard: Error creating workflow:', error)
    }
  }

  const handleOpenWorkflow = async workflowId => {
    try {
      await loadWorkflow(workflowId)
      navigate(`/workflow/${workflowId}`)
    } catch (error) {
      console.error('❌ Dashboard: Error loading workflow:', error)
    }
  }

  const getTypeIcon = type => {
    return type === CanvasTypes.AGENT_BUILDER ? Brain : Workflow
  }

  const getTypeColor = type => {
    return type === CanvasTypes.AGENT_BUILDER
      ? 'text-purple-400 bg-purple-900/30'
      : 'text-green-400 bg-green-900/30'
  }

  return (
    <div className="min-h-screen bg-gradient-dark">
      {/* Header */}
      <div className="border-b border-dark-600 bg-dark-800/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center">
              <div className="flex items-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-accent shadow-glow">
                  <Sparkles className="h-7 w-7 text-white" />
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

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Canvas Type Selection */}
        <div className="mb-12">
          <div className="mb-8 text-center">
            <h2 className="mb-4 text-4xl font-bold text-white">Choose Your Canvas Type</h2>
            <p className="mx-auto max-w-2xl text-lg text-dark-300">
              Create intelligent agents or build complex workflows with our visual development tools
            </p>
          </div>

          <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
            {canvasTypes.map(canvas => {
              const IconComponent = canvas.icon
              return (
                <div
                  key={canvas.type}
                  className={`relative cursor-pointer rounded-2xl border-2 bg-dark-800/50 shadow-2xl backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:shadow-glow ${
                    selectedType === canvas.type
                      ? 'border-accent-primary ring-4 ring-accent-primary/30'
                      : 'border-dark-600 hover:border-dark-500'
                  } ${canvas.bgColor}`}
                >
                  <div className="p-8">
                    {/* Icon and Title */}
                    <div className="mb-6 flex items-center">
                      <div
                        className={`h-16 w-16 bg-gradient-to-br ${canvas.color} flex items-center justify-center rounded-2xl shadow-glow`}
                      >
                        <IconComponent className="h-8 w-8 text-white" />
                      </div>
                      <div className="ml-4">
                        <h3 className="text-xl font-bold text-white">{canvas.title}</h3>
                        <p className="text-dark-300">{canvas.description}</p>
                      </div>
                    </div>

                    {/* Features */}
                    <div className="mb-6">
                      <h4 className="mb-3 text-sm font-medium text-dark-200">Key Features:</h4>
                      <ul className="space-y-2">
                        {canvas.features.map((feature, index) => (
                          <li key={index} className="flex items-center text-sm text-dark-300">
                            <div className="mr-3 h-1.5 w-1.5 rounded-full bg-accent-primary" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => handleCreateWorkflow(canvas.type)}
                      className={`w-full bg-gradient-to-r ${canvas.color} group flex items-center justify-center rounded-xl px-6 py-3 font-medium text-white transition-all duration-300 hover:shadow-glow`}
                    >
                      <Plus className="mr-2 h-5 w-5" />
                      Create New {canvas.title}
                      <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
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
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-3xl font-bold text-white">Recent Workflows</h2>
              <button className="flex items-center font-medium text-accent-primary transition-colors hover:text-accent-secondary">
                <FolderOpen className="mr-2 h-5 w-5" />
                View All
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {workflows.slice(0, 6).map(workflow => {
                const TypeIcon = getTypeIcon(workflow.type)
                return (
                  <div
                    key={workflow.id}
                    onClick={() => handleOpenWorkflow(workflow.id)}
                    className="group cursor-pointer rounded-xl border border-dark-600 bg-dark-800/50 p-6 backdrop-blur-sm transition-all hover:border-dark-500 hover:shadow-glow"
                  >
                    <div className="mb-4 flex items-start justify-between">
                      <div className="flex items-center">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg ${getTypeColor(workflow.type)}`}
                        >
                          <TypeIcon className="h-5 w-5" />
                        </div>
                        <div className="ml-3">
                          <h3 className="font-medium text-white transition-colors group-hover:text-accent-primary">
                            {workflow.name}
                          </h3>
                          <p className="text-sm text-dark-300">
                            {workflow.type === CanvasTypes.AGENT_BUILDER ? 'Agent' : 'Workflow'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mb-4 flex items-center justify-between text-sm text-dark-400">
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
          <div className="py-12 text-center">
            <div className="mx-auto max-w-md">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200">
                <Bot className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="mb-2 text-xl font-medium text-gray-900">
                Get Started with Canvas MCP
              </h3>
              <p className="mb-6 text-gray-600">
                Create your first agent or workflow to begin building intelligent applications.
              </p>
              <div className="flex justify-center gap-4">
                <button
                  onClick={() => handleCreateWorkflow(CanvasTypes.AGENT_BUILDER)}
                  className="rounded-lg bg-purple-600 px-6 py-3 font-medium text-white transition-colors hover:bg-purple-700"
                >
                  Build an Agent
                </button>
                <button
                  onClick={() => handleCreateWorkflow(CanvasTypes.WORKFLOW_BUILDER)}
                  className="rounded-lg bg-green-600 px-6 py-3 font-medium text-white transition-colors hover:bg-green-700"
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
