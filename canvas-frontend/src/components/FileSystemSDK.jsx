import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import {
  Folder,
  File,
  FolderOpen,
  Save,
  RefreshCw,
  GitBranch,
  Search,
  FilePlus,
  FolderPlus,
  FileText,
  ChevronRight,
  ChevronDown,
  FileCode,
  Diff,
  Terminal,
  Code,
  GitCommit,
  GitMerge,
  GitPullRequest,
  Settings,
  Copy,
  Trash2,
  Edit3,
  Download,
  Upload,
  Maximize2,
  Minimize2,
  Split,
  RotateCcw,
  Play,
  Bug,
  Package,
  Layers,
  Database,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Star,
  BookOpen,
  History,
  Cpu,
  HardDrive,
  Network,
  Zap,
} from 'lucide-react'

const FileSystemSDK = ({
  workingDirectory = '/tmp/sdk_workspace',
  onCreateAgent,
  onCreateWorkflow,
  integrationMode = false,
}) => {
  // Основні стани файлової системи
  const [fileTree, setFileTree] = useState([])
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  const [isModified, setIsModified] = useState(false)
  const [diffView, setDiffView] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [expandedFolders, setExpandedFolders] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [gitStatus, setGitStatus] = useState([])

  // Розширені стани для складної функціональності
  const [terminalOutput, setTerminalOutput] = useState([])
  const [terminalHistory, setTerminalHistory] = useState([])
  const [currentTerminalCommand, setCurrentTerminalCommand] = useState('')
  const [terminalVisible, setTerminalVisible] = useState(false)
  const [splitViewMode, setSplitViewMode] = useState('single') // single, horizontal, vertical
  const [secondaryFile, setSecondaryFile] = useState(null)
  const [secondaryContent, setSecondaryContent] = useState('')
  const [debugMode, setDebugMode] = useState(false)
  const [breakpoints, setBreakpoints] = useState(new Set())
  const [watchVariables, setWatchVariables] = useState([])
  const [projectMetrics, setProjectMetrics] = useState({})
  const [codeAnalysis, setCodeAnalysis] = useState({})
  const [aiSuggestions, setAiSuggestions] = useState([])
  const [fileHistory, setFileHistory] = useState({})
  const [bookmarks, setBookmarks] = useState([])
  const [themes, setThemes] = useState(['dark', 'light', 'monokai', 'solarized'])
  const [currentTheme, setCurrentTheme] = useState('dark')
  const [editorSettings, setEditorSettings] = useState({
    fontSize: 14,
    tabSize: 2,
    wordWrap: true,
    lineNumbers: true,
    minimap: true,
    autoSave: true,
    syntaxHighlighting: true,
    autoComplete: true,
  })
  const [activePlugins, setActivePlugins] = useState([])
  const [systemResources, setSystemResources] = useState({})
  const [networkStatus, setNetworkStatus] = useState('connected')
  const [securityPermissions, setSecurityPermissions] = useState({})
  const [collaborators, setCollaborators] = useState([])
  const [liveShare, setLiveShare] = useState(false)
  const [versionControl, setVersionControl] = useState({
    currentBranch: 'main',
    commits: [],
    uncommittedChanges: [],
    remotes: [],
  })

  // Refs для складних операцій
  const editorRef = useRef(null)
  const terminalRef = useRef(null)
  const fileWatcherRef = useRef(null)
  const websocketRef = useRef(null)

  // Складні мемоізовані обчислення
  const fileTreeWithMetrics = useMemo(() => {
    return fileTree.map(node => ({
      ...node,
      metrics: projectMetrics[node.path] || {},
      analysis: codeAnalysis[node.path] || {},
      security: securityPermissions[node.path] || 'read',
    }))
  }, [fileTree, projectMetrics, codeAnalysis, securityPermissions])

  const collaborativeEditing = useMemo(() => {
    return liveShare && collaborators.length > 0
  }, [liveShare, collaborators])

  // Розширені callback функції
  const handleTerminalCommand = useCallback(
    async command => {
      setTerminalHistory(prev => [...prev, command])
      setCurrentTerminalCommand('')

      try {
        const response = await fetch('/api/v1/terminal/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            command,
            workingDirectory,
            environment: editorSettings,
          }),
        })
        const data = await response.json()

        if (data.success) {
          setTerminalOutput(prev => [
            ...prev,
            {
              command,
              output: data.output,
              timestamp: new Date(),
              exitCode: data.exitCode,
            },
          ])
        }
      } catch (error) {
        console.error('❌ Terminal command failed:', error)
        setTerminalOutput(prev => [
          ...prev,
          {
            command,
            output: `Error: ${error.message}`,
            timestamp: new Date(),
            exitCode: 1,
          },
        ])
      }
    },
    [workingDirectory, editorSettings]
  )

  const analyzeCodeComplexity = useCallback(async filePath => {
    try {
      const response = await fetch('/api/v1/analysis/complexity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filePath,
          analysisDepth: 'deep',
          includeMetrics: true,
          includeSuggestions: true,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setCodeAnalysis(prev => ({
          ...prev,
          [filePath]: data.analysis,
        }))

        if (data.suggestions) {
          setAiSuggestions(prev => [...prev, ...data.suggestions])
        }
      }
    } catch (error) {
      console.error('❌ Code analysis failed:', error)
    }
  }, [])

  const initializeWebSocket = useCallback(() => {
    if (websocketRef.current) {
      websocketRef.current.close()
    }

    const ws = new WebSocket(
      `ws://localhost:3001/ws?workspace=${encodeURIComponent(workingDirectory)}`
    )
    websocketRef.current = ws

    ws.onopen = () => {
      setNetworkStatus('connected')
      console.log('🔗 WebSocket connected for real-time collaboration')
    }

    ws.onmessage = event => {
      const message = JSON.parse(event.data)

      switch (message.type) {
        case 'file_changed':
          if (message.filePath !== selectedFile) {
            loadFile(message.filePath)
          }
          break
        case 'collaborator_joined':
          setCollaborators(prev => [...prev, message.collaborator])
          break
        case 'collaborator_left':
          setCollaborators(prev => prev.filter(c => c.id !== message.collaborator.id))
          break
        case 'live_edit':
          if (collaborativeEditing && message.filePath === selectedFile) {
            setFileContent(message.content)
          }
          break
        default:
          console.log('Unknown message type:', message.type)
      }
    }

    ws.onclose = () => {
      setNetworkStatus('disconnected')
      setTimeout(initializeWebSocket, 5000) // Reconnect after 5 seconds
    }

    ws.onerror = error => {
      console.error('❌ WebSocket error:', error)
      setNetworkStatus('error')
    }
  }, [workingDirectory, selectedFile, collaborativeEditing])

  const monitorSystemResources = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/system/resources')
      const data = await response.json()

      if (data.success) {
        setSystemResources(data.resources)
      }
    } catch (error) {
      console.error('❌ Failed to monitor system resources:', error)
    }
  }, [])

  const startFileWatcher = useCallback(() => {
    if (fileWatcherRef.current) {
      clearInterval(fileWatcherRef.current)
    }

    fileWatcherRef.current = setInterval(async () => {
      if (selectedFile && editorSettings.autoSave && isModified) {
        await saveFile()
      }

      await loadGitStatus()
      await monitorSystemResources()
    }, 2000)
  }, [selectedFile, editorSettings.autoSave, isModified])

  const generateProjectMetrics = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/analysis/project-metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingDirectory,
          includeComplexity: true,
          includeDependencies: true,
          includeTestCoverage: true,
          includeSecurityScan: true,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setProjectMetrics(data.metrics)
      }
    } catch (error) {
      console.error('❌ Project metrics generation failed:', error)
    }
  }, [workingDirectory])

  // Завантаження файлової структури
  const loadFileTree = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/v1/filesystem/tree', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: workingDirectory,
          includeHidden: editorSettings.showHiddenFiles,
          includeMetrics: true,
          includeGitStatus: true,
        }),
      })
      const data = await response.json()
      if (data.success) {
        setFileTree(data.data)
        await generateProjectMetrics()
      }
    } catch (error) {
      console.error('❌ Failed to load file tree:', error)
    } finally {
      setLoading(false)
    }
  }, [workingDirectory, editorSettings.showHiddenFiles])

  // Завантаження файлу з розширеними можливостями
  const loadFile = useCallback(
    async filePath => {
      try {
        setLoading(true)

        // Зберігаємо історію відкритих файлів
        setFileHistory(prev => ({
          ...prev,
          [filePath]: {
            lastOpened: new Date(),
            openCount: (prev[filePath]?.openCount || 0) + 1,
          },
        }))

        const response = await fetch('/api/v1/filesystem/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filePath,
            includeMetadata: true,
            includeEncoding: true,
            includeSyntaxTree: true,
          }),
        })
        const data = await response.json()

        if (data.success) {
          setFileContent(data.content)
          setOriginalContent(data.content)
          setSelectedFile(filePath)
          setIsModified(false)
          setDiffView(false)

          // Аналізуємо код автоматично
          if (editorSettings.autoAnalyze) {
            await analyzeCodeComplexity(filePath)
          }

          // Завантажуємо AI пропозиції
          if (editorSettings.aiAssistance) {
            await generateAiSuggestions(filePath, data.content)
          }
        }
      } catch (error) {
        console.error('❌ Failed to load file:', error)
      } finally {
        setLoading(false)
      }
    },
    [editorSettings.autoAnalyze, editorSettings.aiAssistance]
  )

  // Збереження файлу з розширеними можливостями
  const saveFile = useCallback(async () => {
    if (!selectedFile) return

    try {
      setLoading(true)

      const response = await fetch('/api/v1/filesystem/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filePath: selectedFile,
          content: fileContent,
          createBackup: editorSettings.createBackups,
          formatCode: editorSettings.autoFormat,
          validateSyntax: editorSettings.syntaxValidation,
          collaborativeMode: collaborativeEditing,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setOriginalContent(fileContent)
        setIsModified(false)

        // Оновлюємо git статус та метрики
        await Promise.all([
          loadGitStatus(),
          generateProjectMetrics(),
          analyzeCodeComplexity(selectedFile),
        ])

        // Відправляємо зміни через WebSocket для співпраці
        if (collaborativeEditing && websocketRef.current) {
          websocketRef.current.send(
            JSON.stringify({
              type: 'file_saved',
              filePath: selectedFile,
              content: fileContent,
              author: 'current_user',
            })
          )
        }
      }
    } catch (error) {
      console.error('❌ Failed to save file:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedFile, fileContent, editorSettings, collaborativeEditing])

  // Git операції з розширеним функціоналом
  const loadGitStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/git/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingDirectory,
          includeBranches: true,
          includeRemotes: true,
          includeCommitHistory: true,
          includeUntracked: true,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setGitStatus(data.status)
        setVersionControl({
          currentBranch: data.currentBranch,
          commits: data.commits || [],
          uncommittedChanges: data.uncommittedChanges || [],
          remotes: data.remotes || [],
        })
      }
    } catch (error) {
      console.error('❌ Failed to load git status:', error)
    }
  }, [workingDirectory])

  // Генерація AI пропозицій
  const generateAiSuggestions = useCallback(
    async (filePath, content) => {
      try {
        const response = await fetch('/api/v1/ai/suggestions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filePath,
            content,
            context: {
              projectMetrics: projectMetrics[filePath],
              codeAnalysis: codeAnalysis[filePath],
              editorSettings,
            },
          }),
        })
        const data = await response.json()

        if (data.success) {
          setAiSuggestions(prev => [
            ...prev.filter(s => s.filePath !== filePath),
            ...data.suggestions.map(s => ({ ...s, filePath })),
          ])
        }
      } catch (error) {
        console.error('❌ Failed to generate AI suggestions:', error)
      }
    },
    [projectMetrics, codeAnalysis, editorSettings]
  )

  // Diff генерація
  const generateDiff = () => {
    if (!selectedFile || originalContent === fileContent) return []

    const original = originalContent.split('\n')
    const modified = fileContent.split('\n')
    const diff = []

    let i = 0,
      j = 0
    while (i < original.length || j < modified.length) {
      if (i >= original.length) {
        diff.push({ type: 'added', line: j + 1, content: modified[j] })
        j++
      } else if (j >= modified.length) {
        diff.push({ type: 'removed', line: i + 1, content: original[i] })
        i++
      } else if (original[i] === modified[j]) {
        diff.push({ type: 'unchanged', line: i + 1, content: original[i] })
        i++
        j++
      } else {
        diff.push({ type: 'removed', line: i + 1, content: original[i] })
        diff.push({ type: 'added', line: j + 1, content: modified[j] })
        i++
        j++
      }
    }

    return diff
  }

  // Пошук у файлах
  const searchInFiles = async query => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    try {
      const response = await fetch('/api/v1/filesystem/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingDirectory,
          query,
          includeContent: true,
        }),
      })
      const data = await response.json()
      if (data.success) {
        setSearchResults(data.results)
      }
    } catch (error) {
      console.error('❌ Search failed:', error)
    }
  }

  // Ініціалізація системи
  useEffect(() => {
    const initialize = async () => {
      await Promise.all([loadFileTree(), loadGitStatus(), monitorSystemResources()])

      initializeWebSocket()
      startFileWatcher()
    }

    initialize()

    // Cleanup
    return () => {
      if (fileWatcherRef.current) {
        clearInterval(fileWatcherRef.current)
      }
      if (websocketRef.current) {
        websocketRef.current.close()
      }
    }
  }, [workingDirectory])

  // Відслідковування змін для автозбереження
  useEffect(() => {
    setIsModified(originalContent !== fileContent)

    if (collaborativeEditing && websocketRef.current && originalContent !== fileContent) {
      const debounceTimer = setTimeout(() => {
        websocketRef.current.send(
          JSON.stringify({
            type: 'live_edit',
            filePath: selectedFile,
            content: fileContent,
            author: 'current_user',
          })
        )
      }, 1000)

      return () => clearTimeout(debounceTimer)
    }
  }, [fileContent, originalContent, collaborativeEditing, selectedFile])

  const renderFileTree = (nodes, level = 0) => {
    return nodes.map(node => {
      const nodeMetrics = projectMetrics[node.path] || {}
      const nodeAnalysis = codeAnalysis[node.path] || {}
      const hasAiSuggestions = aiSuggestions.some(s => s.filePath === node.path)
      const isBookmarked = bookmarks.some(b => b.path === node.path)
      const hasBreakpoints = breakpoints.has(node.path)
      const gitFileStatus = gitStatus.find(s => s.file === node.path)

      return (
        <div key={node.path} style={{ marginLeft: level * 16 }}>
          <div
            className={`group flex cursor-pointer items-center px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-700 ${
              selectedFile === node.path ? 'bg-blue-100 dark:bg-blue-900' : ''
            } ${debugMode && hasBreakpoints ? 'border-l-4 border-red-500' : ''}`}
            onClick={() => {
              if (node.type === 'file') {
                if (splitViewMode !== 'single' && selectedFile) {
                  setSecondaryFile(node.path)
                  loadFile(node.path).then(content => setSecondaryContent(content))
                } else {
                  loadFile(node.path)
                }
              } else {
                const newExpanded = new Set(expandedFolders)
                if (newExpanded.has(node.path)) {
                  newExpanded.delete(node.path)
                } else {
                  newExpanded.add(node.path)
                }
                setExpandedFolders(newExpanded)
              }
            }}
            onContextMenu={e => {
              e.preventDefault()
              // Context menu for advanced operations
            }}
          >
            {/* Expand/Collapse indicator */}
            {node.type === 'directory' && (
              <div className="mr-1">
                {expandedFolders.has(node.path) ? (
                  <ChevronDown size={12} />
                ) : (
                  <ChevronRight size={12} />
                )}
              </div>
            )}

            {/* File/Folder icon with status indicators */}
            <div className="flex items-center">
              {node.type === 'directory' ? (
                expandedFolders.has(node.path) ? (
                  <FolderOpen size={16} className="mr-2 text-blue-500" />
                ) : (
                  <Folder size={16} className="mr-2 text-blue-500" />
                )
              ) : (
                <div className="relative mr-2">
                  <File size={16} className="text-gray-500" />
                  {debugMode && hasBreakpoints && (
                    <div className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500"></div>
                  )}
                  {nodeAnalysis.hasIssues && (
                    <div className="absolute -right-1 top-2 h-2 w-2 rounded-full bg-yellow-500"></div>
                  )}
                </div>
              )}

              {/* File name with complexity indicator */}
              <span className={`text-sm ${nodeMetrics.complexity > 10 ? 'text-orange-500' : ''}`}>
                {node.name}
              </span>

              {/* Status indicators */}
              <div className="ml-auto flex items-center space-x-1 opacity-0 group-hover:opacity-100">
                {isBookmarked && <Star size={10} className="text-yellow-500" />}
                {hasAiSuggestions && <Zap size={10} className="text-purple-500" />}
                {nodeMetrics.testCoverage && (
                  <div
                    className={`h-2 w-8 rounded-full ${
                      nodeMetrics.testCoverage > 80
                        ? 'bg-green-500'
                        : nodeMetrics.testCoverage > 50
                          ? 'bg-yellow-500'
                          : 'bg-red-500'
                    }`}
                    title={`Test coverage: ${nodeMetrics.testCoverage}%`}
                  ></div>
                )}
                {nodeAnalysis.securityIssues && <Lock size={10} className="text-red-500" />}
                {collaborativeEditing && nodeMetrics.editedBy && (
                  <div className="h-2 w-2 rounded-full bg-green-400" title="Being edited"></div>
                )}

                {/* Git status */}
                {gitFileStatus && (
                  <div
                    className={`h-2 w-2 rounded-full ${
                      gitFileStatus.status === 'modified'
                        ? 'bg-orange-500'
                        : gitFileStatus.status === 'added'
                          ? 'bg-green-500'
                          : gitFileStatus.status === 'deleted'
                            ? 'bg-red-500'
                            : gitFileStatus.status === 'untracked'
                              ? 'bg-blue-500'
                              : 'bg-gray-500'
                    }`}
                    title={gitFileStatus.status}
                  ></div>
                )}

                {/* Action buttons */}
                <div className="flex space-x-1">
                  <button
                    onClick={e => {
                      e.stopPropagation()
                      setBookmarks(prev =>
                        isBookmarked
                          ? prev.filter(b => b.path !== node.path)
                          : [...prev, { path: node.path, name: node.name, timestamp: new Date() }]
                      )
                    }}
                    className="rounded p-1 hover:bg-gray-200 dark:hover:bg-gray-600"
                    title={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
                  >
                    <Star size={8} className={isBookmarked ? 'text-yellow-500' : 'text-gray-400'} />
                  </button>

                  {debugMode && node.type === 'file' && (
                    <button
                      onClick={e => {
                        e.stopPropagation()
                        const newBreakpoints = new Set(breakpoints)
                        if (newBreakpoints.has(node.path)) {
                          newBreakpoints.delete(node.path)
                        } else {
                          newBreakpoints.add(node.path)
                        }
                        setBreakpoints(newBreakpoints)
                      }}
                      className="rounded p-1 hover:bg-gray-200 dark:hover:bg-gray-600"
                      title="Toggle breakpoint"
                    >
                      <Bug size={8} className={hasBreakpoints ? 'text-red-500' : 'text-gray-400'} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Nested files/folders */}
          {node.type === 'directory' &&
            expandedFolders.has(node.path) &&
            node.children &&
            renderFileTree(node.children, level + 1)}
        </div>
      )
    })
  }

  const renderDiff = () => {
    const diff = generateDiff()
    const aiDiffAnalysis = aiSuggestions.find(
      s => s.type === 'diff_analysis' && s.filePath === selectedFile
    )

    return (
      <div className="h-full overflow-y-auto">
        {/* AI Diff Analysis Header */}
        {aiDiffAnalysis && (
          <div className="border-b border-gray-200 bg-purple-50 p-4 dark:border-gray-700 dark:bg-purple-900">
            <div className="flex items-start">
              <Zap size={16} className="mr-2 mt-1 text-purple-500" />
              <div>
                <h4 className="text-sm font-semibold text-purple-800 dark:text-purple-200">
                  AI Diff Analysis
                </h4>
                <p className="mt-1 text-xs text-purple-600 dark:text-purple-300">
                  {aiDiffAnalysis.description}
                </p>
                {aiDiffAnalysis.suggestions && (
                  <div className="mt-2 space-y-1">
                    {aiDiffAnalysis.suggestions.map((suggestion, idx) => (
                      <div key={idx} className="text-xs text-purple-600 dark:text-purple-300">
                        • {suggestion}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Diff Display */}
        <div className="font-mono text-xs">
          {diff.map((line, index) => {
            const lineMetrics = projectMetrics[selectedFile]?.lines?.[line.line] || {}
            const hasComplexity = lineMetrics.complexity > 5
            const hasSecurity = lineMetrics.securityFlag

            return (
              <div
                key={index}
                className={`group relative px-2 py-1 ${
                  line.type === 'added'
                    ? 'bg-green-100 dark:bg-green-900'
                    : line.type === 'removed'
                      ? 'bg-red-100 dark:bg-red-900'
                      : 'bg-gray-50 dark:bg-gray-800'
                } ${hasComplexity ? 'border-l-2 border-orange-400' : ''} 
                  ${hasSecurity ? 'border-r-2 border-red-400' : ''}`}
                onMouseEnter={() => {
                  if (editorSettings.showLineMetrics) {
                    // Show line metrics tooltip
                  }
                }}
              >
                {/* Line number with advanced indicators */}
                <div className="flex items-center">
                  <span className="mr-4 w-12 text-right text-gray-400">
                    {line.line}
                    {debugMode && breakpoints.has(`${selectedFile}:${line.line}`) && (
                      <div className="absolute left-0 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-red-500"></div>
                    )}
                  </span>

                  {/* Diff indicator */}
                  <span className="mr-2 w-4 text-center">
                    {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                  </span>

                  {/* Code content with syntax highlighting simulation */}
                  <span
                    className={`flex-1 ${
                      line.type === 'added'
                        ? 'text-green-700 dark:text-green-300'
                        : line.type === 'removed'
                          ? 'text-red-700 dark:text-red-300'
                          : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {editorSettings.syntaxHighlighting ? (
                      <SyntaxHighlightedCode
                        content={line.content}
                        language={getFileLanguage(selectedFile)}
                      />
                    ) : (
                      line.content
                    )}
                  </span>

                  {/* Line metrics and indicators */}
                  <div className="ml-2 flex items-center space-x-1 opacity-0 group-hover:opacity-100">
                    {hasComplexity && (
                      <div
                        className="rounded bg-orange-500 px-1 py-0.5 text-xs text-white"
                        title={`Complexity: ${lineMetrics.complexity}`}
                      >
                        C{lineMetrics.complexity}
                      </div>
                    )}
                    {hasSecurity && (
                      <Lock size={10} className="text-red-500" title="Security concern" />
                    )}
                    {lineMetrics.coverage && (
                      <div
                        className={`h-1 w-4 rounded ${
                          lineMetrics.coverage > 0 ? 'bg-green-500' : 'bg-red-500'
                        }`}
                        title={`Test coverage: ${lineMetrics.coverage > 0 ? 'Covered' : 'Not covered'}`}
                      ></div>
                    )}
                  </div>
                </div>

                {/* AI suggestions for this line */}
                {aiSuggestions.some(s => s.filePath === selectedFile && s.line === line.line) && (
                  <div className="ml-16 mt-1 rounded bg-purple-100 p-2 text-xs dark:bg-purple-900">
                    <div className="flex items-start">
                      <Zap size={12} className="mr-1 mt-0.5 text-purple-500" />
                      <div>
                        {aiSuggestions
                          .filter(s => s.filePath === selectedFile && s.line === line.line)
                          .map((suggestion, idx) => (
                            <div key={idx} className="text-purple-700 dark:text-purple-300">
                              {suggestion.message}
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Diff summary with metrics */}
        <div className="border-t border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="grid grid-cols-4 gap-4 text-xs">
            <div>
              <span className="font-semibold text-green-600">
                +{diff.filter(l => l.type === 'added').length}
              </span>
              <span className="ml-1 text-gray-500">additions</span>
            </div>
            <div>
              <span className="font-semibold text-red-600">
                -{diff.filter(l => l.type === 'removed').length}
              </span>
              <span className="ml-1 text-gray-500">deletions</span>
            </div>
            <div>
              <span className="font-semibold text-blue-600">
                {diff.filter(l => l.type === 'unchanged').length}
              </span>
              <span className="ml-1 text-gray-500">unchanged</span>
            </div>
            <div>
              <span className="font-semibold text-purple-600">
                {aiSuggestions.filter(s => s.filePath === selectedFile).length}
              </span>
              <span className="ml-1 text-gray-500">AI suggestions</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Helper function for syntax highlighting
  const SyntaxHighlightedCode = ({ content, language }) => {
    // Simplified syntax highlighting - in real implementation, use proper syntax highlighter
    return <span className="syntax-highlighted">{content}</span>
  }

  // Helper function to get file language
  const getFileLanguage = filePath => {
    const ext = filePath.split('.').pop()
    const languageMap = {
      js: 'javascript',
      jsx: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      py: 'python',
      java: 'java',
      cpp: 'cpp',
      c: 'c',
      html: 'html',
      css: 'css',
      scss: 'scss',
      json: 'json',
      md: 'markdown',
    }
    return languageMap[ext] || 'text'
  }

  return (
    <div className={`flex h-full ${currentTheme === 'dark' ? 'dark' : ''}`}>
      {/* Advanced Sidebar с файловим деревом та додатковими панелями */}
      <div className="flex w-96 flex-col border-r border-gray-200 dark:border-gray-700">
        {/* Multi-tab sidebar header */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex">
            <button className="flex-1 border-b-2 border-blue-500 bg-blue-50 px-3 py-2 text-xs font-medium dark:bg-blue-900">
              <Folder size={14} className="mr-1 inline" />
              Файли
            </button>
            <button
              className="flex-1 px-3 py-2 text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-700"
              onClick={() => setDebugMode(!debugMode)}
            >
              <Bug size={14} className={`mr-1 inline ${debugMode ? 'text-red-500' : ''}`} />
              Debug
            </button>
            <button className="flex-1 px-3 py-2 text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-700">
              <GitBranch size={14} className="mr-1 inline" />
              Git
            </button>
            <button
              className="flex-1 px-3 py-2 text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-700"
              onClick={() => setTerminalVisible(!terminalVisible)}
            >
              <Terminal size={14} className="mr-1 inline" />
              Terminal
            </button>
          </div>
        </div>

        {/* Панель інструментів */}
        <div className="border-b border-gray-200 p-3 dark:border-gray-700">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Файлова Система SDK Pro</h3>
            <div className="flex gap-1">
              <button
                onClick={loadFileTree}
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Оновити дерево файлів"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
              <button
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Новий файл"
              >
                <FilePlus size={14} />
              </button>
              <button
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Нова папка"
              >
                <FolderPlus size={14} />
              </button>
              <button
                onClick={() =>
                  setSplitViewMode(
                    splitViewMode === 'single'
                      ? 'vertical'
                      : splitViewMode === 'vertical'
                        ? 'horizontal'
                        : 'single'
                  )
                }
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Розділити вікно"
              >
                <Split size={14} />
              </button>
              <button
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Налаштування"
              >
                <Settings size={14} />
              </button>
            </div>
          </div>

          {/* System Resources Monitor */}
          {systemResources && Object.keys(systemResources).length > 0 && (
            <div className="mb-2 grid grid-cols-3 gap-2 text-xs">
              <div className="flex items-center">
                <Cpu size={12} className="mr-1" />
                <span>
                  {systemResources.cpu && typeof systemResources.cpu === 'number'
                    ? systemResources.cpu.toFixed(1)
                    : '0.0'}
                  %
                </span>
              </div>
              <div className="flex items-center">
                <HardDrive size={12} className="mr-1" />
                <span>
                  {systemResources.memory && typeof systemResources.memory === 'number'
                    ? systemResources.memory.toFixed(1)
                    : '0.0'}
                  %
                </span>
              </div>
              <div className="flex items-center">
                <Network
                  size={12}
                  className={`mr-1 ${networkStatus === 'connected' ? 'text-green-500' : 'text-red-500'}`}
                />
                <span>{networkStatus}</span>
              </div>
            </div>
          )}

          {/* Advanced Search */}
          <div className="relative">
            <Search size={14} className="absolute left-2 top-2 text-gray-400" />
            <input
              type="text"
              placeholder="Розумний пошук (Regex, AI, Git)..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                searchInFiles(e.target.value)
              }}
              className="w-full rounded-md border border-gray-300 bg-white py-1 pl-8 pr-3 text-xs dark:border-gray-600 dark:bg-gray-800"
            />
            {searchQuery && (
              <div className="absolute right-2 top-2 flex gap-1">
                <button className="text-xs text-blue-500" title="Regex search">
                  .*
                </button>
                <button className="text-xs text-purple-500" title="AI semantic search">
                  AI
                </button>
                <button className="text-xs text-orange-500" title="Git history search">
                  Git
                </button>
              </div>
            )}
          </div>

          {/* Quick filters */}
          <div className="mt-2 flex flex-wrap gap-1">
            <button className="rounded bg-blue-100 px-2 py-1 text-xs dark:bg-blue-900">
              Modified
            </button>
            <button className="rounded bg-green-100 px-2 py-1 text-xs dark:bg-green-900">
              Staged
            </button>
            <button className="rounded bg-purple-100 px-2 py-1 text-xs dark:bg-purple-900">
              AI
            </button>
            <button className="rounded bg-orange-100 px-2 py-1 text-xs dark:bg-orange-900">
              Complex
            </button>
          </div>
        </div>

        {/* File Tree با متریکها */}
        <div className="flex-1 overflow-y-auto">
          {searchQuery && searchResults.length > 0 ? (
            <div className="p-2">
              <h4 className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400">
                نتایج جستجو ({searchResults.length})
                {searchQuery.includes('AI:') && <span className="ml-1 text-purple-500">🤖</span>}
              </h4>
              {searchResults.map((result, index) => (
                <div
                  key={index}
                  className="cursor-pointer rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => loadFile(result.file)}
                >
                  <div className="flex items-center text-xs">
                    <File size={14} className="mr-2 text-gray-500" />
                    <span>{result.file.split('/').pop()}</span>
                    {result.confidence && (
                      <div className="ml-auto text-purple-500">
                        {Math.round(result.confidence * 100)}%
                      </div>
                    )}
                  </div>
                  <div className="ml-6 truncate text-xs text-gray-500">
                    {result.matches[0]?.context}
                  </div>
                  {result.aiInsight && (
                    <div className="ml-6 mt-1 text-xs text-purple-600">🤖 {result.aiInsight}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-2">{renderFileTree(fileTree)}</div>
          )}
        </div>

        {/* Enhanced Git panel with advanced features */}
        <div className="border-t border-gray-200 p-2 dark:border-gray-700">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400">
              Git Control Center
            </h4>
            <div className="flex gap-1">
              <button
                onClick={loadGitStatus}
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Refresh Git status"
              >
                <GitBranch size={12} />
              </button>
              <button
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Commit"
              >
                <GitCommit size={12} />
              </button>
              <button
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Pull Request"
              >
                <GitPullRequest size={12} />
              </button>
              <button
                className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Merge"
              >
                <GitMerge size={12} />
              </button>
            </div>
          </div>

          {/* Branch info */}
          <div className="mb-2 text-xs">
            <span className="text-gray-500">Branch:</span>
            <span className="ml-1 font-medium">{versionControl.currentBranch}</span>
            {versionControl.remotes.length > 0 && (
              <span className="ml-2 text-green-500">↑{versionControl.remotes.length}</span>
            )}
          </div>

          {/* Git changes with enhanced info */}
          {gitStatus.length > 0 ? (
            <div className="max-h-32 space-y-1 overflow-y-auto">
              {gitStatus.map((item, index) => (
                <div key={index} className="flex items-center text-xs">
                  <div
                    className={`mr-2 h-2 w-2 rounded-full ${
                      item.status === 'modified'
                        ? 'bg-orange-500'
                        : item.status === 'added'
                          ? 'bg-green-500'
                          : item.status === 'deleted'
                            ? 'bg-red-500'
                            : item.status === 'untracked'
                              ? 'bg-blue-500'
                              : 'bg-gray-500'
                    }`}
                  ></div>
                  <span className="flex-1 truncate">{item.file.split('/').pop()}</span>
                  <span className="ml-1 text-gray-400">{item.status[0].toUpperCase()}</span>
                  {projectMetrics[item.file]?.complexity > 10 && (
                    <span className="ml-1 text-orange-500" title="High complexity">
                      ⚠
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-gray-500">Clean working directory</div>
          )}

          {/* AI Git insights */}
          {aiSuggestions.some(s => s.type === 'git_insight') && (
            <div className="mt-2 rounded bg-purple-50 p-2 dark:bg-purple-900">
              <div className="flex items-start text-xs">
                <Zap size={12} className="mr-1 mt-0.5 text-purple-500" />
                <div className="text-purple-700 dark:text-purple-300">
                  {aiSuggestions.find(s => s.type === 'git_insight')?.message}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bookmarks panel */}
        {bookmarks.length > 0 && (
          <div className="border-t border-gray-200 p-2 dark:border-gray-700">
            <h4 className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400">
              <Star size={12} className="mr-1 inline text-yellow-500" />
              Bookmarks
            </h4>
            <div className="max-h-24 space-y-1 overflow-y-auto">
              {bookmarks.map((bookmark, index) => (
                <div
                  key={index}
                  className="flex cursor-pointer items-center text-xs hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => loadFile(bookmark.path)}
                >
                  <Star size={10} className="mr-1 text-yellow-500" />
                  <span className="truncate">{bookmark.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Advanced Main Editor Area with Multi-panel Support */}
      <div className="flex flex-1 flex-col">
        {/* Multi-tab Editor Header */}
        {selectedFile && (
          <div className="border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between p-3">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <FileCode size={16} className="mr-2 text-blue-500" />
                  <span className="text-sm font-medium">{selectedFile.split('/').pop()}</span>
                  {isModified && <span className="ml-2 text-orange-500">●</span>}
                  {collaborativeEditing && (
                    <div className="ml-2 flex -space-x-1">
                      {collaborators.map((collaborator, idx) => (
                        <div
                          key={idx}
                          className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-green-500 text-xs text-white"
                          title={collaborator.name}
                        >
                          {collaborator.name[0]}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* File metrics */}
                {projectMetrics[selectedFile] && (
                  <div className="flex items-center space-x-3 text-xs text-gray-500">
                    <span>Lines: {projectMetrics[selectedFile].lines}</span>
                    <span>Size: {projectMetrics[selectedFile].size}</span>
                    <span
                      className={`${projectMetrics[selectedFile].complexity > 10 ? 'text-orange-500' : ''}`}
                    >
                      Complexity: {projectMetrics[selectedFile].complexity}
                    </span>
                    {projectMetrics[selectedFile].testCoverage && (
                      <span
                        className={`${
                          projectMetrics[selectedFile].testCoverage > 80
                            ? 'text-green-500'
                            : projectMetrics[selectedFile].testCoverage > 50
                              ? 'text-yellow-500'
                              : 'text-red-500'
                        }`}
                      >
                        Coverage: {projectMetrics[selectedFile].testCoverage}%
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Advanced Editor Controls */}
              <div className="flex items-center space-x-2">
                {/* View mode toggles */}
                <div className="flex rounded-md border border-gray-300 dark:border-gray-600">
                  <button
                    onClick={() => setDiffView(false)}
                    className={`px-3 py-1 text-xs ${
                      !diffView
                        ? 'bg-blue-500 text-white'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Code size={14} className="mr-1 inline" />
                    Code
                  </button>
                  <button
                    onClick={() => setDiffView(true)}
                    className={`px-3 py-1 text-xs ${
                      diffView
                        ? 'bg-blue-500 text-white'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Diff size={14} className="mr-1 inline" />
                    Diff
                  </button>
                </div>

                {/* Split view controls */}
                <div className="flex rounded-md border border-gray-300 dark:border-gray-600">
                  <button
                    onClick={() => setSplitViewMode('single')}
                    className={`px-2 py-1 text-xs ${
                      splitViewMode === 'single'
                        ? 'bg-gray-200 dark:bg-gray-600'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                    title="Single view"
                  >
                    <Maximize2 size={12} />
                  </button>
                  <button
                    onClick={() => setSplitViewMode('vertical')}
                    className={`px-2 py-1 text-xs ${
                      splitViewMode === 'vertical'
                        ? 'bg-gray-200 dark:bg-gray-600'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                    title="Vertical split"
                  >
                    <Split size={12} />
                  </button>
                  <button
                    onClick={() => setSplitViewMode('horizontal')}
                    className={`px-2 py-1 text-xs ${
                      splitViewMode === 'horizontal'
                        ? 'bg-gray-200 dark:bg-gray-600'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                    title="Horizontal split"
                  >
                    <Split size={12} className="rotate-90" />
                  </button>
                </div>

                {/* AI assistance toggle */}
                <button
                  onClick={() =>
                    setEditorSettings(prev => ({ ...prev, aiAssistance: !prev.aiAssistance }))
                  }
                  className={`rounded-md px-3 py-1 text-xs ${
                    editorSettings.aiAssistance
                      ? 'bg-purple-500 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600'
                  }`}
                >
                  <Zap size={14} className="mr-1 inline" />
                  AI
                </button>

                {/* Debug mode toggle */}
                <button
                  onClick={() => setDebugMode(!debugMode)}
                  className={`rounded-md px-3 py-1 text-xs ${
                    debugMode
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600'
                  }`}
                >
                  <Bug size={14} className="mr-1 inline" />
                  Debug
                </button>

                {/* Save button */}
                <button
                  onClick={saveFile}
                  disabled={!isModified}
                  className={`rounded-md px-3 py-1 text-xs ${
                    isModified
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : 'cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-700'
                  }`}
                >
                  <Save size={14} className="mr-1 inline" />
                  {editorSettings.autoSave ? 'Auto-Save' : 'Save'}
                </button>
              </div>
            </div>

            {/* AI Suggestions Bar */}
            {aiSuggestions.filter(s => s.filePath === selectedFile).length > 0 && (
              <div className="border-b border-gray-200 bg-purple-50 p-2 dark:border-gray-700 dark:bg-purple-900">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Zap size={14} className="mr-2 text-purple-500" />
                    <span className="text-xs font-medium text-purple-800 dark:text-purple-200">
                      {aiSuggestions.filter(s => s.filePath === selectedFile).length} AI Suggestions
                    </span>
                  </div>
                  <div className="flex space-x-1">
                    <button className="rounded bg-purple-200 px-2 py-1 text-xs text-purple-800 hover:bg-purple-300 dark:bg-purple-800 dark:text-purple-200">
                      Apply All
                    </button>
                    <button className="rounded bg-gray-200 px-2 py-1 text-xs text-gray-800 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-200">
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Editor Content Area */}
        <div
          className={`flex flex-1 overflow-hidden ${
            splitViewMode === 'horizontal' ? 'flex-col' : 'flex-row'
          }`}
        >
          {/* Primary Editor */}
          <div
            className={`flex flex-col ${
              splitViewMode === 'single'
                ? 'flex-1'
                : splitViewMode === 'vertical'
                  ? 'w-1/2 border-r border-gray-200 dark:border-gray-700'
                  : 'flex-1 border-b border-gray-200 dark:border-gray-700'
            }`}
          >
            {selectedFile ? (
              <div className="flex flex-1 overflow-hidden">
                {/* Line numbers and editor */}
                <div className="flex flex-1">
                  {/* Gutter with line numbers, breakpoints, and AI suggestions */}
                  {editorSettings.lineNumbers && (
                    <div className="flex w-16 flex-col border-r border-gray-200 bg-gray-50 text-xs dark:border-gray-700 dark:bg-gray-800">
                      {fileContent.split('\n').map((_, index) => {
                        const lineNumber = index + 1
                        const hasBreakpoint = breakpoints.has(`${selectedFile}:${lineNumber}`)
                        const hasAiSuggestion = aiSuggestions.some(
                          s => s.filePath === selectedFile && s.line === lineNumber
                        )

                        return (
                          <div
                            key={lineNumber}
                            className={`flex h-5 items-center justify-between px-2 hover:bg-gray-100 dark:hover:bg-gray-700 ${
                              hasBreakpoint ? 'bg-red-100 dark:bg-red-900' : ''
                            }`}
                            onClick={() => {
                              if (debugMode) {
                                const newBreakpoints = new Set(breakpoints)
                                const breakpointKey = `${selectedFile}:${lineNumber}`
                                if (newBreakpoints.has(breakpointKey)) {
                                  newBreakpoints.delete(breakpointKey)
                                } else {
                                  newBreakpoints.add(breakpointKey)
                                }
                                setBreakpoints(newBreakpoints)
                              }
                            }}
                          >
                            <span className="text-gray-400">{lineNumber}</span>
                            <div className="flex items-center space-x-1">
                              {hasBreakpoint && (
                                <div className="h-2 w-2 rounded-full bg-red-500"></div>
                              )}
                              {hasAiSuggestion && (
                                <div className="h-2 w-2 rounded-full bg-purple-500"></div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Main editor textarea */}
                  <div className="flex-1 overflow-hidden">
                    {diffView ? (
                      renderDiff()
                    ) : (
                      <textarea
                        ref={editorRef}
                        value={fileContent}
                        onChange={e => setFileContent(e.target.value)}
                        className={`h-full w-full resize-none border-none bg-white p-4 font-mono outline-none dark:bg-gray-900 dark:text-gray-100 ${
                          editorSettings.wordWrap ? '' : 'whitespace-nowrap'
                        }`}
                        style={{
                          fontSize: `${editorSettings.fontSize}px`,
                          tabSize: editorSettings.tabSize,
                        }}
                        spellCheck="false"
                        placeholder={selectedFile ? 'Start coding...' : 'Select a file to edit'}
                      />
                    )}
                  </div>
                </div>

                {/* Minimap */}
                {editorSettings.minimap && (
                  <div className="w-20 border-l border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                    <div className="p-2 text-xs text-gray-500">Minimap</div>
                    {/* Simplified minimap representation */}
                    <div className="relative">
                      {fileContent
                        .split('\n')
                        .slice(0, 50)
                        .map((line, index) => (
                          <div
                            key={index}
                            className={`h-1 w-full ${
                              line.trim()
                                ? 'bg-gray-300 dark:bg-gray-600'
                                : 'bg-gray-100 dark:bg-gray-800'
                            }`}
                          ></div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center text-gray-500">
                <div className="text-center">
                  <FileText size={48} className="mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Welcome to File System SDK Pro</p>
                  <p className="mt-2 text-sm">
                    Select a file to start editing with advanced features
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
                    <div className="rounded bg-gray-100 p-3 dark:bg-gray-800">
                      <Zap className="mx-auto mb-2" size={20} />
                      <div>AI-Powered</div>
                      <div>Code Assistance</div>
                    </div>
                    <div className="rounded bg-gray-100 p-3 dark:bg-gray-800">
                      <GitBranch className="mx-auto mb-2" size={20} />
                      <div>Advanced Git</div>
                      <div>Integration</div>
                    </div>
                    <div className="rounded bg-gray-100 p-3 dark:bg-gray-800">
                      <Bug className="mx-auto mb-2" size={20} />
                      <div>Debug Mode</div>
                      <div>with Breakpoints</div>
                    </div>
                    <div className="rounded bg-gray-100 p-3 dark:bg-gray-800">
                      <Network className="mx-auto mb-2" size={20} />
                      <div>Real-time</div>
                      <div>Collaboration</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Secondary Editor (for split view) */}
          {splitViewMode !== 'single' && secondaryFile && (
            <div className={`flex flex-col ${splitViewMode === 'vertical' ? 'w-1/2' : 'flex-1'}`}>
              <div className="border-b border-gray-200 p-2 dark:border-gray-700">
                <div className="flex items-center">
                  <FileCode size={14} className="mr-2 text-blue-500" />
                  <span className="text-xs font-medium">{secondaryFile.split('/').pop()}</span>
                </div>
              </div>
              <textarea
                value={secondaryContent}
                onChange={e => setSecondaryContent(e.target.value)}
                className="h-full w-full resize-none border-none bg-white p-4 font-mono text-sm text-gray-900 outline-none dark:bg-gray-900 dark:text-gray-100"
                spellCheck="false"
                readOnly
              />
            </div>
          )}
        </div>

        {/* Bottom Panel with Terminal, Debug Console, and AI Chat */}
        {(terminalVisible || debugMode) && (
          <div
            className="border-t border-gray-200 dark:border-gray-700"
            style={{ height: '300px' }}
          >
            <div className="flex h-full">
              {/* Terminal */}
              {terminalVisible && (
                <div className="flex w-1/2 flex-col border-r border-gray-200 dark:border-gray-700">
                  <div className="border-b border-gray-200 p-2 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">Integrated Terminal</span>
                      <button
                        onClick={() => setTerminalVisible(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <Minimize2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div
                    ref={terminalRef}
                    className="flex-1 overflow-y-auto bg-black p-2 font-mono text-xs text-green-400"
                  >
                    {terminalOutput.map((output, index) => (
                      <div key={index} className="mb-1">
                        <div className="text-blue-400">$ {output.command}</div>
                        <div className={output.exitCode === 0 ? 'text-green-400' : 'text-red-400'}>
                          {output.output}
                        </div>
                      </div>
                    ))}
                    <div className="flex">
                      <span className="text-blue-400">$ </span>
                      <input
                        type="text"
                        value={currentTerminalCommand}
                        onChange={e => setCurrentTerminalCommand(e.target.value)}
                        onKeyPress={e => {
                          if (e.key === 'Enter') {
                            handleTerminalCommand(currentTerminalCommand)
                          }
                        }}
                        className="flex-1 bg-transparent text-green-400 outline-none"
                        placeholder="Enter command..."
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Debug Panel */}
              {debugMode && (
                <div className="flex flex-1 flex-col">
                  <div className="border-b border-gray-200 p-2 dark:border-gray-700">
                    <span className="text-xs font-semibold">Debug Console</span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2">
                    <div className="space-y-2">
                      <div className="text-xs">
                        <span className="font-semibold">Breakpoints:</span>
                        <div className="ml-2">
                          {Array.from(breakpoints).map(bp => (
                            <div key={bp} className="text-red-500">
                              {bp}
                            </div>
                          ))}
                          {breakpoints.size === 0 && (
                            <div className="text-gray-500">No breakpoints set</div>
                          )}
                        </div>
                      </div>
                      <div className="text-xs">
                        <span className="font-semibold">Watch Variables:</span>
                        <div className="ml-2">
                          {watchVariables.map((variable, index) => (
                            <div key={index}>
                              {variable.name}: {variable.value}
                            </div>
                          ))}
                          {watchVariables.length === 0 && (
                            <div className="text-gray-500">No variables being watched</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default FileSystemSDK
