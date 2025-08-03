import { useState, useEffect, useRef } from 'react'
import {
  Folder,
  FolderOpen,
  Search,
  ChevronRight,
  ChevronDown,
  FileCode,
  Terminal,
  Package,
  Bot,
  Workflow,
  Sparkles,
  Split,
  Cpu,
  Play,
  XCircle,
  Code,
  Zap,
  Settings,
} from 'lucide-react'

const EnhancedFileSystemSDK = ({
  workingDirectory = '/workspaces/codespaces-models',
  onCreateAgent,
  onCreateWorkflow,
  integrationMode = false,
}) => {
  // Core file system states
  const [fileTree, setFileTree] = useState([])
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  const [isModified, setIsModified] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [expandedFolders, setExpandedFolders] = useState(new Set())
  const [loading, setLoading] = useState(false)

  // Enhanced workflow integration states
  const [activeSection, setActiveSection] = useState('files') // files, refactor, agents, workflows
  const [workflowCreationMode, setWorkflowCreationMode] = useState(false)
  const [agentCreationMode, setAgentCreationMode] = useState(false)
  const [aiRefactoringMode, setAiRefactoringMode] = useState(false)
  const [codeAnalysis, setCodeAnalysis] = useState({})
  const [aiSuggestions, setAiSuggestions] = useState([])
  const [selectedForWorkflow, setSelectedForWorkflow] = useState([])
  const [workflowTemplates, setWorkflowTemplates] = useState([])

  // AI Refactoring states (integrated from BottomPanel)
  const [refactoringSession, setRefactoringSession] = useState(null)
  const [currentPhase, setCurrentPhase] = useState('')
  const [sessionProgress, setSessionProgress] = useState(0)
  const [refactoringAgents, setRefactoringAgents] = useState([])
  const [refactoringResults, setRefactoringResults] = useState([])
  const [refactoringStats, setRefactoringStats] = useState({
    filesAnalyzed: 0,
    issuesFound: 0,
    suggestionsGenerated: 0,
    autoFixed: 0,
  })

  // AI Refactoring states
  const [refactoringOptions, setRefactoringOptions] = useState({
    extractFunctions: false,
    optimizePerformance: false,
    improveReadability: false,
    addDocumentation: false,
    modernizeSyntax: false,
    securityEnhancements: false,
  })

  // Terminal and execution states
  const [terminalOutput, setTerminalOutput] = useState([])
  const [terminalVisible, setTerminalVisible] = useState(false)
  const [currentCommand, setCurrentCommand] = useState('')

  // UI states
  const [splitView, setSplitView] = useState(false)
  const [leftPanelWidth, setLeftPanelWidth] = useState(300)
  const [activePanel, setActivePanel] = useState('files') // files, search, ai, workflows

  const editorRef = useRef(null)

  // Initialize file tree
  useEffect(() => {
    loadFileTree()
  }, [workingDirectory])

  const loadFileTree = async () => {
    setLoading(true)
    try {
      // Simulate file tree loading
      const mockFileTree = [
        {
          name: 'src',
          type: 'folder',
          path: '/src',
          children: [
            { name: 'components', type: 'folder', path: '/src/components', children: [] },
            { name: 'pages', type: 'folder', path: '/src/pages', children: [] },
            { name: 'utils', type: 'folder', path: '/src/utils', children: [] },
            { name: 'App.jsx', type: 'file', path: '/src/App.jsx' },
            { name: 'main.jsx', type: 'file', path: '/src/main.jsx' },
          ],
        },
        {
          name: 'public',
          type: 'folder',
          path: '/public',
          children: [{ name: 'index.html', type: 'file', path: '/public/index.html' }],
        },
        { name: 'package.json', type: 'file', path: '/package.json' },
        { name: 'README.md', type: 'file', path: '/README.md' },
        { name: '.gitignore', type: 'file', path: '/.gitignore' },
      ]
      setFileTree(mockFileTree)
      setExpandedFolders(new Set(['/src']))
    } catch (error) {
      console.error('Error loading file tree:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = async file => {
    setSelectedFile(file)
    setLoading(true)
    try {
      // Simulate file content loading
      const mockContent = `// ${file.name}
// This is a mock file content for demonstration
import React from 'react'

const Component = () => {
  return (
    <div>
      <h1>Welcome to ${file.name}</h1>
    </div>
  )
}

export default Component`
      setFileContent(mockContent)
      setOriginalContent(mockContent)
      setIsModified(false)

      // Trigger AI analysis for workflow integration
      if (integrationMode) {
        analyzeFileForWorkflow(file, mockContent)
      }
    } catch (error) {
      console.error('Error loading file:', error)
    } finally {
      setLoading(false)
    }
  }

  const analyzeFileForWorkflow = async (file, content) => {
    // AI analysis for workflow creation
    const analysis = {
      canBeAgent:
        file.name.includes('Agent') || content.includes('AI') || content.includes('model'),
      canBeWorkflow:
        file.name.includes('Workflow') || content.includes('process') || content.includes('flow'),
      suggestedNodeTypes: [],
      extractedFunctions: [],
      dependencies: [],
    }

    // Extract potential node types
    if (content.includes('fetch') || content.includes('api')) {
      analysis.suggestedNodeTypes.push('API_CALL')
    }
    if (content.includes('useState') || content.includes('data')) {
      analysis.suggestedNodeTypes.push('DATA_TRANSFORM')
    }
    if (content.includes('if') || content.includes('switch')) {
      analysis.suggestedNodeTypes.push('CONDITION')
    }

    setCodeAnalysis(prev => ({ ...prev, [file.path]: analysis }))
  }

  const handleAIRefactoring = async () => {
    if (!selectedFile || !fileContent) return

    setAiRefactoringMode(true)
    try {
      // Simulate AI refactoring
      let refactoredContent = fileContent

      if (refactoringOptions.addDocumentation) {
        refactoredContent = `/**
 * ${selectedFile.name} - Auto-generated documentation
 * This component handles the main functionality
 */
${refactoredContent}`
      }

      if (refactoringOptions.modernizeSyntax) {
        refactoredContent = refactoredContent.replace(/var /g, 'const ')
        refactoredContent = refactoredContent.replace(/function (\w+)/g, 'const $1 = ')
      }

      if (refactoringOptions.improveReadability) {
        refactoredContent = refactoredContent.replace(/;/g, ';\n')
      }

      setFileContent(refactoredContent)
      setIsModified(true)

      const suggestions = [
        'Added comprehensive documentation',
        'Updated to modern ES6+ syntax',
        'Improved code readability',
        'Enhanced error handling',
        'Optimized performance patterns',
      ]
      setAiSuggestions(suggestions)
    } catch (error) {
      console.error('Error during AI refactoring:', error)
    } finally {
      setAiRefactoringMode(false)
    }
  }

  const createAgentFromFile = () => {
    if (!selectedFile || !onCreateAgent) return

    const agentConfig = {
      name: `${selectedFile.name.replace(/\.[^/.]+$/, '')} Agent`,
      type: 'custom',
      sourceFile: selectedFile.path,
      description: `AI Agent generated from ${selectedFile.name}`,
      capabilities: codeAnalysis[selectedFile.path]?.suggestedNodeTypes || [],
      baseTemplate: 'file-based-agent',
    }

    onCreateAgent(agentConfig)
  }

  const createWorkflowFromFiles = () => {
    if (selectedForWorkflow.length === 0 || !onCreateWorkflow) return

    const workflowConfig = {
      name: `Workflow from ${selectedForWorkflow.length} files`,
      files: selectedForWorkflow,
      autoGenerateNodes: true,
      description: `Auto-generated workflow from selected files`,
      nodeTypes: selectedForWorkflow.flatMap(
        file => codeAnalysis[file.path]?.suggestedNodeTypes || []
      ),
    }

    onCreateWorkflow(workflowConfig)
  }

  const renderFileTree = (items, level = 0) => {
    return items.map(item => (
      <div key={item.path} style={{ paddingLeft: `${level * 16}px` }}>
        <div
          className={`group flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm transition-colors
            ${
              selectedFile?.path === item.path
                ? 'bg-blue-600/20 text-blue-300'
                : 'text-gray-300 hover:bg-gray-800/50'
            }`}
          onClick={() => (item.type === 'file' ? handleFileSelect(item) : toggleFolder(item.path))}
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
            <>
              <div className="w-4" />
              <FileCode className="h-4 w-4 text-gray-400" />
            </>
          )}
          <span className="flex-1">{item.name}</span>

          {/* Workflow integration indicators */}
          {integrationMode && item.type === 'file' && codeAnalysis[item.path] && (
            <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              {codeAnalysis[item.path].canBeAgent && (
                <Bot className="h-3 w-3 text-purple-400" title="Can be converted to agent" />
              )}
              {codeAnalysis[item.path].canBeWorkflow && (
                <Workflow className="h-3 w-3 text-green-400" title="Can be part of workflow" />
              )}
            </div>
          )}
        </div>

        {item.type === 'folder' && expandedFolders.has(item.path) && item.children && (
          <div>{renderFileTree(item.children, level + 1)}</div>
        )}
      </div>
    ))
  }

  const toggleFolder = path => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev)
      if (newSet.has(path)) {
        newSet.delete(path)
      } else {
        newSet.add(path)
      }
      return newSet
    })
  }

  const renderAIPanel = () => (
    <div className="space-y-4 p-4">
      <div className="mb-4 flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-purple-400" />
        <h3 className="text-sm font-semibold text-white">AI Refactoring</h3>
      </div>

      {/* Refactoring Options */}
      <div className="space-y-2">
        {Object.entries(refactoringOptions).map(([key, value]) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={value}
              onChange={e =>
                setRefactoringOptions(prev => ({
                  ...prev,
                  [key]: e.target.checked,
                }))
              }
              className="rounded border-gray-600 bg-gray-800 text-blue-600"
            />
            <span className="capitalize text-gray-300">
              {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
            </span>
          </label>
        ))}
      </div>

      <button
        onClick={handleAIRefactoring}
        disabled={!selectedFile || aiRefactoringMode}
        className="w-full rounded-lg bg-purple-600 px-3 py-2 text-sm text-white transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-gray-700"
      >
        {aiRefactoringMode ? (
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Refactoring...
          </div>
        ) : (
          'Apply AI Refactoring'
        )}
      </button>

      {/* AI Suggestions */}
      {aiSuggestions.length > 0 && (
        <div className="mt-4 rounded-lg border border-green-500/30 bg-green-900/20 p-3">
          <h4 className="mb-2 text-sm font-medium text-green-300">AI Suggestions Applied:</h4>
          <ul className="space-y-1 text-xs text-green-200">
            {aiSuggestions.map((suggestion, index) => (
              <li key={index} className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-green-400" />
                {suggestion}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )

  const renderWorkflowPanel = () => (
    <div className="space-y-4 p-4">
      <div className="mb-4 flex items-center gap-2">
        <Workflow className="h-5 w-5 text-green-400" />
        <h3 className="text-sm font-semibold text-white">Workflow Integration</h3>
      </div>

      {/* Create Agent Button */}
      {selectedFile && codeAnalysis[selectedFile.path]?.canBeAgent && (
        <button
          onClick={createAgentFromFile}
          className="flex w-full items-center gap-2 rounded-lg bg-purple-600 px-3 py-2 text-sm text-white transition-colors hover:bg-purple-700"
        >
          <Bot className="h-4 w-4" />
          Create Agent from File
        </button>
      )}

      {/* Create Workflow Button */}
      {selectedForWorkflow.length > 0 && (
        <button
          onClick={createWorkflowFromFiles}
          className="flex w-full items-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-sm text-white transition-colors hover:bg-green-700"
        >
          <Workflow className="h-4 w-4" />
          Create Workflow ({selectedForWorkflow.length} files)
        </button>
      )}

      {/* Code Analysis Results */}
      {selectedFile && codeAnalysis[selectedFile.path] && (
        <div className="rounded-lg border border-blue-500/30 bg-blue-900/20 p-3">
          <h4 className="mb-2 text-sm font-medium text-blue-300">Analysis Results:</h4>
          <div className="space-y-1 text-xs text-blue-200">
            {codeAnalysis[selectedFile.path].suggestedNodeTypes.map((nodeType, index) => (
              <div key={index} className="flex items-center gap-2">
                <Package className="h-3 w-3" />
                Suggested: {nodeType}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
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

      {/* Main Content */}
      <div className="flex h-full">
        {activeSection === 'files' ? (
          // File Explorer Section
          <div className="flex h-full w-full bg-dark-900 text-white">
      {/* Left Panel */}
      <div
        className="border-r border-dark-600 bg-dark-800"
        style={{ width: `${leftPanelWidth}px` }}
      >
        {/* Panel Tabs */}
        <div className="flex border-b border-dark-600">
          {[
            { id: 'files', name: 'Files', icon: Folder },
            { id: 'search', name: 'Search', icon: Search },
            { id: 'ai', name: 'AI', icon: Sparkles },
            { id: 'workflows', name: 'Workflows', icon: Workflow },
          ].map(tab => {
            const IconComponent = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActivePanel(tab.id)}
                className={`flex flex-1 items-center justify-center gap-1 px-3 py-2 text-xs transition-colors
                  ${
                    activePanel === tab.id
                      ? 'border-b-2 border-blue-500 bg-blue-600/20 text-blue-300'
                      : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
                  }`}
              >
                <IconComponent className="h-3 w-3" />
                <span className="hidden lg:inline">{tab.name}</span>
              </button>
            )
          })}
        </div>

        {/* Panel Content */}
        <div className="h-full overflow-y-auto">
          {activePanel === 'files' && (
            <div className="p-2">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                </div>
              ) : (
                renderFileTree(fileTree)
              )}
            </div>
          )}

          {activePanel === 'ai' && renderAIPanel()}
          {activePanel === 'workflows' && renderWorkflowPanel()}

          {activePanel === 'search' && (
            <div className="p-4">
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700 px-3 py-2 text-sm text-white placeholder-gray-400"
              />
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col">
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-dark-600 bg-dark-800/50 p-3">
          <div className="flex items-center gap-3">
            {selectedFile && (
              <>
                <FileCode className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-300">{selectedFile.name}</span>
                {isModified && (
                  <div className="h-2 w-2 rounded-full bg-yellow-400" title="Modified" />
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSplitView(!splitView)}
              className="rounded p-1.5 text-gray-400 transition-colors hover:bg-dark-700 hover:text-gray-200"
              title="Toggle Split View"
            >
              <Split className="h-4 w-4" />
            </button>

            <button
              onClick={() => setTerminalVisible(!terminalVisible)}
              className="rounded p-1.5 text-gray-400 transition-colors hover:bg-dark-700 hover:text-gray-200"
              title="Toggle Terminal"
            >
              <Terminal className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Editor Area */}
        <div className="flex flex-1">
          <div className={splitView ? 'w-1/2 border-r border-dark-600' : 'w-full'}>
            {selectedFile ? (
              <textarea
                ref={editorRef}
                value={fileContent}
                onChange={e => {
                  setFileContent(e.target.value)
                  setIsModified(e.target.value !== originalContent)
                }}
                className="h-full w-full resize-none border-none bg-dark-900 p-4 font-mono text-sm text-gray-200 outline-none"
                placeholder="Select a file to edit..."
                spellCheck={false}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-gray-500">
                <div className="text-center">
                  <FileCode className="mx-auto mb-4 h-12 w-12 opacity-50" />
                  <p className="text-lg">Enhanced File System SDK Pro</p>
                  <p className="text-sm">Select a file to start editing or create workflows</p>
                </div>
              </div>
            )}
          </div>

          {splitView && (
            <div className="bg-dark-850 w-1/2 p-4">
              <div className="text-sm text-gray-400">Split view content area</div>
            </div>
          )}
        </div>

        {/* Terminal */}
        {terminalVisible && (
          <div className="h-48 border-t border-dark-600 bg-black font-mono text-sm text-green-400">
            <div className="flex h-full flex-col">
              <div className="flex-1 overflow-y-auto p-4">
                {terminalOutput.map((line, index) => (
                  <div key={index}>{line}</div>
                ))}
              </div>
              <div className="flex items-center gap-2 border-t border-dark-600 p-2">
                <span className="text-green-500">$</span>
                <input
                  type="text"
                  value={currentCommand}
                  onChange={e => setCurrentCommand(e.target.value)}
                  className="flex-1 border-none bg-transparent text-green-400 outline-none"
                  placeholder="Enter command..."
                />
              </div>
            </div>
          </div>
          </div>
        ) : activeSection === 'refactor' ? (
          // AI Refactoring Section
          <div className="flex h-full w-full flex-col">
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
                      onClick={() => setRefactoringSession({ id: Date.now(), status: 'active' })}
                      className="flex items-center space-x-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 text-white transition-all hover:from-purple-700 hover:to-pink-700"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Refactoring</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setRefactoringSession(null)}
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
                    <span className="text-gray-300">Phase: {currentPhase || 'Initializing'}</span>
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
            <div className="flex-1 p-4">
              <div className="rounded-lg border border-dark-600 bg-dark-800/50 p-6 text-center">
                <Zap className="mx-auto h-16 w-16 text-purple-400" />
                <h3 className="mt-4 text-xl font-semibold text-white">AI Refactoring Engine</h3>
                <p className="mt-2 text-gray-400">
                  Analyze your codebase with AI-powered refactoring suggestions
                </p>
                {!refactoringSession && (
                  <button
                    onClick={() => setRefactoringSession({ id: Date.now(), status: 'active' })}
                    className="mt-4 rounded-lg bg-purple-600 px-6 py-2 text-white transition-colors hover:bg-purple-700"
                  >
                    Start Analysis
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : activeSection === 'agents' ? (
          // Agent Builder Section
          <div className="flex h-full w-full flex-col">
            <div className="flex-1 p-6">
              <div className="rounded-lg border border-dark-600 bg-dark-800/50 p-6 text-center">
                <Bot className="mx-auto h-16 w-16 text-green-400" />
                <h3 className="mt-4 text-xl font-semibold text-white">Agent Builder</h3>
                <p className="mt-2 text-gray-400">
                  Create intelligent agents from your code files
                </p>
                <button
                  onClick={() => onCreateAgent?.({ name: 'New Agent', type: 'code-analysis' })}
                  className="mt-4 rounded-lg bg-green-600 px-6 py-2 text-white transition-colors hover:bg-green-700"
                >
                  Create Agent
                </button>
              </div>
            </div>
          </div>
        ) : activeSection === 'workflows' ? (
          // Workflow Builder Section
          <div className="flex h-full w-full flex-col">
            <div className="flex-1 p-6">
              <div className="rounded-lg border border-dark-600 bg-dark-800/50 p-6 text-center">
                <Workflow className="mx-auto h-16 w-16 text-orange-400" />
                <h3 className="mt-4 text-xl font-semibold text-white">Workflow Builder</h3>
                <p className="mt-2 text-gray-400">
                  Build automated workflows from selected files
                </p>
                <button
                  onClick={() => onCreateWorkflow?.({ name: 'New Workflow', files: selectedForWorkflow })}
                  className="mt-4 rounded-lg bg-orange-600 px-6 py-2 text-white transition-colors hover:bg-orange-700"
                >
                  Create Workflow
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default EnhancedFileSystemSDK
