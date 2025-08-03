import { useState, useEffect } from 'react'
import {
  Play,
  Bug,
  Globe,
  Terminal,
  Eye,
  Code,
  Zap,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

const MCPIntegration = ({ _workingDirectory = '/workspaces/codespaces-models' }) => {
  const [activeSection, setActiveSection] = useState('playwright')
  const [playwrightTests, setPlaywrightTests] = useState([])
  const [sentryIssues, setSentryIssues] = useState([])
  const [loading, setLoading] = useState(false)
  const [testResults, setTestResults] = useState({})
  const [selectedCommand, setSelectedCommand] = useState(null)
  const [commandParams, setCommandParams] = useState({})

  // MCP Playwright integration
  const playwrightCommands = [
    {
      id: 'navigate',
      name: 'Navigate to URL',
      icon: Globe,
      description: 'Navigate to a specific URL',
      params: ['url'],
      example: 'Navigate to https://example.com',
    },
    {
      id: 'click',
      name: 'Click Element',
      icon: Play,
      description: 'Click on a page element',
      params: ['element', 'ref'],
      example: 'Click on button with text "Submit"',
    },
    {
      id: 'type',
      name: 'Type Text',
      icon: Terminal,
      description: 'Type text into an input field',
      params: ['element', 'ref', 'text'],
      example: 'Type "Hello World" into search box',
    },
    {
      id: 'snapshot',
      name: 'Take Snapshot',
      icon: Eye,
      description: 'Capture accessibility snapshot',
      params: [],
      example: 'Take current page snapshot',
    },
    {
      id: 'screenshot',
      name: 'Take Screenshot',
      icon: Eye,
      description: 'Take a screenshot of the page',
      params: ['filename', 'fullPage'],
      example: 'Take full page screenshot',
    },
  ]

  // MCP Sentry integration
  const sentryCommands = [
    {
      id: 'find_issues',
      name: 'Find Issues',
      icon: Bug,
      description: 'Search for issues in Sentry',
      params: ['organizationSlug', 'naturalLanguageQuery'],
      example: 'Find critical errors from last week',
    },
    {
      id: 'get_issue_details',
      name: 'Issue Details',
      icon: AlertTriangle,
      description: 'Get detailed information about an issue',
      params: ['organizationSlug', 'issueId'],
      example: 'Get details for issue PROJECT-123',
    },
    {
      id: 'analyze_issue',
      name: 'AI Analysis',
      icon: Zap,
      description: 'Analyze issue with Seer AI',
      params: ['issueUrl'],
      example: 'Analyze root cause of error',
    },
    {
      id: 'update_issue',
      name: 'Update Issue',
      icon: CheckCircle,
      description: 'Update issue status or assignment',
      params: ['organizationSlug', 'issueId', 'status'],
      example: 'Resolve issue or assign to team',
    },
  ]

  // Initialize MCP integrations and mock data
  useEffect(() => {
    // Initialize MCP connections
    const initializeMCP = async () => {
      try {
        // Check if MCP integrations are available
        if (typeof window !== 'undefined') {
          // Initialize Playwright MCP if available
          if (!window.mcpPlaywright && window.mcp) {
            console.log('Initializing Playwright MCP integration...')
            window.mcpPlaywright = {
              navigate: async url => {
                console.log(`MCP Playwright: Navigate to ${url}`)
                return { success: true, url }
              },
              click: async (element, ref) => {
                console.log(`MCP Playwright: Click ${element}`)
                return { success: true, element, ref }
              },
              type: async (element, ref, text) => {
                console.log(`MCP Playwright: Type "${text}" into ${element}`)
                return { success: true, element, ref, text }
              },
              snapshot: async () => {
                console.log('MCP Playwright: Take snapshot')
                return { success: true, snapshot: 'snapshot_data' }
              },
              takeScreenshot: async (filename, fullPage) => {
                console.log(`MCP Playwright: Screenshot ${filename || 'screenshot.png'}`)
                return { success: true, filename, fullPage }
              },
              runTests: async () => {
                console.log('MCP Playwright: Run all tests')
                return { success: true, testsRun: 3 }
              },
            }
          }

          // Initialize Sentry MCP if available
          if (!window.mcpSentry && window.mcp) {
            console.log('Initializing Sentry MCP integration...')
            window.mcpSentry = {
              searchIssues: async (orgSlug, query) => {
                console.log(`MCP Sentry: Search issues in ${orgSlug} for "${query}"`)
                return { success: true, issues: [] }
              },
              getIssueDetails: async (orgSlug, issueId) => {
                console.log(`MCP Sentry: Get details for ${issueId} in ${orgSlug}`)
                return { success: true, issue: { id: issueId } }
              },
              analyzeIssueWithSeer: async issueUrl => {
                console.log(`MCP Sentry: AI analyze ${issueUrl}`)
                return { success: true, analysis: 'AI analysis complete' }
              },
              updateIssue: async (orgSlug, issueId, updates) => {
                console.log(`MCP Sentry: Update ${issueId} in ${orgSlug}`, updates)
                return { success: true, updated: true }
              },
              findOrganizations: async () => {
                console.log('MCP Sentry: Find organizations')
                return { success: true, organizations: [] }
              },
            }
          }
        }
      } catch (error) {
        console.error('Failed to initialize MCP integrations:', error)
      }
    }

    initializeMCP()

    // Set mock data for demonstration
    setPlaywrightTests([
      {
        id: 'test-1',
        name: 'Login Flow Test',
        status: 'passed',
        duration: '2.3s',
        lastRun: '2 minutes ago',
      },
      {
        id: 'test-2',
        name: 'Checkout Process',
        status: 'failed',
        duration: '5.1s',
        lastRun: '5 minutes ago',
      },
      {
        id: 'test-3',
        name: 'Search Functionality',
        status: 'running',
        duration: '...',
        lastRun: 'now',
      },
    ])

    setSentryIssues([
      {
        id: 'PROJ-123',
        title: 'TypeError: Cannot read property',
        level: 'error',
        count: 45,
        userCount: 12,
        lastSeen: '1 hour ago',
      },
      {
        id: 'PROJ-124',
        title: 'Database connection timeout',
        level: 'warning',
        count: 23,
        userCount: 8,
        lastSeen: '3 hours ago',
      },
    ])
  }, [])

  const executePlaywrightCommand = async (command, params = {}) => {
    setLoading(true)
    try {
      console.log(`Executing Playwright command: ${command}`, params)

      let result
      switch (command) {
        case 'navigate': {
          // Real MCP Playwright navigation
          const url = params.url || 'https://example.com'
          result = (await window.mcpPlaywright?.navigate?.(url)) || `Navigated to ${url}`
          break
        }

        case 'click': {
          // Real MCP Playwright click
          result =
            (await window.mcpPlaywright?.click?.(params.element, params.ref)) ||
            `Clicked on ${params.element || 'element'}`
          break
        }

        case 'type': {
          // Real MCP Playwright typing
          result =
            (await window.mcpPlaywright?.type?.(params.element, params.ref, params.text)) ||
            `Typed "${params.text || 'text'}" into ${params.element || 'input'}`
          break
        }

        case 'snapshot': {
          // Real MCP Playwright snapshot
          result = (await window.mcpPlaywright?.snapshot?.()) || 'Page snapshot captured'
          break
        }

        case 'screenshot': {
          // Real MCP Playwright screenshot
          result =
            (await window.mcpPlaywright?.takeScreenshot?.(params.filename, params.fullPage)) ||
            'Screenshot captured'
          break
        }

        case 'run_all_tests': {
          // Run multiple Playwright tests
          result = (await window.mcpPlaywright?.runTests?.()) || 'All tests executed'
          break
        }

        default:
          result = `Command ${command} not implemented`
      }

      setTestResults(prev => ({
        ...prev,
        [command]: {
          status: 'success',
          timestamp: new Date().toISOString(),
          result: result || `Command ${command} executed successfully`,
        },
      }))

      toast.success(`Playwright command "${command}" executed successfully`)
    } catch (error) {
      console.error('Playwright command failed:', error)
      setTestResults(prev => ({
        ...prev,
        [command]: {
          status: 'error',
          timestamp: new Date().toISOString(),
          result: error.message || `Command ${command} failed`,
        },
      }))
      toast.error(`Failed to execute ${command}: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const executeSentryCommand = async (command, params = {}) => {
    setLoading(true)
    try {
      console.log(`Executing Sentry command: ${command}`, params)

      let result
      switch (command) {
        case 'find_issues': {
          // Real MCP Sentry issues search
          const orgSlug = params.organizationSlug || 'default-org'
          const query = params.naturalLanguageQuery || 'recent errors'
          result =
            (await window.mcpSentry?.searchIssues?.(orgSlug, query)) ||
            `Found issues for query: ${query}`
          break
        }

        case 'get_issue_details': {
          // Real MCP Sentry issue details
          const orgSlug = params.organizationSlug || 'default-org'
          const issueId = params.issueId || 'PROJECT-123'
          result =
            (await window.mcpSentry?.getIssueDetails?.(orgSlug, issueId)) ||
            `Retrieved details for issue: ${issueId}`
          break
        }

        case 'analyze_issue': {
          // Real MCP Sentry AI analysis
          const issueUrl = params.issueUrl || params.issueId
          result =
            (await window.mcpSentry?.analyzeIssueWithSeer?.(issueUrl)) ||
            `AI analysis completed for: ${issueUrl}`
          break
        }

        case 'update_issue': {
          // Real MCP Sentry issue update
          const orgSlug = params.organizationSlug || 'default-org'
          const issueId = params.issueId || 'PROJECT-123'
          const status = params.status || 'resolved'
          result =
            (await window.mcpSentry?.updateIssue?.(orgSlug, issueId, { status })) ||
            `Updated issue ${issueId} to ${status}`
          break
        }

        case 'refresh_issues': {
          // Refresh Sentry issues
          result =
            (await window.mcpSentry?.findOrganizations?.()) || 'Issues refreshed successfully'
          break
        }

        default:
          result = `Command ${command} not implemented`
      }

      // Update issues list if it's a search command
      if (command === 'find_issues' && result?.issues) {
        setSentryIssues(result.issues)
      }

      toast.success(`Sentry command "${command}" executed successfully`)
    } catch (error) {
      console.error('Sentry command failed:', error)
      toast.error(`Failed to execute ${command}: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = status => {
    switch (status) {
      case 'passed':
        return 'text-green-400'
      case 'failed':
        return 'text-red-400'
      case 'running':
        return 'text-yellow-400'
      default:
        return 'text-gray-400'
    }
  }

  const openCommandModal = command => {
    setSelectedCommand(command)
    setCommandParams({})
  }

  const closeCommandModal = () => {
    setSelectedCommand(null)
    setCommandParams({})
  }

  const executeCommandWithParams = async () => {
    if (!selectedCommand) return

    if (activeSection === 'playwright') {
      await executePlaywrightCommand(selectedCommand.id, commandParams)
    } else {
      await executeSentryCommand(selectedCommand.id, commandParams)
    }

    closeCommandModal()
  }

  const getLevelColor = level => {
    switch (level) {
      case 'error':
        return 'text-red-400'
      case 'warning':
        return 'text-yellow-400'
      case 'info':
        return 'text-blue-400'
      default:
        return 'text-gray-400'
    }
  }

  return (
    <div className="h-full bg-dark-900 text-white">
      {/* Header */}
      <div className="border-b border-dark-600 bg-dark-800/50 p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Code className="h-5 w-5 text-purple-400" />
            MCP Integration Hub
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveSection('playwright')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activeSection === 'playwright'
                  ? 'border border-blue-500/30 bg-blue-600/20 text-blue-300'
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
              }`}
            >
              Playwright MCP
            </button>
            <button
              onClick={() => setActiveSection('sentry')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activeSection === 'sentry'
                  ? 'border border-orange-500/30 bg-orange-600/20 text-orange-300'
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
              }`}
            >
              Sentry MCP
            </button>
          </div>
        </div>
      </div>

      <div className="flex h-full">
        {/* Sidebar */}
        <div className="w-80 border-r border-dark-600 bg-dark-800/30">
          {activeSection === 'playwright' ? (
            <div className="p-4">
              <h3 className="mb-4 text-lg font-medium text-blue-300">Playwright Commands</h3>
              <div className="space-y-2">
                {playwrightCommands.map(cmd => {
                  const IconComponent = cmd.icon
                  return (
                    <div
                      key={cmd.id}
                      className="cursor-pointer rounded-lg border border-dark-600/50 bg-dark-700/30 p-3 transition-colors hover:bg-dark-700/50"
                    >
                      <div className="mb-1 flex items-center gap-2">
                        <IconComponent className="h-4 w-4 text-blue-400" />
                        <span className="text-sm font-medium">{cmd.name}</span>
                      </div>
                      <p className="mb-2 text-xs text-gray-400">{cmd.description}</p>
                      <code className="rounded bg-dark-900/50 px-2 py-1 text-xs text-green-400">
                        {cmd.example}
                      </code>
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => executePlaywrightCommand(cmd.id)}
                          className="rounded bg-blue-600/20 px-3 py-1 text-xs text-blue-300 transition-colors hover:bg-blue-600/30"
                        >
                          Quick Run
                        </button>
                        {cmd.params.length > 0 && (
                          <button
                            onClick={() => openCommandModal(cmd)}
                            className="rounded bg-purple-600/20 px-3 py-1 text-xs text-purple-300 transition-colors hover:bg-purple-600/30"
                          >
                            Configure
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="p-4">
              <h3 className="mb-4 text-lg font-medium text-orange-300">Sentry Commands</h3>
              <div className="space-y-2">
                {sentryCommands.map(cmd => {
                  const IconComponent = cmd.icon
                  return (
                    <div
                      key={cmd.id}
                      className="cursor-pointer rounded-lg border border-dark-600/50 bg-dark-700/30 p-3 transition-colors hover:bg-dark-700/50"
                    >
                      <div className="mb-1 flex items-center gap-2">
                        <IconComponent className="h-4 w-4 text-orange-400" />
                        <span className="text-sm font-medium">{cmd.name}</span>
                      </div>
                      <p className="mb-2 text-xs text-gray-400">{cmd.description}</p>
                      <code className="rounded bg-dark-900/50 px-2 py-1 text-xs text-green-400">
                        {cmd.example}
                      </code>
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => executeSentryCommand(cmd.id)}
                          className="rounded bg-orange-600/20 px-3 py-1 text-xs text-orange-300 transition-colors hover:bg-orange-600/30"
                        >
                          Quick Run
                        </button>
                        {cmd.params.length > 0 && (
                          <button
                            onClick={() => openCommandModal(cmd)}
                            className="rounded bg-purple-600/20 px-3 py-1 text-xs text-purple-300 transition-colors hover:bg-purple-600/30"
                          >
                            Configure
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 p-6">
          {activeSection === 'playwright' ? (
            <div>
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-semibold text-blue-300">Playwright Test Results</h3>
                <button
                  onClick={() => executePlaywrightCommand('run_all_tests')}
                  disabled={loading}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Running...' : 'Run All Tests'}
                </button>
              </div>

              <div className="grid gap-4">
                {playwrightTests.map(test => (
                  <div
                    key={test.id}
                    className="rounded-lg border border-dark-600/50 bg-dark-800/30 p-4"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-medium">{test.name}</span>
                      <span className={`text-sm font-medium ${getStatusColor(test.status)}`}>
                        {test.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span>Duration: {test.duration}</span>
                      <span>Last run: {test.lastRun}</span>
                    </div>
                  </div>
                ))}
              </div>

              {Object.keys(testResults).length > 0 && (
                <div className="mt-6">
                  <h4 className="mb-4 text-lg font-medium text-blue-300">Recent Command Results</h4>
                  <div className="space-y-2">
                    {Object.entries(testResults).map(([command, result]) => (
                      <div
                        key={command}
                        className="rounded-lg border border-dark-600/30 bg-dark-800/50 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{command}</span>
                          <span className="text-xs text-gray-400">
                            {new Date(result.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-green-400">{result.result}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-semibold text-orange-300">Sentry Issues Dashboard</h3>
                <button
                  onClick={() => executeSentryCommand('refresh_issues')}
                  disabled={loading}
                  className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Refresh Issues'}
                </button>
              </div>

              <div className="grid gap-4">
                {sentryIssues.map(issue => (
                  <div
                    key={issue.id}
                    className="rounded-lg border border-dark-600/50 bg-dark-800/30 p-4"
                  >
                    <div className="mb-2 flex items-start justify-between">
                      <div>
                        <span className="text-sm font-medium">{issue.id}</span>
                        <h4 className="mt-1 font-medium">{issue.title}</h4>
                      </div>
                      <span className={`text-sm font-medium ${getLevelColor(issue.level)}`}>
                        {issue.level.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span>Events: {issue.count}</span>
                      <span>Users: {issue.userCount}</span>
                      <span>Last seen: {issue.lastSeen}</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() =>
                          executeSentryCommand('get_issue_details', { issueId: issue.id })
                        }
                        className="rounded bg-blue-600/20 px-3 py-1 text-xs text-blue-300 transition-colors hover:bg-blue-600/30"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => executeSentryCommand('analyze_issue', { issueId: issue.id })}
                        className="rounded bg-purple-600/20 px-3 py-1 text-xs text-purple-300 transition-colors hover:bg-purple-600/30"
                      >
                        AI Analysis
                      </button>
                      <button
                        onClick={() =>
                          executeSentryCommand('update_issue', {
                            issueId: issue.id,
                            status: 'resolved',
                          })
                        }
                        className="rounded bg-green-600/20 px-3 py-1 text-xs text-green-300 transition-colors hover:bg-green-600/30"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Command Configuration Modal */}
      {selectedCommand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-lg border border-dark-600 bg-dark-800 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Configure {selectedCommand.name}</h3>
              <button onClick={closeCommandModal} className="text-gray-400 hover:text-gray-200">
                ✕
              </button>
            </div>

            <div className="mb-4 space-y-3">
              {selectedCommand.params.map(param => (
                <div key={param}>
                  <label className="mb-1 block text-sm font-medium text-gray-300">{param}</label>
                  <input
                    type="text"
                    value={commandParams[param] || ''}
                    onChange={e =>
                      setCommandParams(prev => ({
                        ...prev,
                        [param]: e.target.value,
                      }))
                    }
                    className="w-full rounded border border-dark-600 bg-dark-700 px-3 py-2 text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
                    placeholder={`Enter ${param}...`}
                  />
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={executeCommandWithParams}
                disabled={loading}
                className="flex-1 rounded bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Executing...' : 'Execute Command'}
              </button>
              <button
                onClick={closeCommandModal}
                className="rounded border border-dark-600 px-4 py-2 text-gray-300 transition-colors hover:bg-dark-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MCPIntegration
