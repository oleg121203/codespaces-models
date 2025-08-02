// React import removed - using JSX transform
import { useWorkflow } from '../contexts/WorkflowContext'
import './NodePalette.css'
import {
  Brain,
  MessageSquare,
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
  MousePointer,
  // Покращені іконки для Analytics Tools
  BarChart3,
  PieChart,
  FileText,
  Filter,
  Lightbulb,
  ArrowUpDown,
  // Іконки для AI моделей
  Cpu,
  Network,
  Sparkles,
  Github,
  // Іконки для Workflow Builder
  Clock,
  Mail,
  Bell,
  HardDrive,
  Search,
  Layers,
  Gauge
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

        // AI Models (Спеціалізовані моделі)
        {
          type: NodeTypes.OPENAI_MODEL,
          label: 'OpenAI Model',
          icon: Sparkles,
          description: 'OpenAI GPT models (GPT-4, GPT-3.5, etc.)',
          category: 'AI Models'
        },
        {
          type: NodeTypes.ANTHROPIC_MODEL,
          label: 'Anthropic Model',
          icon: Brain,
          description: 'Anthropic Claude models',
          category: 'AI Models'
        },
        {
          type: NodeTypes.HUGGINGFACE_MODEL,
          label: 'HuggingFace Model',
          icon: Network,
          description: 'Open source models from HuggingFace',
          category: 'AI Models'
        },
        {
          type: NodeTypes.GITHUB_MODEL,
          label: 'GitHub Model',
          icon: Github,
          description: 'GitHub Copilot and AI models',
          category: 'AI Models'
        },
        {
          type: NodeTypes.CUSTOM_MODEL,
          label: 'Custom Model',
          icon: Cpu,
          description: 'Your own fine-tuned or custom model',
          category: 'AI Models'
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
          type: NodeTypes.DATA_SOURCE,
          label: 'Data Source',
          icon: Database,
          description: 'Connect to external data sources',
          category: 'Analytics Tools'
        },
        {
          type: NodeTypes.DATA_PROCESSOR,
          label: 'Data Processor',
          icon: ArrowUpDown,
          description: 'Process and transform data',
          category: 'Analytics Tools'
        },
        {
          type: NodeTypes.VISUALIZER,
          label: 'Visualizer',
          icon: BarChart3,
          description: 'Create charts and visualizations',
          category: 'Analytics Tools'
        },
        {
          type: NodeTypes.AGGREGATOR,
          label: 'Aggregator',
          icon: PieChart,
          description: 'Aggregate and summarize data',
          category: 'Analytics Tools'
        },
        {
          type: NodeTypes.FILTER,
          label: 'Filter',
          icon: Filter,
          description: 'Filter data by conditions',
          category: 'Analytics Tools'
        },
        {
          type: NodeTypes.INSIGHT_GENERATOR,
          label: 'Insight Generator',
          icon: Lightbulb,
          description: 'Generate insights from data',
          category: 'Analytics Tools'
        },
        {
          type: NodeTypes.REPORT_BUILDER,
          label: 'Report Builder',
          icon: FileText,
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
        },

        // Advanced Integration
        {
          type: NodeTypes.SCHEDULER,
          label: 'Scheduler',
          icon: Clock,
          description: 'Schedule workflow execution',
          category: 'Advanced'
        },
        {
          type: NodeTypes.WEBHOOK,
          label: 'Webhook',
          icon: Globe,
          description: 'Receive HTTP webhooks',
          category: 'Advanced'
        },
        {
          type: NodeTypes.EMAIL_SEND,
          label: 'Email Send',
          icon: Mail,
          description: 'Send email notifications',
          category: 'Communication'
        },
        {
          type: NodeTypes.NOTIFICATION,
          label: 'Notification',
          icon: Bell,
          description: 'Send push notifications',
          category: 'Communication'
        },
        {
          type: NodeTypes.FILE_STORAGE,
          label: 'File Storage',
          icon: HardDrive,
          description: 'Store and retrieve files',
          category: 'Storage'
        },
        {
          type: NodeTypes.DATABASE_QUERY,
          label: 'Database Query',
          icon: Search,
          description: 'Query databases (SQL/NoSQL)',
          category: 'Storage'
        },
        {
          type: NodeTypes.QUEUE,
          label: 'Queue',
          icon: Layers,
          description: 'Message queue processing',
          category: 'Infrastructure'
        },
        {
          type: NodeTypes.CACHE,
          label: 'Cache',
          icon: Gauge,
          description: 'Cache data for performance',
          category: 'Infrastructure'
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
    <div className="node-palette-container h-full bg-dark-800/50 backdrop-blur-sm flex flex-col">
      <div className="node-palette-header p-4 border-b border-dark-600 flex-shrink-0">
        <h3 className="text-lg font-semibold text-white mb-2">
          {canvasType === CanvasTypes.AGENT_BUILDER ? 'Agent Components' : 'Workflow Components'}
        </h3>
        <p className="text-sm text-dark-300">
          Drag components to the canvas
        </p>
      </div>

      <div
        className="node-palette-scroll flex-1 p-2"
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
                      className="flex items-center p-3 rounded-lg border border-dark-600 bg-dark-700/50 hover:bg-dark-600/70 hover:border-dark-500 cursor-grab active:cursor-grabbing transition-all group hover:shadow-lg hover:shadow-accent-primary/20"
                      title={node.description}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 group-hover:shadow-glow transition-all flex-shrink-0 ${
                        category === 'AI Models' ? 'bg-gradient-to-r from-purple-600 to-pink-600' :
                        category === 'Agent Core' ? 'bg-gradient-to-r from-blue-600 to-cyan-600' :
                        category === 'Agent Logic' ? 'bg-gradient-to-r from-green-600 to-emerald-600' :
                        category === 'Analytics Tools' ? 'bg-gradient-to-r from-orange-600 to-red-600' :
                        category === 'Tools' ? 'bg-gradient-to-r from-yellow-600 to-amber-600' :
                        'bg-gradient-accent'
                      }`}>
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
      <div className="node-palette-tips border-t border-dark-600 bg-dark-800/80 flex-shrink-0">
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
