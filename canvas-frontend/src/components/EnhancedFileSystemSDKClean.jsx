import { useState, useEffect } from 'react'
import {
  Package,
  FileCode,
  Cpu,
  Bot,
  Workflow,
  Play,
  XCircle,
  Zap,
  Search,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Sparkles,
} from 'lucide-react'

const EnhancedFileSystemSDK = ({
  workingDirectory = '/workspaces/codespaces-models',
  onCreateAgent,
  onCreateWorkflow,
  integrationMode = false,
}) => {
  // Main navigation state
  const [activeSection, setActiveSection] = useState('files')

  // File system states
  const [fileTree, setFileTree] = useState([])
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedFolders, setExpandedFolders] = useState(new Set())

  // AI Refactoring states
  const [refactoringSession, setRefactoringSession] = useState(null)
  const [currentPhase, setCurrentPhase] = useState('')
  const [sessionProgress, setSessionProgress] = useState(0)
  const [refactoringAgents, setRefactoringAgents] = useState([])

  // Agent and Workflow states
  const [selectedFiles, setSelectedFiles] = useState([])
  const [agentTemplates, setAgentTemplates] = useState([])
  const [workflowTemplates, setWorkflowTemplates] = useState([])

  // Initialize data
  useEffect(() => {
    // Mock file tree
    setFileTree([
      {
        name: 'src',
        type: 'folder',
        path: '/src',
        children: [
          { name: 'components', type: 'folder', path: '/src/components', children: [] },
          { name: 'App.jsx', type: 'file', path: '/src/App.jsx' },
          { name: 'main.jsx', type: 'file', path: '/src/main.jsx' },
        ],
      },
      { name: 'package.json', type: 'file', path: '/package.json' },
      { name: 'README.md', type: 'file', path: '/README.md' },
    ])

    // Mock agent templates
    setAgentTemplates([
      { id: 1, name: 'Code Analyzer', description: 'Analyzes code quality and patterns' },
      { id: 2, name: 'Documentation Generator', description: 'Generates documentation from code' },
      { id: 3, name: 'Test Generator', description: 'Creates unit tests for functions' },
    ])

    // Mock workflow templates
    setWorkflowTemplates([
      { id: 1, name: 'Data Processing', description: 'Transform and validate data files' },
      { id: 2, name: 'Code Review', description: 'Automated code review workflow' },
      { id: 3, name: 'Build & Deploy', description: 'Build and deployment pipeline' },
    ])

    // Mock refactoring agents
    setRefactoringAgents([
      {
        id: 1,
        name: 'Code Structure Analyzer',
        status: 'idle',
        icon: Cpu,
        progress: 0,
        results: [],
      },
      {
        id: 2,
        name: 'Performance Optimizer',
        status: 'idle',
        icon: Zap,
        progress: 0,
        results: [],
      },
      {
        id: 3,
        name: 'Documentation Generator',
        status: 'idle',
        icon: FileCode,
        progress: 0,
        results: [],
      },
    ])
  }, [])

  const startRefactoringSession = () => {
    setRefactoringSession({ id: Date.now(), status: 'active' })
    setCurrentPhase('Initializing analysis...')
    setSessionProgress(10)

    // Simulate progress
    const interval = setInterval(() => {
      setSessionProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          setCurrentPhase('Analysis complete')
          return 100
        }
        return prev + 5
      })
    }, 500)
  }

  const stopRefactoringSession = () => {
    setRefactoringSession(null)
    setCurrentPhase('')
    setSessionProgress(0)
  }

  const renderFileTree = (items, level = 0) => {
    return items.map(item => (
      <div key={item.path} style={{ marginLeft: `${level * 16}px` }}>
        <div
          className={`flex items-center gap-2 rounded px-2 py-1 text-sm transition-colors hover:bg-dark-700 ${
            selectedFile?.path === item.path ? 'bg-blue-600/20 text-blue-300' : 'text-gray-300'
          }`}
          onClick={() => {
            if (item.type === 'file') {
              setSelectedFile(item)
              setFileContent(`// Content of ${item.name}\n// This is a mock file content`)
            } else {
              const newExpanded = new Set(expandedFolders)
              if (newExpanded.has(item.path)) {
                newExpanded.delete(item.path)
              } else {
                newExpanded.add(item.path)
              }
              setExpandedFolders(newExpanded)
            }
          }}
        >
          {item.type === 'folder' ? (
            <>
              {expandedFolders.has(item.path) ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              {expandedFolders.has(item.path) ? (
                <FolderOpen className="h-4 w-4 text-blue-400" />
              ) : (
                <Folder className="h-4 w-4 text-blue-400" />
              )}
            </>
          ) : (
            <FileCode className="h-4 w-4 text-green-400" />
          )}
          <span>{item.name}</span>
        </div>
        {item.type === 'folder' && expandedFolders.has(item.path) && item.children && (
          <div>{renderFileTree(item.children, level + 1)}</div>
        )}
      </div>
    ))
  }

  return (
    <div className="flex h-full flex-col bg-dark-900 text-white">
      {/* Top Navigation Bar */}
      <div className="border-b border-dark-600 bg-dark-800/50 p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Package className="h-5 w-5 text-blue-400" />
            Enhanced File System SDK
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveSection('files')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activeSection === 'files'
                  ? 'border border-blue-500/30 bg-blue-600/20 text-blue-300'
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
              }`}
            >
              <FileCode className="mr-1 inline h-4 w-4" />
              File Explorer
            </button>
            <button
              onClick={() => setActiveSection('refactor')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activeSection === 'refactor'
                  ? 'border border-purple-500/30 bg-purple-600/20 text-purple-300'
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
              }`}
            >
              <Cpu className="mr-1 inline h-4 w-4" />
              AI Refactoring
            </button>
            <button
              onClick={() => setActiveSection('agents')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activeSection === 'agents'
                  ? 'border border-green-500/30 bg-green-600/20 text-green-300'
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
              }`}
            >
              <Bot className="mr-1 inline h-4 w-4" />
              Agent Builder
            </button>
            <button
              onClick={() => setActiveSection('workflows')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activeSection === 'workflows'
                  ? 'border border-orange-500/30 bg-orange-600/20 text-orange-300'
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
              }`}
            >
              <Workflow className="mr-1 inline h-4 w-4" />
              Workflow Builder
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Based on Active Section */}
      <div className="flex-1 overflow-hidden">
        {activeSection === 'files' && (
          <div className="flex h-full">
            {/* File Explorer */}
            <div className="w-1/3 border-r border-dark-600 bg-dark-800">
              <div className="border-b border-dark-600 p-4">
                <div className="flex items-center gap-2 rounded-lg border border-dark-600 bg-dark-700 px-3 py-2">
                  <Search className="h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search files..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="flex-1 border-none bg-transparent text-sm text-white outline-none placeholder:text-gray-400"
                  />
                </div>
              </div>
              <div className="h-full overflow-y-auto p-4">{renderFileTree(fileTree)}</div>
            </div>

            {/* File Content */}
            <div className="flex-1">
              {selectedFile ? (
                <div className="flex h-full flex-col">
                  <div className="border-b border-dark-600 bg-dark-800 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <FileCode className="h-4 w-4 text-blue-400" />
                      <span className="text-sm text-white">{selectedFile.name}</span>
                    </div>
                  </div>
                  <div className="flex-1 p-4">
                    <textarea
                      value={fileContent}
                      onChange={e => setFileContent(e.target.value)}
                      className="h-full w-full resize-none border-none bg-dark-900 font-mono text-sm text-white outline-none"
                      placeholder="File content..."
                    />
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <div className="text-center">
                    <FileCode className="mx-auto h-16 w-16 text-gray-600" />
                    <p className="mt-4 text-lg text-gray-400">No file selected</p>
                    <p className="text-sm text-gray-500">Choose a file from the explorer</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'refactor' && (
          <div className="flex h-full flex-col">
            {/* Header */}
            <div className="border-b border-dark-600 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Cpu className="h-6 w-6 text-purple-400" />
                  <div>
                    <h3 className="text-lg font-semibold text-white">AI Refactoring Suite</h3>
                    <p className="text-sm text-gray-400">
                      Advanced code analysis and refactoring with parallel agents
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  {!refactoringSession ? (
                    <button
                      onClick={startRefactoringSession}
                      className="flex items-center space-x-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 text-white transition-all hover:from-purple-700 hover:to-pink-700"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Refactoring</span>
                    </button>
                  ) : (
                    <button
                      onClick={stopRefactoringSession}
                      className="flex items-center space-x-2 rounded-lg bg-red-600 px-4 py-2 text-white transition-colors hover:bg-red-700"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Stop</span>
                    </button>
                  )}
                </div>
              </div>
              {refactoringSession && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-300">Phase: {currentPhase}</span>
                    <span className="text-gray-300">{Math.round(sessionProgress)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-dark-700">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300"
                      style={{ width: `${sessionProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex flex-1">
              {/* Agents Sidebar */}
              <div className="w-1/3 border-r border-dark-600 p-4">
                <h4 className="mb-4 text-sm font-medium text-gray-300">Refactoring Agents</h4>
                <div className="space-y-3">
                  {refactoringAgents.map(agent => {
                    const IconComponent = agent.icon
                    return (
                      <div
                        key={agent.id}
                        className={`rounded-lg border p-3 transition-all ${
                          refactoringSession
                            ? 'border-purple-500/50 bg-purple-900/20'
                            : 'border-dark-600 bg-dark-800/50'
                        }`}
                      >
                        <div className="mb-2 flex items-center space-x-2">
                          <IconComponent className="h-4 w-4 text-purple-400" />
                          <span className="text-sm font-medium text-white">{agent.name}</span>
                        </div>
                        <div className="text-xs text-gray-400">
                          Status: {refactoringSession ? 'Active' : 'Idle'}
                        </div>
                        {refactoringSession && (
                          <div className="mt-2 h-1 overflow-hidden rounded bg-dark-700">
                            <div
                              className="h-full bg-purple-500 transition-all duration-500"
                              style={{ width: `${sessionProgress}%` }}
                            ></div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 p-6">
                <div className="rounded-lg border border-dark-600 bg-dark-800/50 p-6 text-center">
                  <Zap className="mx-auto h-16 w-16 text-purple-400" />
                  <h3 className="mt-4 text-xl font-semibold text-white">AI Refactoring Engine</h3>
                  <p className="mt-2 text-gray-400">
                    Analyze your codebase with AI-powered refactoring suggestions
                  </p>
                  {!refactoringSession && (
                    <button
                      onClick={startRefactoringSession}
                      className="mt-4 rounded-lg bg-purple-600 px-6 py-2 text-white transition-colors hover:bg-purple-700"
                    >
                      Start Analysis
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'agents' && (
          <div className="flex h-full">
            {/* Templates Sidebar */}
            <div className="w-1/3 border-r border-dark-600 p-4">
              <h4 className="mb-4 text-sm font-medium text-gray-300">Agent Templates</h4>
              <div className="space-y-2">
                {agentTemplates.map(template => (
                  <div
                    key={template.id}
                    className="rounded-lg border border-dark-600 bg-dark-800/50 p-3 transition-colors hover:bg-dark-700/50"
                  >
                    <h5 className="text-sm font-medium text-white">{template.name}</h5>
                    <p className="mt-1 text-xs text-gray-400">{template.description}</p>
                    <button className="mt-2 rounded bg-green-600 px-3 py-1 text-xs text-white transition-colors hover:bg-green-700">
                      Use Template
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 p-6">
              <div className="rounded-lg border border-dark-600 bg-dark-800/50 p-6 text-center">
                <Bot className="mx-auto h-16 w-16 text-green-400" />
                <h3 className="mt-4 text-xl font-semibold text-white">Agent Builder</h3>
                <p className="mt-2 text-gray-400">Create intelligent agents from your code files</p>
                <button
                  onClick={() => onCreateAgent?.({ name: 'New Agent', type: 'code-analysis' })}
                  className="mt-4 rounded-lg bg-green-600 px-6 py-2 text-white transition-colors hover:bg-green-700"
                >
                  Create Agent
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'workflows' && (
          <div className="flex h-full">
            {/* Templates Sidebar */}
            <div className="w-1/3 border-r border-dark-600 p-4">
              <h4 className="mb-4 text-sm font-medium text-gray-300">Workflow Templates</h4>
              <div className="space-y-2">
                {workflowTemplates.map(template => (
                  <div
                    key={template.id}
                    className="rounded-lg border border-dark-600 bg-dark-800/50 p-3 transition-colors hover:bg-dark-700/50"
                  >
                    <h5 className="text-sm font-medium text-white">{template.name}</h5>
                    <p className="mt-1 text-xs text-gray-400">{template.description}</p>
                    <button className="mt-2 rounded bg-orange-600 px-3 py-1 text-xs text-white transition-colors hover:bg-orange-700">
                      Use Template
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 p-6">
              <div className="rounded-lg border border-dark-600 bg-dark-800/50 p-6 text-center">
                <Workflow className="mx-auto h-16 w-16 text-orange-400" />
                <h3 className="mt-4 text-xl font-semibold text-white">Workflow Builder</h3>
                <p className="mt-2 text-gray-400">Build automated workflows from selected files</p>
                <button
                  onClick={() => onCreateWorkflow?.({ name: 'New Workflow', files: selectedFiles })}
                  className="mt-4 rounded-lg bg-orange-600 px-6 py-2 text-white transition-colors hover:bg-orange-700"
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

export default EnhancedFileSystemSDK
