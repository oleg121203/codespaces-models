// React import removed - using JSX transform
import { useWorkflow } from '../contexts/WorkflowContext'
import './NodePalette.css'
import {
  Brain,
  MessageSquare,
  Settings,
  Code,
  GitBranch,
  Repeat,
  Database,
  Wrench,
  Play,
  Square,
  Bot,
  Globe,
  RotateCcw,
  Shuffle,
  Merge,
  Zap,
  MousePointer
} from 'lucide-react'

const NodePalette = ({ canvasType, onNodeDrop: _onNodeDrop }) => {
  const { NodeTypes, CanvasTypes } = useWorkflow()

  const getNodesForType = () => {
    if (canvasType === CanvasTypes.AGENT_BUILDER) {
      return [
        // Основні компоненти агента
        {
          type: NodeTypes.INPUT,
          label: 'Input',
          icon: MessageSquare,
          description: 'Receives input data or messages',
          category: 'Agent Core'
        },
        {
          type: NodeTypes.OUTPUT,
          label: 'Output',
          icon: MessageSquare,
          description: 'Sends output data or responses',
          category: 'Agent Core'
        },
        {
          type: NodeTypes.MODEL,
          label: 'AI Model',
          icon: Brain,
          description: 'Large Language Model for processing',
          category: 'Agent Core'
        },
        {
          type: NodeTypes.PROMPT,
          label: 'Prompt',
          icon: MessageSquare,
          description: 'Prompt template and formatting',
          category: 'Agent Core'
        },

        // Логіка агента
        {
          type: NodeTypes.FUNCTION,
          label: 'Function',
          icon: Code,
          description: 'Custom function or code execution',
          category: 'Agent Logic'
        },
        {
          type: NodeTypes.CONDITION,
          label: 'Condition',
          icon: GitBranch,
          description: 'Conditional branching logic',
          category: 'Agent Logic'
        },
        {
          type: NodeTypes.LOOP,
          label: 'Loop',
          icon: Repeat,
          description: 'Iterative processing loop',
          category: 'Agent Logic'
        },
        {
          type: NodeTypes.MEMORY,
          label: 'Memory',
          icon: Database,
          description: 'Store and retrieve context',
          category: 'Agent Logic'
        },

        // Інструменти та інтеграції
        {
          type: NodeTypes.TOOL,
          label: 'Tool',
          icon: Wrench,
          description: 'External tool or API integration',
          category: 'Tools'
        },

        // Аналітичні інструменти
        {
          type: 'data_source',
          label: 'Data Source',
          icon: Database,
          description: 'Connect to external data sources',
          category: 'Analytics Tools'
        },
        {
          type: 'data_processor',
          label: 'Data Processor',
          icon: Settings,
          description: 'Process and transform data',
          category: 'Analytics Tools'
        },
        {
          type: 'visualizer',
          label: 'Visualizer',
          icon: Globe,
          description: 'Create charts and visualizations',
          category: 'Analytics Tools'
        },
        {
          type: 'aggregator',
          label: 'Aggregator',
          icon: Merge,
          description: 'Aggregate and summarize data',
          category: 'Analytics Tools'
        },
        {
          type: 'filter',
          label: 'Filter',
          icon: Shuffle,
          description: 'Filter data by conditions',
          category: 'Analytics Tools'
        },
        {
          type: 'insight_generator',
          label: 'Insight Generator',
          icon: Zap,
          description: 'Generate insights from data',
          category: 'Analytics Tools'
        },
        {
          type: 'report_builder',
          label: 'Report Builder',
          icon: Bot,
          description: 'Build comprehensive reports',
          category: 'Analytics Tools'
        }
      ]
    } else if (canvasType === CanvasTypes.WORKFLOW_BUILDER) {
      return [
        {
          type: NodeTypes.START,
          label: 'Start',
          icon: Play,
          description: 'Workflow entry point',
          category: 'Flow'
        },
        {
          type: NodeTypes.END,
          label: 'End',
          icon: Square,
          description: 'Workflow end point',
          category: 'Flow'
        },
        {
          type: NodeTypes.AGENT,
          label: 'Agent',
          icon: Bot,
          description: 'Execute a custom agent',
          category: 'Execution'
        },
        {
          type: NodeTypes.API_CALL,
          label: 'API Call',
          icon: Globe,
          description: 'Make HTTP API requests',
          category: 'Integration'
        },
        {
          type: NodeTypes.DATA_TRANSFORM,
          label: 'Transform',
          icon: RotateCcw,
          description: 'Transform and manipulate data',
          category: 'Data'
        },
        {
          type: NodeTypes.DECISION,
          label: 'Decision',
          icon: GitBranch,
          description: 'Conditional workflow branching',
          category: 'Logic'
        },
        {
          type: NodeTypes.PARALLEL,
          label: 'Parallel',
          icon: Shuffle,
          description: 'Execute multiple paths in parallel',
          category: 'Flow'
        },
        {
          type: NodeTypes.MERGE,
          label: 'Merge',
          icon: Merge,
          description: 'Merge multiple parallel paths',
          category: 'Flow'
        },
        {
          type: NodeTypes.TRIGGER,
          label: 'Trigger',
          icon: Zap,
          description: 'Event-based workflow trigger',
          category: 'Events'
        },
        {
          type: NodeTypes.ACTION,
          label: 'Action',
          icon: MousePointer,
          description: 'Perform an action or operation',
          category: 'Execution'
        }
      ]
    }
    return []
  }

  const nodes = getNodesForType()
  const categories = [...new Set(nodes.map(node => node.category))]

  const handleDragStart = (e, nodeType) => {
    e.dataTransfer.setData('node-type', nodeType)
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <div className="h-full bg-dark-800/50 backdrop-blur-sm flex flex-col">
      <div className="p-4 border-b border-dark-600 flex-shrink-0">
        <h3 className="text-lg font-semibold text-white mb-2">
          {canvasType === CanvasTypes.AGENT_BUILDER ? 'Agent Components' : 'Workflow Components'}
        </h3>
        <p className="text-sm text-dark-300">
          Drag components to the canvas
        </p>
      </div>

      <div
        className="flex-1 overflow-y-auto p-2 min-h-0 node-palette-scroll"
      >
        {categories.map(category => (
          <div key={category} className="mb-6">
            <h4 className="text-xs font-medium text-dark-200 uppercase tracking-wider mb-3 px-2 sticky top-0 bg-dark-800/90 backdrop-blur-sm py-1">
              {category}
            </h4>

            <div className="space-y-2">
              {nodes
                .filter(node => node.category === category)
                .map(node => {
                  const IconComponent = node.icon
                  return (
                    <div
                      key={node.type}
                      draggable
                      onDragStart={(e) => handleDragStart(e, node.type)}
                      className="flex items-center p-3 rounded-lg border border-dark-600 bg-dark-700/50 hover:bg-dark-600/70 hover:border-dark-500 cursor-grab active:cursor-grabbing transition-all group hover:shadow-lg"
                      title={node.description}
                    >
                      <div className="w-8 h-8 rounded-lg bg-gradient-accent flex items-center justify-center mr-3 group-hover:shadow-glow transition-all flex-shrink-0">
                        <IconComponent className="w-4 h-4 text-white" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white group-hover:text-accent-primary transition-colors truncate">
                          {node.label}
                        </p>
                        <p className="text-xs text-dark-300 group-hover:text-dark-200 transition-colors line-clamp-2 leading-relaxed">
                          {node.description}
                        </p>
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        ))}
      </div>

      {/* Tips */}
      <div className="p-4 border-t border-dark-600 bg-dark-800/80 flex-shrink-0">
        <h4 className="text-xs font-medium text-dark-200 mb-2">Tips</h4>
        <ul className="text-xs text-dark-400 space-y-1">
          <li>• Drag nodes to canvas</li>
          <li>• Connect nodes by dragging from ports</li>
          <li>• Select nodes to edit properties</li>
          <li>• Press Delete to remove selected items</li>
          <li>• Use Ctrl+C/V to copy/paste</li>
        </ul>
      </div>
    </div>
  )
}

export default NodePalette
