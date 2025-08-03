import { Brain, Workflow, Package, FileCode, Settings, Bot, Code } from 'lucide-react'

const TopNavigationBar = ({
  activeTab,
  onTabChange,
  canvasType,
  workflowName = 'Untitled Workflow',
  onSave,
  onSettings,
}) => {
  const tabs = [
    {
      id: 'agent-builder',
      name: 'Agent Builder',
      icon: Brain,
      description: 'Build AI agents',
      color: 'purple',
      active: canvasType === 'agent_builder',
    },
    {
      id: 'workflow-builder',
      name: 'Workflow Builder',
      icon: Workflow,
      description: 'Create workflows',
      color: 'green',
      active: canvasType === 'workflow_builder',
    },
    {
      id: 'file-sdk',
      name: 'File SDK',
      icon: FileCode,
      description: 'File system SDK',
      color: 'blue',
      active: activeTab === 'file-sdk',
    },
    {
      id: 'mcp-integration',
      name: 'MCP Hub',
      icon: Code,
      description: 'MCP Playwright & Sentry',
      color: 'orange',
      active: activeTab === 'mcp-integration',
    },
  ]

  const getTabClasses = tab => {
    const baseClasses =
      'group relative flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all duration-200 rounded-lg'

    if (tab.active || activeTab === tab.id) {
      const colorMap = {
        purple: 'bg-purple-600/20 text-purple-300 border border-purple-500/30',
        green: 'bg-green-600/20 text-green-300 border border-green-500/30',
        blue: 'bg-blue-600/20 text-blue-300 border border-blue-500/30',
        orange: 'bg-orange-600/20 text-orange-300 border border-orange-500/30',
      }
      return `${baseClasses} ${colorMap[tab.color]}`
    }

    return `${baseClasses} text-gray-400 hover:text-gray-200 hover:bg-gray-800/50 border border-transparent hover:border-gray-600/30`
  }

  return (
    <div className="sticky top-0 z-50 border-b border-dark-600 bg-dark-900/95 backdrop-blur-sm">
      <div className="flex items-center justify-between px-6 py-3">
        {/* Left side - Logo and tabs */}
        <div className="flex items-center gap-6">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-accent">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <h1 className="hidden text-lg font-semibold text-white sm:block">AI Canvas</h1>
          </div>

          {/* Navigation tabs */}
          <nav className="flex items-center gap-1">
            {tabs.map(tab => {
              const IconComponent = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={getTabClasses(tab)}
                  title={tab.description}
                >
                  <IconComponent className="h-4 w-4" />
                  <span className="hidden lg:inline">{tab.name}</span>
                  {(tab.active || activeTab === tab.id) && (
                    <div className="absolute inset-x-0 -bottom-3 h-0.5 bg-gradient-to-r from-transparent via-current to-transparent opacity-60" />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Center - Workflow name */}
        <div className="flex flex-1 justify-center">
          <div className="flex items-center gap-2 rounded-lg border border-dark-600/50 bg-dark-800/50 px-3 py-1">
            <Package className="h-4 w-4 text-gray-400" />
            <span className="max-w-xs truncate text-sm text-gray-300">{workflowName}</span>
          </div>
        </div>

        {/* Right side - Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onSave}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-blue-700"
          >
            <Package className="h-4 w-4" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            onClick={onSettings}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition-colors duration-200 hover:bg-dark-700 hover:text-gray-200"
            title="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default TopNavigationBar
