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
  Brain,
  Star,
  BookOpen,
  History,
  Cpu,
  HardDrive,
  Network,
  Zap,
  Shield,
  Sparkles,
  Workflow,
  Palette,
} from 'lucide-react'
import './FileSystemSDK.css'

const FileSystemSDK = ({
  workingDirectory = '/tmp/sdk_workspace',
  onCreateAgent,
  onCreateWorkflow,
  integrationMode = false,
}) => {
  // 🎨 Професійна колірна палітра
  const colorThemes = {
    cyberpunk: {
      primary: '#00ff88',
      secondary: '#ff0080',
      accent: '#8000ff',
      background: '#0a0a0f',
      surface: '#1a1a2e',
      text: '#ffffff',
      textSecondary: '#b3b3ff',
      border: '#333366',
      success: '#00ff88',
      warning: '#ffaa00',
      error: '#ff4444',
      info: '#00aaff',
    },
    neon: {
      primary: '#00ffff',
      secondary: '#ff00ff',
      accent: '#ffff00',
      background: '#001122',
      surface: '#112233',
      text: '#ffffff',
      textSecondary: '#aaffff',
      border: '#004466',
      success: '#00ff00',
      warning: '#ffaa00',
      error: '#ff3366',
      info: '#0099ff',
    },
    professional: {
      primary: '#007acc',
      secondary: '#264f78',
      accent: '#569cd6',
      background: '#1e1e1e',
      surface: '#252526',
      text: '#cccccc',
      textSecondary: '#9cdcfe',
      border: '#3c3c3c',
      success: '#4ec9b0',
      warning: '#dcdcaa',
      error: '#f44747',
      info: '#9cdcfe',
    },
  }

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

  // 🚀 Розширені PRO функції
  const [currentColorTheme, setCurrentColorTheme] = useState('cyberpunk')
  const [aiAssistantEnabled, setAiAssistantEnabled] = useState(true)
  const [codeCompletion, setCodeCompletion] = useState(true)
  const [intellisenseEnabled, setIntellisenseEnabled] = useState(true)
  const [livePreview, setLivePreview] = useState(false)
  const [codeLinting, setCodeLinting] = useState(true)
  const [autoRefactoring, setAutoRefactoring] = useState(false)
  const [performanceMonitoring, setPerformanceMonitoring] = useState(true)
  const [securityScanning, setSecurityScanning] = useState(true)
  const [cloudSync, setCloudSync] = useState(false)

  // 💬 Інтегрований чат-стан
  const [chatVisible, setChatVisible] = useState(false)
  const [chatMessages, setChatMessages] = useState([
    {
      id: 1,
      type: 'assistant',
      content: '👋 Привіт! Я ваш AI помічник в FileSystem SDK Pro. Як можу допомогти з кодом?',
      timestamp: new Date(),
    },
  ])
  const [currentMessage, setCurrentMessage] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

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
  const [themes, setThemes] = useState(['cyberpunk', 'neon', 'professional'])
  const [currentTheme, setCurrentTheme] = useState('cyberpunk')
  const [editorSettings, setEditorSettings] = useState({
    fontSize: 14,
    tabSize: 2,
    wordWrap: true,
    lineNumbers: true,
    minimap: true,
    autoSave: true,
    syntaxHighlighting: true,
    autoComplete: true,
    showLineMetrics: true,
    enableAnimations: true,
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

  // 🤖 AI Assistant PRO функції
  const runAICodeAnalysis = useCallback(async () => {
    if (!selectedFile) return

    setLoading(true)
    try {
      const response = await fetch('/api/v1/ai/code-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filePath: selectedFile,
          content: fileContent,
          analysisType: 'comprehensive',
          includeRefactoring: autoRefactoring,
          includePerformance: performanceMonitoring,
          includeSecurity: securityScanning,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setAiSuggestions(prev => [...prev, ...data.suggestions])
        setCodeAnalysis(prev => ({ ...prev, [selectedFile]: data.analysis }))
      }
    } catch (error) {
      console.error('🤖 AI Analysis failed:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedFile, fileContent, autoRefactoring, performanceMonitoring, securityScanning])

  // 🎯 Інтелектуальне автодоповнення
  const getAICodeCompletion = useCallback(
    async (cursorPosition, context) => {
      if (!codeCompletion || !selectedFile) return []

      try {
        const response = await fetch('/api/v1/ai/code-completion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filePath: selectedFile,
            content: fileContent,
            cursorPosition,
            context,
            language: getFileLanguage(selectedFile),
          }),
        })
        const data = await response.json()
        return data.suggestions || []
      } catch (error) {
        console.error('🎯 Code completion failed:', error)
        return []
      }
    },
    [codeCompletion, selectedFile, fileContent]
  )

  // 🔍 Розширений пошук з AI
  const performIntelligentSearch = useCallback(
    async query => {
      try {
        const response = await fetch('/api/v1/ai/intelligent-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workingDirectory,
            query,
            semanticSearch: true,
            includeCodeContext: true,
            maxResults: 50,
          }),
        })
        const data = await response.json()

        if (data.success) {
          setSearchResults(data.results)
        }
      } catch (error) {
        console.error('🔍 Intelligent search failed:', error)
      }
    },
    [workingDirectory]
  )

  // ⚡ Performance monitoring
  const monitorCodePerformance = useCallback(async () => {
    if (!performanceMonitoring) return

    try {
      const response = await fetch('/api/v1/performance/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingDirectory,
          includeMetrics: true,
          includeProfiling: true,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setProjectMetrics(prev => ({ ...prev, performance: data.metrics }))
      }
    } catch (error) {
      console.error('⚡ Performance monitoring failed:', error)
    }
  }, [performanceMonitoring, workingDirectory])

  // 🔒 Security scanning
  const runSecurityScan = useCallback(async () => {
    if (!securityScanning) return

    try {
      const response = await fetch('/api/v1/security/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingDirectory,
          scanDepth: 'deep',
          includeVulnerabilities: true,
          includeDependencies: true,
        }),
      })
      const data = await response.json()

      if (data.success) {
        setSecurityPermissions(data.permissions)
        setAiSuggestions(prev => [...prev, ...data.securitySuggestions])
      }
    } catch (error) {
      console.error('🔒 Security scan failed:', error)
    }
  }, [securityScanning, workingDirectory])

  // ☁️ Cloud sync
  const syncToCloud = useCallback(async () => {
    if (!cloudSync) return

    try {
      const response = await fetch('/api/v1/cloud/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingDirectory,
          includeSettings: true,
          includeHistory: true,
        }),
      })
      const data = await response.json()

      if (data.success) {
        console.log('☁️ Successfully synced to cloud')
      }
    } catch (error) {
      console.error('☁️ Cloud sync failed:', error)
    }
  }, [cloudSync, workingDirectory])

  // 💬 Інтегрований AI чат
  const sendChatMessage = useCallback(
    async message => {
      if (!message.trim()) return

      const userMessage = {
        id: Date.now(),
        type: 'user',
        content: message,
        timestamp: new Date(),
      }

      setChatMessages(prev => [...prev, userMessage])
      setCurrentMessage('')
      setChatLoading(true)

      try {
        const response = await fetch('/api/v1/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            context: {
              selectedFile,
              fileContent: selectedFile ? fileContent : null,
              projectMetrics,
              codeAnalysis: selectedFile ? codeAnalysis[selectedFile] : null,
            },
          }),
        })
        const data = await response.json()

        if (data.success) {
          const aiMessage = {
            id: Date.now() + 1,
            type: 'assistant',
            content: data.response,
            timestamp: new Date(),
            suggestions: data.suggestions || [],
          }
          setChatMessages(prev => [...prev, aiMessage])
        }
      } catch (error) {
        console.error('💬 Chat failed:', error)
        const errorMessage = {
          id: Date.now() + 1,
          type: 'assistant',
          content: '❌ Вибачте, виникла помилка з AI чатом. Спробуйте ще раз.',
          timestamp: new Date(),
        }
        setChatMessages(prev => [...prev, errorMessage])
      } finally {
        setChatLoading(false)
      }
    },
    [selectedFile, fileContent, projectMetrics, codeAnalysis]
  )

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
      const theme = colorThemes[currentColorTheme]

      return (
        <div key={node.path} style={{ marginLeft: level * 16 }}>
          <div
            className={`group flex cursor-pointer items-center px-2 py-1 transition-all duration-200 ${
              selectedFile === node.path ? `bg-opacity-20` : 'hover:bg-opacity-10'
            } ${debugMode && hasBreakpoints ? 'border-l-4 border-red-500' : ''}`}
            style={{
              backgroundColor: selectedFile === node.path ? theme.primary + '40' : 'transparent',
              color: theme.text,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = theme.primary + '20'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor =
                selectedFile === node.path ? theme.primary + '40' : 'transparent'
            }}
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
                  <ChevronDown size={12} style={{ color: theme.text }} />
                ) : (
                  <ChevronRight size={12} style={{ color: theme.text }} />
                )}
              </div>
            )}

            {/* File/Folder icon with status indicators */}
            <div className="flex items-center">
              {node.type === 'directory' ? (
                expandedFolders.has(node.path) ? (
                  <FolderOpen size={16} style={{ color: theme.primary }} className="mr-2" />
                ) : (
                  <Folder size={16} style={{ color: theme.primary }} className="mr-2" />
                )
              ) : (
                <div className="relative mr-2">
                  <File size={16} style={{ color: theme.textSecondary }} />
                  {debugMode && hasBreakpoints && (
                    <div className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500"></div>
                  )}
                  {nodeAnalysis.hasIssues && (
                    <div className="absolute -right-1 top-2 h-2 w-2 rounded-full bg-yellow-500"></div>
                  )}
                </div>
              )}

              {/* File name with complexity indicator */}
              <span
                className={`text-sm ${nodeMetrics.complexity > 10 ? 'font-semibold' : ''}`}
                style={{
                  color: nodeMetrics.complexity > 10 ? theme.warning : theme.text,
                }}
              >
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

  // 🎨 Динамічні стілі на основі теми
  const getThemeStyles = () => {
    const theme = colorThemes[currentColorTheme]
    return {
      background: { backgroundColor: theme.background },
      surface: { backgroundColor: theme.surface },
      primary: { color: theme.primary },
      secondary: { color: theme.secondary },
      accent: { color: theme.accent },
      text: { color: theme.text },
      textSecondary: { color: theme.textSecondary },
      border: { borderColor: theme.border },
      success: { color: theme.success },
      warning: { color: theme.warning },
      error: { color: theme.error },
      info: { color: theme.info },
    }
  }

  // Helper function for syntax highlighting with theme support
  const SyntaxHighlightedCode = ({ content, language }) => {
    const theme = colorThemes[currentColorTheme]
    return (
      <span className="syntax-highlighted font-mono" style={{ color: theme.text }}>
        {content}
      </span>
    )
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

  const themeStyles = getThemeStyles()

  return (
    <div
      className="flex h-full transition-all duration-300 ease-in-out"
      style={themeStyles.background}
    >
      {/* 🎯 PRO Sidebar з розширеними функціями */}
      <div
        className="flex w-96 flex-col transition-all duration-300"
        style={{
          ...themeStyles.surface,
          borderRight: `1px solid ${colorThemes[currentColorTheme].border}`,
        }}
      >
        {/* 🌟 Професійний header з табами */}
        <div
          className="border-b transition-all duration-200"
          style={{ borderColor: colorThemes[currentColorTheme].border }}
        >
          <div className="flex">
            <button
              className="group flex-1 px-3 py-2 text-xs font-medium transition-all duration-200 hover:scale-105"
              style={{
                backgroundColor: colorThemes[currentColorTheme].primary + '20',
                borderBottom: `2px solid ${colorThemes[currentColorTheme].primary}`,
                color: colorThemes[currentColorTheme].primary,
              }}
            >
              <Folder
                size={14}
                className="mr-1 inline transition-transform group-hover:rotate-12"
              />
              <span className="bg-gradient-to-r from-current to-transparent bg-clip-text">
                Файли
              </span>
            </button>
            <button
              className="group flex-1 px-3 py-2 text-xs font-medium transition-all duration-200 hover:scale-105"
              style={{ color: themeStyles.textSecondary.color }}
              onClick={() => setDebugMode(!debugMode)}
            >
              <Bug
                size={14}
                className={`mr-1 inline transition-all duration-200 ${
                  debugMode ? 'animate-pulse text-red-500' : 'group-hover:text-red-400'
                }`}
              />
              Debug
            </button>
            <button
              className="group flex-1 px-3 py-2 text-xs font-medium transition-all duration-200 hover:scale-105"
              style={{ color: themeStyles.textSecondary.color }}
            >
              <GitBranch
                size={14}
                className="mr-1 inline transition-colors group-hover:text-green-400"
              />
              Git
            </button>
            <button
              className="group flex-1 px-3 py-2 text-xs font-medium transition-all duration-200 hover:scale-105"
              style={{ color: themeStyles.textSecondary.color }}
              onClick={() => setTerminalVisible(!terminalVisible)}
            >
              <Terminal
                size={14}
                className={`mr-1 inline transition-colors ${
                  terminalVisible ? 'text-blue-400' : 'group-hover:text-blue-400'
                }`}
              />
              Terminal
            </button>
            <button
              className="group flex-1 px-3 py-2 text-xs font-medium transition-all duration-200 hover:scale-105"
              style={{
                color: chatVisible
                  ? colorThemes[currentColorTheme].secondary
                  : themeStyles.textSecondary.color,
              }}
              onClick={() => setChatVisible(!chatVisible)}
            >
              <Brain
                size={14}
                className={`mr-1 inline transition-colors ${
                  chatVisible ? 'animate-pulse' : 'group-hover:animate-bounce'
                }`}
              />
              AI Chat
            </button>
          </div>
        </div>

        {/* 🎛️ PRO Control Panel */}
        <div
          className="border-b p-3 transition-all duration-200"
          style={{ borderColor: colorThemes[currentColorTheme].border }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h3
              className="bg-gradient-to-r bg-clip-text text-sm font-bold text-transparent"
              style={{
                backgroundImage: `linear-gradient(45deg, ${colorThemes[currentColorTheme].primary}, ${colorThemes[currentColorTheme].secondary})`,
              }}
            >
              🚀 FileSystem SDK Pro
            </h3>
            <div className="flex gap-1">
              {/* Theme Switcher */}
              <select
                value={currentColorTheme}
                onChange={e => setCurrentColorTheme(e.target.value)}
                className="rounded border-none bg-transparent px-2 py-1 text-xs transition-all duration-200 hover:scale-105"
                style={{
                  backgroundColor: colorThemes[currentColorTheme].surface,
                  color: colorThemes[currentColorTheme].text,
                  border: `1px solid ${colorThemes[currentColorTheme].border}`,
                }}
              >
                <option value="cyberpunk">🌆 Cyberpunk</option>
                <option value="neon">⚡ Neon</option>
                <option value="professional">💼 Professional</option>
              </select>
            </div>
          </div>

          {/* 🎯 PRO Features Toggle Panel */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
                <input
                  type="checkbox"
                  checked={aiAssistantEnabled}
                  onChange={e => setAiAssistantEnabled(e.target.checked)}
                  className="rounded accent-current"
                  style={{ accentColor: colorThemes[currentColorTheme].primary }}
                />
                <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                  🤖 AI Assistant
                </span>
              </label>

              <label className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
                <input
                  type="checkbox"
                  checked={codeCompletion}
                  onChange={e => setCodeCompletion(e.target.checked)}
                  className="rounded"
                  style={{ accentColor: colorThemes[currentColorTheme].secondary }}
                />
                <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                  🎯 Code Completion
                </span>
              </label>

              <label className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
                <input
                  type="checkbox"
                  checked={performanceMonitoring}
                  onChange={e => setPerformanceMonitoring(e.target.checked)}
                  className="rounded"
                  style={{ accentColor: colorThemes[currentColorTheme].accent }}
                />
                <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                  ⚡ Performance
                </span>
              </label>

              <label className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
                <input
                  type="checkbox"
                  checked={securityScanning}
                  onChange={e => setSecurityScanning(e.target.checked)}
                  className="rounded"
                  style={{ accentColor: colorThemes[currentColorTheme].error }}
                />
                <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                  🔒 Security
                </span>
              </label>

              <label className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
                <input
                  type="checkbox"
                  checked={autoRefactoring}
                  onChange={e => setAutoRefactoring(e.target.checked)}
                  className="rounded"
                  style={{ accentColor: colorThemes[currentColorTheme].warning }}
                />
                <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                  🔄 Auto Refactor
                </span>
              </label>

              <label className="flex items-center gap-2 transition-all duration-200 hover:scale-105">
                <input
                  type="checkbox"
                  checked={cloudSync}
                  onChange={e => setCloudSync(e.target.checked)}
                  className="rounded"
                  style={{ accentColor: colorThemes[currentColorTheme].info }}
                />
                <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                  ☁️ Cloud Sync
                </span>
              </label>
            </div>
          </div>

          {/* 🎛️ Quick Action Buttons */}
          <div className="mt-3 flex gap-1">
            <button
              onClick={loadFileTree}
              className="group rounded p-1 transition-all duration-200 hover:rotate-180 hover:scale-110"
              style={{
                backgroundColor: colorThemes[currentColorTheme].primary + '20',
                color: colorThemes[currentColorTheme].primary,
              }}
              title="🔄 Оновити дерево файлів"
            >
              <RefreshCw size={12} className="transition-transform duration-300" />
            </button>

            <button
              onClick={runAICodeAnalysis}
              className="group rounded p-1 transition-all duration-200 hover:scale-110"
              style={{
                backgroundColor: colorThemes[currentColorTheme].secondary + '20',
                color: colorThemes[currentColorTheme].secondary,
              }}
              title="🤖 AI Code Analysis"
              disabled={loading}
            >
              {loading ? (
                <div className="h-3 w-3 animate-spin rounded-full border border-current border-t-transparent"></div>
              ) : (
                <Zap size={12} className="group-hover:animate-pulse" />
              )}
            </button>

            <button
              onClick={runSecurityScan}
              className="group rounded p-1 transition-all duration-200 hover:scale-110"
              style={{
                backgroundColor: colorThemes[currentColorTheme].error + '20',
                color: colorThemes[currentColorTheme].error,
              }}
              title="🔒 Security Scan"
            >
              <Lock size={12} className="group-hover:animate-bounce" />
            </button>

            <button
              onClick={monitorCodePerformance}
              className="group rounded p-1 transition-all duration-200 hover:scale-110"
              style={{
                backgroundColor: colorThemes[currentColorTheme].warning + '20',
                color: colorThemes[currentColorTheme].warning,
              }}
              title="⚡ Performance Monitor"
            >
              <Cpu size={12} className="group-hover:animate-pulse" />
            </button>

            <button
              onClick={syncToCloud}
              className="group rounded p-1 transition-all duration-200 hover:scale-110"
              style={{
                backgroundColor: colorThemes[currentColorTheme].info + '20',
                color: colorThemes[currentColorTheme].info,
              }}
              title="☁️ Sync to Cloud"
              disabled={!cloudSync}
            >
              <Network size={12} className="group-hover:animate-bounce" />
            </button>
          </div>
        </div>

        {/* Search and File Tree Content */}
        <div className="flex-1 overflow-y-auto">
          {searchQuery && searchResults.length > 0 ? (
            <div className="p-2">
              <h4
                className="mb-2 text-xs font-semibold"
                style={{ color: colorThemes[currentColorTheme].textSecondary }}
              >
                🔍 Search Results ({searchResults.length})
                {searchQuery.includes('AI:') && <span className="ml-1">🤖</span>}
              </h4>
              {searchResults.map((result, index) => (
                <div
                  key={index}
                  className="cursor-pointer rounded p-2 transition-all duration-200 hover:scale-105"
                  style={{
                    backgroundColor: colorThemes[currentColorTheme].surface + '80',
                    color: colorThemes[currentColorTheme].text,
                  }}
                  onClick={() => loadFile(result.file)}
                >
                  <div className="flex items-center text-xs">
                    <File
                      size={14}
                      className="mr-2"
                      style={{ color: colorThemes[currentColorTheme].primary }}
                    />
                    <span>{result.file.split('/').pop()}</span>
                    {result.confidence && (
                      <div
                        className="ml-auto"
                        style={{ color: colorThemes[currentColorTheme].secondary }}
                      >
                        {Math.round(result.confidence * 100)}%
                      </div>
                    )}
                  </div>
                  <div
                    className="ml-6 truncate text-xs"
                    style={{ color: colorThemes[currentColorTheme].textSecondary }}
                  >
                    {result.matches[0]?.context}
                  </div>
                  {result.aiInsight && (
                    <div
                      className="ml-6 mt-1 text-xs"
                      style={{ color: colorThemes[currentColorTheme].accent }}
                    >
                      🤖 {result.aiInsight}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-2">{renderFileTree(fileTree)}</div>
          )}
        </div>

        {/* Enhanced Search Panel */}
        <div
          className="border-t p-3 transition-all duration-200"
          style={{ borderColor: colorThemes[currentColorTheme].border }}
        >
          <div className="relative">
            <Search
              size={14}
              className="absolute left-2 top-2"
              style={{ color: colorThemes[currentColorTheme].primary }}
            />
            <input
              type="text"
              placeholder="🔍 Intelligent Search (Regex, AI, Git)..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                if (aiAssistantEnabled && e.target.value.startsWith('AI:')) {
                  performIntelligentSearch(e.target.value)
                } else {
                  searchInFiles(e.target.value)
                }
              }}
              className="w-full rounded-md border py-1 pl-8 pr-3 text-xs transition-all duration-200 focus:scale-105"
              style={{
                backgroundColor: colorThemes[currentColorTheme].surface,
                color: colorThemes[currentColorTheme].text,
                borderColor: colorThemes[currentColorTheme].border,
              }}
            />
            {searchQuery && (
              <div className="absolute right-2 top-2 flex gap-1">
                <button
                  className="text-xs transition-all duration-200 hover:scale-125"
                  style={{ color: colorThemes[currentColorTheme].info }}
                  title="Regex search"
                >
                  .*
                </button>
                <button
                  className="text-xs transition-all duration-200 hover:scale-125"
                  style={{ color: colorThemes[currentColorTheme].secondary }}
                  title="AI semantic search"
                >
                  AI
                </button>
                <button
                  className="text-xs transition-all duration-200 hover:scale-125"
                  style={{ color: colorThemes[currentColorTheme].warning }}
                  title="Git history search"
                >
                  Git
                </button>
              </div>
            )}
          </div>

          {/* Quick filters with modern styling */}
          <div className="mt-2 flex flex-wrap gap-1">
            {[
              { label: 'Modified', color: colorThemes[currentColorTheme].info },
              { label: 'Staged', color: colorThemes[currentColorTheme].success },
              { label: 'AI Enhanced', color: colorThemes[currentColorTheme].secondary },
              { label: 'Complex', color: colorThemes[currentColorTheme].warning },
            ].map((filter, index) => (
              <button
                key={index}
                className="rounded px-2 py-1 text-xs transition-all duration-200 hover:scale-110"
                style={{
                  backgroundColor: filter.color + '20',
                  color: filter.color,
                  border: `1px solid ${filter.color}40`,
                }}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 🎯 Advanced Main Editor Area */}
      <div className="flex flex-1 flex-col transition-all duration-300" style={themeStyles.surface}>
        {selectedFile ? (
          <>
            {/* Professional Editor Header */}
            <div
              className="border-b p-3 transition-all duration-200"
              style={{ borderColor: colorThemes[currentColorTheme].border }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center">
                    <FileCode
                      size={16}
                      className="mr-2 animate-pulse"
                      style={{ color: colorThemes[currentColorTheme].primary }}
                    />
                    <span
                      className="text-sm font-medium"
                      style={{ color: colorThemes[currentColorTheme].text }}
                    >
                      {selectedFile.split('/').pop()}
                    </span>
                    {isModified && (
                      <span style={{ color: colorThemes[currentColorTheme].warning }}>●</span>
                    )}
                    {collaborativeEditing && (
                      <div className="ml-2 flex -space-x-1">
                        {collaborators.map((collaborator, idx) => (
                          <div
                            key={idx}
                            className="flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs text-white transition-all duration-200 hover:scale-125"
                            style={{
                              backgroundColor: colorThemes[currentColorTheme].success,
                              borderColor: colorThemes[currentColorTheme].background,
                            }}
                            title={collaborator.name}
                          >
                            {collaborator.name[0]}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Enhanced File metrics */}
                  {projectMetrics[selectedFile] && (
                    <div className="flex items-center space-x-3 text-xs">
                      <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                        📄 Lines: {projectMetrics[selectedFile].lines}
                      </span>
                      <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                        💾 Size: {projectMetrics[selectedFile].size}
                      </span>
                      <span
                        style={{
                          color:
                            projectMetrics[selectedFile].complexity > 10
                              ? colorThemes[currentColorTheme].warning
                              : colorThemes[currentColorTheme].success,
                        }}
                      >
                        🧠 Complexity: {projectMetrics[selectedFile].complexity}
                      </span>
                      {projectMetrics[selectedFile].testCoverage && (
                        <span
                          style={{
                            color:
                              projectMetrics[selectedFile].testCoverage > 80
                                ? colorThemes[currentColorTheme].success
                                : projectMetrics[selectedFile].testCoverage > 50
                                  ? colorThemes[currentColorTheme].warning
                                  : colorThemes[currentColorTheme].error,
                          }}
                        >
                          ✅ Coverage: {projectMetrics[selectedFile].testCoverage}%
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Professional Editor Controls */}
                <div className="flex items-center space-x-2">
                  {/* Advanced View Mode Toggles */}
                  <div
                    className="flex rounded-md border transition-all duration-200"
                    style={{ borderColor: colorThemes[currentColorTheme].border }}
                  >
                    <button
                      onClick={() => setDiffView(false)}
                      className="px-3 py-1 text-xs transition-all duration-200 hover:scale-105"
                      style={{
                        backgroundColor: !diffView
                          ? colorThemes[currentColorTheme].primary
                          : 'transparent',
                        color: !diffView
                          ? colorThemes[currentColorTheme].background
                          : colorThemes[currentColorTheme].text,
                      }}
                    >
                      <Code size={14} className="mr-1 inline" />
                      Code
                    </button>
                    <button
                      onClick={() => setDiffView(true)}
                      className="px-3 py-1 text-xs transition-all duration-200 hover:scale-105"
                      style={{
                        backgroundColor: diffView
                          ? colorThemes[currentColorTheme].secondary
                          : 'transparent',
                        color: diffView
                          ? colorThemes[currentColorTheme].background
                          : colorThemes[currentColorTheme].text,
                      }}
                    >
                      <Diff size={14} className="mr-1 inline" />
                      Diff
                    </button>
                  </div>

                  {/* PRO Feature Buttons */}
                  <button
                    onClick={runAICodeAnalysis}
                    className="rounded-md px-3 py-1 text-xs transition-all duration-200 hover:scale-110"
                    style={{
                      backgroundColor: aiAssistantEnabled
                        ? colorThemes[currentColorTheme].secondary + '20'
                        : 'transparent',
                      color: colorThemes[currentColorTheme].secondary,
                      border: `1px solid ${colorThemes[currentColorTheme].secondary}40`,
                    }}
                    disabled={loading}
                  >
                    {loading ? (
                      <div className="mr-1 inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent"></div>
                    ) : (
                      <Zap size={14} className="mr-1 inline animate-pulse" />
                    )}
                    AI Assist
                  </button>

                  <button
                    onClick={() => setDebugMode(!debugMode)}
                    className="rounded-md px-3 py-1 text-xs transition-all duration-200 hover:scale-110"
                    style={{
                      backgroundColor: debugMode
                        ? colorThemes[currentColorTheme].error + '20'
                        : 'transparent',
                      color: colorThemes[currentColorTheme].error,
                      border: `1px solid ${colorThemes[currentColorTheme].error}40`,
                    }}
                  >
                    <Bug size={14} className={`mr-1 inline ${debugMode ? 'animate-bounce' : ''}`} />
                    Debug
                  </button>

                  <button
                    onClick={saveFile}
                    disabled={!isModified}
                    className="rounded-md px-3 py-1 text-xs transition-all duration-200 hover:scale-110 disabled:opacity-50"
                    style={{
                      backgroundColor: isModified
                        ? colorThemes[currentColorTheme].success + '20'
                        : 'transparent',
                      color: isModified
                        ? colorThemes[currentColorTheme].success
                        : colorThemes[currentColorTheme].textSecondary,
                      border: `1px solid ${isModified ? colorThemes[currentColorTheme].success : colorThemes[currentColorTheme].border}40`,
                    }}
                  >
                    <Save size={14} className="mr-1 inline" />
                    {editorSettings.autoSave ? 'Auto-Save' : 'Save'}
                  </button>
                </div>
              </div>

              {/* AI Suggestions Bar */}
              {aiSuggestions.filter(s => s.filePath === selectedFile).length > 0 && (
                <div
                  className="mt-2 rounded p-2 transition-all duration-200"
                  style={{
                    backgroundColor: colorThemes[currentColorTheme].secondary + '20',
                    border: `1px solid ${colorThemes[currentColorTheme].secondary}40`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Zap
                        size={14}
                        className="mr-2 animate-pulse"
                        style={{ color: colorThemes[currentColorTheme].secondary }}
                      />
                      <span
                        className="text-xs font-medium"
                        style={{ color: colorThemes[currentColorTheme].secondary }}
                      >
                        🤖 {aiSuggestions.filter(s => s.filePath === selectedFile).length} AI
                        Enhancement Suggestions
                      </span>
                    </div>
                    <div className="flex space-x-1">
                      <button
                        className="rounded px-2 py-1 text-xs transition-all duration-200 hover:scale-105"
                        style={{
                          backgroundColor: colorThemes[currentColorTheme].secondary,
                          color: colorThemes[currentColorTheme].background,
                        }}
                      >
                        Apply All
                      </button>
                      <button
                        className="rounded px-2 py-1 text-xs transition-all duration-200 hover:scale-105"
                        style={{
                          backgroundColor: colorThemes[currentColorTheme].textSecondary + '40',
                          color: colorThemes[currentColorTheme].text,
                        }}
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Advanced Editor Content */}
            <div className="flex flex-1 overflow-hidden">
              {diffView ? (
                renderDiff()
              ) : (
                <div className="flex flex-1">
                  {/* Enhanced Line Numbers Gutter */}
                  {editorSettings.lineNumbers && (
                    <div
                      className="flex w-16 flex-col border-r text-xs transition-all duration-200"
                      style={{
                        backgroundColor: colorThemes[currentColorTheme].surface,
                        borderColor: colorThemes[currentColorTheme].border,
                      }}
                    >
                      {fileContent.split('\n').map((_, index) => {
                        const lineNumber = index + 1
                        const hasBreakpoint = breakpoints.has(`${selectedFile}:${lineNumber}`)
                        const hasAiSuggestion = aiSuggestions.some(
                          s => s.filePath === selectedFile && s.line === lineNumber
                        )

                        return (
                          <div
                            key={lineNumber}
                            className="flex h-5 items-center justify-between px-2 transition-all duration-200 hover:scale-105"
                            style={{
                              backgroundColor: hasBreakpoint
                                ? colorThemes[currentColorTheme].error + '20'
                                : 'transparent',
                            }}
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
                            <span style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                              {lineNumber}
                            </span>
                            <div className="flex items-center space-x-1">
                              {hasBreakpoint && (
                                <div
                                  className="h-2 w-2 animate-pulse rounded-full"
                                  style={{ backgroundColor: colorThemes[currentColorTheme].error }}
                                ></div>
                              )}
                              {hasAiSuggestion && (
                                <div
                                  className="h-2 w-2 animate-bounce rounded-full"
                                  style={{
                                    backgroundColor: colorThemes[currentColorTheme].secondary,
                                  }}
                                ></div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Professional Code Editor */}
                  <textarea
                    ref={editorRef}
                    value={fileContent}
                    onChange={e => setFileContent(e.target.value)}
                    className="h-full w-full resize-none border-none p-4 font-mono outline-none transition-all duration-200"
                    style={{
                      backgroundColor: colorThemes[currentColorTheme].background,
                      color: colorThemes[currentColorTheme].text,
                      fontSize: `${editorSettings.fontSize}px`,
                      tabSize: editorSettings.tabSize,
                      lineHeight: '1.5',
                    }}
                    spellCheck="false"
                    placeholder="🚀 Start coding with AI assistance..."
                  />

                  {/* Enhanced Minimap */}
                  {editorSettings.minimap && (
                    <div
                      className="w-20 border-l transition-all duration-200"
                      style={{
                        backgroundColor: colorThemes[currentColorTheme].surface,
                        borderColor: colorThemes[currentColorTheme].border,
                      }}
                    >
                      <div
                        className="p-2 text-xs"
                        style={{ color: colorThemes[currentColorTheme].textSecondary }}
                      >
                        📍 Minimap
                      </div>
                      <div className="relative">
                        {fileContent
                          .split('\n')
                          .slice(0, 50)
                          .map((line, index) => (
                            <div
                              key={index}
                              className="h-1 w-full transition-all duration-100 hover:scale-x-110"
                              style={{
                                backgroundColor: line.trim()
                                  ? colorThemes[currentColorTheme].primary + '60'
                                  : colorThemes[currentColorTheme].border + '40',
                              }}
                            ></div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div
            className="flex flex-1 items-center justify-center transition-all duration-300"
            style={{ color: colorThemes[currentColorTheme].textSecondary }}
          >
            <div className="text-center">
              <FileText
                size={64}
                className="animate-float mx-auto mb-4 opacity-50"
                style={{ color: colorThemes[currentColorTheme].primary }}
              />
              <p
                className="bg-gradient-to-r bg-clip-text text-xl font-bold text-transparent"
                style={{
                  backgroundImage: `linear-gradient(45deg, ${colorThemes[currentColorTheme].primary}, ${colorThemes[currentColorTheme].secondary})`,
                }}
              >
                🚀 Welcome to FileSystem SDK Pro
              </p>
              <p
                className="mt-2 text-sm"
                style={{ color: colorThemes[currentColorTheme].textSecondary }}
              >
                ⚡ Select a file to unleash advanced AI-powered editing
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 text-xs">
                {[
                  {
                    icon: Zap,
                    title: 'AI-Powered',
                    subtitle: 'Code Assistance',
                    color: colorThemes[currentColorTheme].secondary,
                  },
                  {
                    icon: GitBranch,
                    title: 'Advanced Git',
                    subtitle: 'Integration',
                    color: colorThemes[currentColorTheme].success,
                  },
                  {
                    icon: Bug,
                    title: 'Debug Mode',
                    subtitle: 'with Breakpoints',
                    color: colorThemes[currentColorTheme].error,
                  },
                  {
                    icon: Network,
                    title: 'Real-time',
                    subtitle: 'Collaboration',
                    color: colorThemes[currentColorTheme].info,
                  },
                ].map((feature, index) => (
                  <div
                    key={index}
                    className="cursor-pointer rounded-lg p-4 transition-all duration-300 hover:rotate-3 hover:scale-110"
                    style={{
                      backgroundColor: feature.color + '20',
                      border: `1px solid ${feature.color}40`,
                    }}
                  >
                    <feature.icon
                      className="mx-auto mb-2 animate-pulse"
                      size={24}
                      style={{ color: feature.color }}
                    />
                    <div style={{ color: feature.color }} className="font-semibold">
                      {feature.title}
                    </div>
                    <div style={{ color: colorThemes[currentColorTheme].textSecondary }}>
                      {feature.subtitle}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 💬 AI Chat Panel - Права колонка */}
      {chatVisible && (
        <div
          className="flex w-80 flex-col border-l transition-all duration-300"
          style={{
            backgroundColor: colorThemes[currentColorTheme].surface,
            borderColor: colorThemes[currentColorTheme].border,
          }}
        >
          {/* Chat Header */}
          <div
            className="border-b p-3 transition-all duration-200"
            style={{ borderColor: colorThemes[currentColorTheme].border }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Brain
                  size={16}
                  className="mr-2 animate-pulse"
                  style={{ color: colorThemes[currentColorTheme].primary }}
                />
                <span
                  className="text-sm font-medium"
                  style={{ color: colorThemes[currentColorTheme].text }}
                >
                  AI Assistant
                </span>
              </div>
              <button
                onClick={() => setChatVisible(false)}
                className="rounded p-1 transition-all duration-200 hover:scale-110"
                style={{
                  color: colorThemes[currentColorTheme].textSecondary,
                  '&:hover': {
                    backgroundColor: colorThemes[currentColorTheme].primary + '20',
                  },
                }}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {chatMessages.map(message => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs rounded-lg p-3 text-sm transition-all duration-200 ${
                    message.type === 'user' ? 'rounded-br-none' : 'rounded-bl-none'
                  }`}
                  style={{
                    backgroundColor:
                      message.type === 'user'
                        ? colorThemes[currentColorTheme].primary + '20'
                        : colorThemes[currentColorTheme].secondary + '20',
                    color: colorThemes[currentColorTheme].text,
                    border: `1px solid ${
                      message.type === 'user'
                        ? colorThemes[currentColorTheme].primary
                        : colorThemes[currentColorTheme].secondary
                    }40`,
                  }}
                >
                  <div className="mb-1 text-xs opacity-70">
                    {message.type === 'user' ? 'Ви' : 'AI Assistant'}
                  </div>
                  <div>{message.content}</div>
                  {message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {message.suggestions.map((suggestion, idx) => (
                        <button
                          key={idx}
                          className="block w-full rounded p-1 text-left text-xs transition-all duration-200 hover:scale-105"
                          style={{
                            backgroundColor: colorThemes[currentColorTheme].accent + '20',
                            color: colorThemes[currentColorTheme].accent,
                          }}
                          onClick={() => {
                            // Apply suggestion
                            if (suggestion.action === 'insert_code') {
                              setFileContent(prev => prev + '\n' + suggestion.code)
                            }
                          }}
                        >
                          💡 {suggestion.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div
                  className="rounded-lg p-3 text-sm"
                  style={{
                    backgroundColor: colorThemes[currentColorTheme].secondary + '20',
                    color: colorThemes[currentColorTheme].text,
                  }}
                >
                  <div className="flex items-center space-x-1">
                    <div
                      className="h-2 w-2 animate-bounce rounded-full"
                      style={{ backgroundColor: colorThemes[currentColorTheme].secondary }}
                    ></div>
                    <div
                      className="h-2 w-2 animate-bounce rounded-full"
                      style={{
                        backgroundColor: colorThemes[currentColorTheme].secondary,
                        animationDelay: '0.1s',
                      }}
                    ></div>
                    <div
                      className="h-2 w-2 animate-bounce rounded-full"
                      style={{
                        backgroundColor: colorThemes[currentColorTheme].secondary,
                        animationDelay: '0.2s',
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Chat Input */}
          <div
            className="border-t p-3 transition-all duration-200"
            style={{ borderColor: colorThemes[currentColorTheme].border }}
          >
            <div className="flex space-x-2">
              <input
                type="text"
                value={currentMessage}
                onChange={e => setCurrentMessage(e.target.value)}
                onKeyPress={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendChatMessage(currentMessage)
                  }
                }}
                placeholder="Напишіть повідомлення..."
                className="flex-1 rounded-md px-3 py-2 text-sm transition-all duration-200 focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: colorThemes[currentColorTheme].background,
                  color: colorThemes[currentColorTheme].text,
                  border: `1px solid ${colorThemes[currentColorTheme].border}`,
                  '&:focus': {
                    ringColor: colorThemes[currentColorTheme].primary,
                  },
                }}
                disabled={chatLoading}
              />
              <button
                onClick={() => sendChatMessage(currentMessage)}
                disabled={!currentMessage.trim() || chatLoading}
                className="rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  backgroundColor: colorThemes[currentColorTheme].primary,
                  color: colorThemes[currentColorTheme].background,
                }}
              >
                ➤
              </button>
            </div>

            {/* Quick Actions */}
            <div className="mt-2 flex flex-wrap gap-1">
              {[
                { label: '🔍 Аналіз коду', action: 'analyze_code' },
                { label: '🐛 Знайти баги', action: 'find_bugs' },
                { label: '⚡ Оптимізація', action: 'optimize' },
                { label: '📝 Документація', action: 'document' },
              ].map(action => (
                <button
                  key={action.action}
                  onClick={() => {
                    const message =
                      action.label + (selectedFile ? ` для файлу ${selectedFile}` : '')
                    sendChatMessage(message)
                  }}
                  className="rounded px-2 py-1 text-xs transition-all duration-200 hover:scale-105"
                  style={{
                    backgroundColor: colorThemes[currentColorTheme].accent + '20',
                    color: colorThemes[currentColorTheme].accent,
                    border: `1px solid ${colorThemes[currentColorTheme].accent}40`,
                  }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// 🎨 Динамічні стілі на основі теми
const getThemeStyles = theme => {
  return {
    backgroundColor: theme.background,
    color: theme.text,
    borderColor: theme.border,
    primary: theme.primary,
    secondary: theme.secondary,
    accent: theme.accent,
    surface: theme.surface,
    textSecondary: theme.textSecondary,
    success: theme.success,
    warning: theme.warning,
    error: theme.error,
    info: theme.info,
  }
}

// Helper function for syntax highlighting with theme support
const SyntaxHighlightedCode = ({ content, language, theme }) => {
  // Спрощена підсвітка синтаксису
  return <span style={{ color: theme.text }}>{content}</span>
}

// Helper function to get file language
const getFileLanguage = filePath => {
  if (!filePath) return 'text'
  const ext = filePath.split('.').pop()?.toLowerCase()
  const langMap = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    html: 'html',
    css: 'css',
    json: 'json',
    md: 'markdown',
    yml: 'yaml',
    yaml: 'yaml',
  }
  return langMap[ext] || 'text'
}

export default FileSystemSDK
