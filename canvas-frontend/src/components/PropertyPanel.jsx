import React, { useState, useEffect } from 'react'
import { X, Settings, Code, Database, Zap, FileText } from 'lucide-react'
import workflowService from '../services/workflowService'

const PropertyPanel = ({ selectedNodes, selectedConnections, onUpdateNode, canvasType }) => {
  const [activeTab, setActiveTab] = useState('properties')
  const [availableModels, setAvailableModels] = useState([])
  const [loadingModels, setLoadingModels] = useState(false)

  // Load available models on component mount
  useEffect(() => {
    const loadModels = async () => {
      setLoadingModels(true)
      try {
        const response = await workflowService.getAvailableModels()
        if (response.success && response.data && response.data.models) {
          setAvailableModels(response.data.models)
        }
      } catch (error) {
        console.error('Failed to load models:', error)
      } finally {
        setLoadingModels(false)
      }
    }

    loadModels()
  }, [])

  // Get unique providers from available models
  const getProviders = () => {
    const providers = [...new Set(availableModels.map(model => model.provider))]
    return providers.map(provider => ({
      value: provider,
      label:
        provider === 'github'
          ? 'GitHub Models'
          : provider === 'openai'
            ? 'OpenAI'
            : provider === 'anthropic'
              ? 'Anthropic'
              : provider.charAt(0).toUpperCase() + provider.slice(1),
    }))
  }

  // Get models filtered by provider
  const getModelsByProvider = provider => {
    return availableModels.filter(model => model.provider === provider)
  }

  if (selectedNodes.length === 0 && selectedConnections.length === 0) {
    return (
      <div className="flex h-full flex-col bg-dark-800/50 backdrop-blur-sm">
        <div className="border-b border-dark-600 p-4">
          <h3 className="text-lg font-semibold text-white">Properties</h3>
        </div>
        <div className="flex flex-1 items-center justify-center p-4">
          <div className="text-center text-dark-400">
            <Settings className="mx-auto mb-2 h-8 w-8 opacity-50" />
            <p className="text-sm">Select a node or connection to edit properties</p>
          </div>
        </div>
      </div>
    )
  }

  const node = selectedNodes[0] // For now, handle single selection

  const tabs = [
    { id: 'properties', label: 'Properties', icon: Settings },
    { id: 'config', label: 'Config', icon: Code },
    { id: 'data', label: 'Data', icon: Database },
    { id: 'templates', label: 'Templates', icon: FileText },
    { id: 'events', label: 'Events', icon: Zap },
  ]

  const renderNodeProperties = () => {
    if (!node) return null

    const updateNodeProperty = (path, value) => {
      const keys = path.split('.')
      const updatedNode = { ...node }
      let current = updatedNode

      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {}
        current = current[keys[i]]
      }

      current[keys[keys.length - 1]] = value
      onUpdateNode(node.id, updatedNode)
    }

    return (
      <div className="space-y-4">
        {/* Basic Properties */}
        <div>
          <label className="mb-1 block text-xs font-medium text-dark-200">Label</label>
          <input
            type="text"
            value={node.data.label || ''}
            onChange={e => updateNodeProperty('data.label', e.target.value)}
            className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-dark-200">Description</label>
          <textarea
            value={node.data.description || ''}
            onChange={e => updateNodeProperty('data.description', e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
          />
        </div>

        {/* Type-specific properties */}
        {renderTypeSpecificProperties()}
      </div>
    )
  }

  const renderTypeSpecificProperties = () => {
    if (!node) return null

    const updateNodeConfig = (key, value) => {
      onUpdateNode(node.id, {
        ...node,
        data: {
          ...node.data,
          config: {
            ...node.data.config,
            [key]: value,
          },
        },
      })
    }

    switch (node.type) {
      case 'model':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                Model Provider{' '}
                {loadingModels && <span className="text-xs text-accent-primary">(Loading...)</span>}
              </label>
              <select
                value={node.data.config?.provider || ''}
                onChange={e => updateNodeConfig('provider', e.target.value)}
                disabled={loadingModels}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary disabled:opacity-50"
              >
                <option value="">Select provider...</option>
                {getProviders().map(provider => (
                  <option key={provider.value} value={provider.value}>
                    {provider.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Model Name</label>
              <select
                value={node.data.config?.model || ''}
                onChange={e => updateNodeConfig('model', e.target.value)}
                disabled={loadingModels || !node.data.config?.provider}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary disabled:opacity-50"
              >
                <option value="">Select model...</option>
                {node.data.config?.provider &&
                  getModelsByProvider(node.data.config.provider).map(model => (
                    <option key={model.name} value={model.name}>
                      {model.displayName || model.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Temperature</label>
              <input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={node.data.config?.temperature || 0.7}
                onChange={e => updateNodeConfig('temperature', parseFloat(e.target.value))}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Max Tokens</label>
              <input
                type="number"
                min="1"
                max="4000"
                value={node.data.config?.maxTokens || 1000}
                onChange={e => updateNodeConfig('maxTokens', parseInt(e.target.value))}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )

      case 'prompt':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                Prompt Template
              </label>
              <textarea
                value={node.data.config?.template || ''}
                onChange={e => updateNodeConfig('template', e.target.value)}
                rows={6}
                placeholder="Enter your prompt template here..."
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Variables</label>
              <input
                type="text"
                value={node.data.config?.variables || ''}
                onChange={e => updateNodeConfig('variables', e.target.value)}
                placeholder="variable1, variable2, variable3"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )

      case 'function':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Function Code</label>
              <textarea
                value={node.data.config?.code || ''}
                onChange={e => updateNodeConfig('code', e.target.value)}
                rows={8}
                placeholder="function process(input) {\n  // Your code here\n  return output;\n}"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Language</label>
              <select
                value={node.data.config?.language || 'javascript'}
                onChange={e => updateNodeConfig('language', e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="typescript">TypeScript</option>
              </select>
            </div>
          </div>
        )

      case 'api_call':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">URL</label>
              <input
                type="url"
                value={node.data.config?.url || ''}
                onChange={e => updateNodeConfig('url', e.target.value)}
                placeholder="https://api.example.com/endpoint"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Method</label>
              <select
                value={node.data.config?.method || 'GET'}
                onChange={e => updateNodeConfig('method', e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Headers (JSON)</label>
              <textarea
                value={node.data.config?.headers || '{}'}
                onChange={e => updateNodeConfig('headers', e.target.value)}
                rows={3}
                placeholder='{"Content-Type": "application/json"}'
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )

      case 'data_source':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Source Type</label>
              <select
                value={node.data.config?.sourceType || 'csv'}
                onChange={e => updateNodeConfig('sourceType', e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              >
                <option value="csv">CSV File</option>
                <option value="json">JSON File</option>
                <option value="api">REST API</option>
                <option value="database">Database</option>
                <option value="excel">Excel File</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                Connection String / URL
              </label>
              <input
                type="text"
                value={node.data.config?.connection || ''}
                onChange={e => updateNodeConfig('connection', e.target.value)}
                placeholder="https://api.example.com/data or file path"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                Refresh Interval (seconds)
              </label>
              <input
                type="number"
                value={node.data.config?.refreshInterval || 60}
                onChange={e => updateNodeConfig('refreshInterval', parseInt(e.target.value))}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )

      case 'data_processor':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                Processing Type
              </label>
              <select
                value={node.data.config?.processingType || 'clean'}
                onChange={e => updateNodeConfig('processingType', e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              >
                <option value="clean">Data Cleaning</option>
                <option value="transform">Data Transformation</option>
                <option value="normalize">Data Normalization</option>
                <option value="validate">Data Validation</option>
                <option value="enrich">Data Enrichment</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                Processing Rules (JSON)
              </label>
              <textarea
                value={node.data.config?.rules || '{}'}
                onChange={e => updateNodeConfig('rules', e.target.value)}
                rows={5}
                placeholder='{"removeNulls": true, "trimWhitespace": true}'
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )

      case 'visualizer':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Chart Type</label>
              <select
                value={node.data.config?.chartType || 'bar'}
                onChange={e => updateNodeConfig('chartType', e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              >
                <option value="bar">Bar Chart</option>
                <option value="line">Line Chart</option>
                <option value="pie">Pie Chart</option>
                <option value="scatter">Scatter Plot</option>
                <option value="heatmap">Heatmap</option>
                <option value="table">Data Table</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">X-Axis Field</label>
              <input
                type="text"
                value={node.data.config?.xAxis || ''}
                onChange={e => updateNodeConfig('xAxis', e.target.value)}
                placeholder="Field name for X-axis"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Y-Axis Field</label>
              <input
                type="text"
                value={node.data.config?.yAxis || ''}
                onChange={e => updateNodeConfig('yAxis', e.target.value)}
                placeholder="Field name for Y-axis"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )

      case 'insight_generator':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Analysis Type</label>
              <select
                value={node.data.config?.analysisType || 'statistical'}
                onChange={e => updateNodeConfig('analysisType', e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              >
                <option value="statistical">Statistical Analysis</option>
                <option value="trend">Trend Analysis</option>
                <option value="anomaly">Anomaly Detection</option>
                <option value="correlation">Correlation Analysis</option>
                <option value="predictive">Predictive Analysis</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                AI Model for Insights
              </label>
              <select
                value={node.data.config?.aiModel || 'gpt-4o-mini'}
                onChange={e => updateNodeConfig('aiModel', e.target.value)}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              >
                <option value="gpt-4o-mini">GPT-4o Mini</option>
                <option value="gpt-4o">GPT-4o</option>
                <option value="claude-3-sonnet">Claude 3 Sonnet</option>
                <option value="claude-3-haiku">Claude 3 Haiku</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">
                Analysis Prompt
              </label>
              <textarea
                value={node.data.config?.prompt || ''}
                onChange={e => updateNodeConfig('prompt', e.target.value)}
                rows={4}
                placeholder="Analyze this data and provide key insights..."
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )

      default:
        return (
          <div className="text-sm text-dark-300">
            No specific configuration available for this node type.
          </div>
        )
    }
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'properties':
        return renderNodeProperties()
      case 'config':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Node ID</label>
              <input
                type="text"
                value={node?.id || ''}
                disabled
                className="w-full rounded-lg border border-dark-600 bg-dark-800/50 px-3 py-2 text-sm text-dark-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Node Type</label>
              <input
                type="text"
                value={node?.type || ''}
                disabled
                className="w-full rounded-lg border border-dark-600 bg-dark-800/50 px-3 py-2 text-sm text-dark-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Position</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={node?.position.x || 0}
                  onChange={e =>
                    onUpdateNode(node.id, {
                      ...node,
                      position: { ...node.position, x: parseInt(e.target.value) },
                    })
                  }
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  placeholder="X"
                />
                <input
                  type="number"
                  value={node?.position.y || 0}
                  onChange={e =>
                    onUpdateNode(node.id, {
                      ...node,
                      position: { ...node.position, y: parseInt(e.target.value) },
                    })
                  }
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  placeholder="Y"
                />
              </div>
            </div>
          </div>
        )
      case 'data':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Input Schema</label>
              <textarea
                value={JSON.stringify(node?.data.inputSchema || {}, null, 2)}
                onChange={e => {
                  try {
                    const schema = JSON.parse(e.target.value)
                    onUpdateNode(node.id, {
                      ...node,
                      data: { ...node.data, inputSchema: schema },
                    })
                  } catch (err) {
                    // Invalid JSON, ignore
                  }
                }}
                rows={6}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">Output Schema</label>
              <textarea
                value={JSON.stringify(node?.data.outputSchema || {}, null, 2)}
                onChange={e => {
                  try {
                    const schema = JSON.parse(e.target.value)
                    onUpdateNode(node.id, {
                      ...node,
                      data: { ...node.data, outputSchema: schema },
                    })
                  } catch (err) {
                    // Invalid JSON, ignore
                  }
                }}
                rows={6}
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )
      case 'events':
        return (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">On Success</label>
              <textarea
                value={node?.data.events?.onSuccess || ''}
                onChange={e =>
                  onUpdateNode(node.id, {
                    ...node,
                    data: {
                      ...node.data,
                      events: {
                        ...node.data.events,
                        onSuccess: e.target.value,
                      },
                    },
                  })
                }
                rows={3}
                placeholder="console.log('Node executed successfully')"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-dark-200">On Error</label>
              <textarea
                value={node?.data.events?.onError || ''}
                onChange={e =>
                  onUpdateNode(node.id, {
                    ...node,
                    data: {
                      ...node.data,
                      events: {
                        ...node.data.events,
                        onError: e.target.value,
                      },
                    },
                  })
                }
                rows={3}
                placeholder="console.error('Node execution failed', error)"
                className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 font-mono text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
              />
            </div>
          </div>
        )
      case 'templates':
        return (
          <div className="space-y-4">
            {/* Templates Library */}
            <div>
              <label className="mb-2 block text-xs font-medium text-dark-200">Node Templates</label>
              <div className="space-y-2">
                {/* Common node templates based on type */}
                {node?.type === 'model' && (
                  <>
                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">GPT-4 Chat Assistant</h4>
                        <button
                          onClick={() => {
                            const template = {
                              provider: 'openai',
                              model: 'gpt-4o',
                              temperature: 0.7,
                              maxTokens: 2048,
                              systemPrompt:
                                'You are a helpful AI assistant. Provide clear, accurate, and helpful responses.',
                              template: 'Answer the following question: {input}',
                            }
                            Object.entries(template).forEach(([key, value]) => {
                              updateNodeConfig(key, value)
                            })
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">
                        General-purpose chat assistant with balanced creativity
                      </p>
                    </div>

                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Code Assistant</h4>
                        <button
                          onClick={() => {
                            const template = {
                              provider: 'openai',
                              model: 'gpt-4o',
                              temperature: 0.1,
                              maxTokens: 4000,
                              systemPrompt:
                                'You are an expert programmer. Help with coding tasks, debugging, and code review.',
                              template: 'Review and improve this code: {input}',
                            }
                            Object.entries(template).forEach(([key, value]) => {
                              updateNodeConfig(key, value)
                            })
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">
                        Specialized for programming and technical tasks
                      </p>
                    </div>

                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Data Analyst</h4>
                        <button
                          onClick={() => {
                            const template = {
                              provider: 'openai',
                              model: 'gpt-4o',
                              temperature: 0.3,
                              maxTokens: 3000,
                              systemPrompt:
                                'You are a data analyst. Analyze data patterns, create insights, and provide recommendations.',
                              template: 'Analyze this data and provide insights: {input}',
                            }
                            Object.entries(template).forEach(([key, value]) => {
                              updateNodeConfig(key, value)
                            })
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">
                        Perfect for data analysis and reporting tasks
                      </p>
                    </div>
                  </>
                )}

                {node?.type === 'prompt' && (
                  <>
                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Simple Q&A</h4>
                        <button
                          onClick={() => {
                            updateNodeConfig('template', 'Question: {input}\nAnswer:')
                            updateNodeConfig('variables', 'input')
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">Basic question and answer format</p>
                    </div>

                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Summarization</h4>
                        <button
                          onClick={() => {
                            updateNodeConfig(
                              'template',
                              'Please summarize the following text in {length} sentences:\n\n{text}\n\nSummary:'
                            )
                            updateNodeConfig('variables', 'text, length')
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">Text summarization with custom length</p>
                    </div>

                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Creative Writing</h4>
                        <button
                          onClick={() => {
                            updateNodeConfig(
                              'template',
                              'Write a {style} story about {topic}. The story should be {length} and include:\n- {requirement1}\n- {requirement2}\n\nStory:'
                            )
                            updateNodeConfig(
                              'variables',
                              'style, topic, length, requirement1, requirement2'
                            )
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">
                        Creative writing with customizable parameters
                      </p>
                    </div>
                  </>
                )}

                {node?.type === 'function' && (
                  <>
                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">Data Transformer</h4>
                        <button
                          onClick={() => {
                            updateNodeConfig(
                              'code',
                              `function process(input) {
  // Transform the input data
  if (Array.isArray(input)) {
    return input.map(item => ({
      ...item,
      processed: true,
      timestamp: new Date().toISOString()
    }));
  }
  
  return {
    ...input,
    processed: true,
    timestamp: new Date().toISOString()
  };
}`
                            )
                            updateNodeConfig('language', 'javascript')
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">
                        Transform data objects with timestamps
                      </p>
                    </div>

                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">String Processor</h4>
                        <button
                          onClick={() => {
                            updateNodeConfig(
                              'code',
                              `function process(input) {
  // Process string input
  if (typeof input === 'string') {
    return {
      original: input,
      length: input.length,
      words: input.split(' ').length,
      uppercase: input.toUpperCase(),
      lowercase: input.toLowerCase(),
      reversed: input.split('').reverse().join('')
    };
  }
  
  return { error: 'Input must be a string' };
}`
                            )
                            updateNodeConfig('language', 'javascript')
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">Analyze and transform text strings</p>
                    </div>

                    <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-medium text-white">API Data Validator</h4>
                        <button
                          onClick={() => {
                            updateNodeConfig(
                              'code',
                              `function process(input) {
  // Validate API data structure
  const requiredFields = ['id', 'name', 'email'];
  const errors = [];
  
  requiredFields.forEach(field => {
    if (!input[field]) {
      errors.push(\`Missing required field: \${field}\`);
    }
  });
  
  return {
    isValid: errors.length === 0,
    errors: errors,
    data: input
  };
}`
                            )
                            updateNodeConfig('language', 'javascript')
                          }}
                          className="rounded bg-accent-primary px-2 py-1 text-xs text-white transition-colors hover:bg-accent-primary/80"
                        >
                          Apply
                        </button>
                      </div>
                      <p className="text-xs text-dark-300">Validate data structure for APIs</p>
                    </div>
                  </>
                )}

                {/* General templates for other node types */}
                {!['model', 'prompt', 'function'].includes(node?.type) && (
                  <div className="rounded-lg border border-dark-600 bg-dark-700/30 p-3">
                    <div className="py-4 text-center">
                      <div className="mb-2 text-sm text-dark-300">No templates available</div>
                      <p className="text-xs text-dark-400">
                        Templates for {node?.type} nodes will be added soon
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Custom Template Creation */}
            <div className="border-t border-dark-600 pt-4">
              <label className="mb-2 block text-xs font-medium text-dark-200">
                Save Custom Template
              </label>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Template name..."
                  className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
                />
                <textarea
                  placeholder="Template description..."
                  rows={2}
                  className="w-full rounded-lg border border-dark-600 bg-dark-700/50 px-3 py-2 text-sm text-white placeholder-dark-300 focus:border-accent-primary focus:ring-2 focus:ring-accent-primary"
                />
                <button className="w-full rounded-lg bg-dark-600 px-3 py-2 text-sm text-white transition-colors hover:bg-dark-500">
                  Save as Template
                </button>
              </div>
            </div>
          </div>
        )
      default:
        return null
    }
  }

  // Define updateNodeConfig function for templates
  const updateNodeConfig = (key, value) => {
    if (!node) return
    onUpdateNode(node.id, {
      ...node,
      data: {
        ...node.data,
        config: {
          ...node.data.config,
          [key]: value,
        },
      },
    })
  }

  return (
    <div className="flex h-full flex-col bg-dark-800/50 backdrop-blur-sm">
      {/* Header */}
      <div className="border-b border-dark-600 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">
            {selectedNodes.length > 0 ? 'Node Properties' : 'Connection Properties'}
          </h3>
          {node && (
            <div className="rounded bg-dark-700 px-2 py-1 text-xs text-dark-300">{node.type}</div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-dark-600">
        {tabs.map(tab => {
          const IconComponent = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-1 flex-col items-center gap-1 border-b-2 px-3 py-2 text-xs font-medium transition-all ${
                activeTab === tab.id
                  ? 'border-accent-primary bg-accent-primary/10 text-accent-primary'
                  : 'border-transparent text-dark-300 hover:bg-dark-700/50 hover:text-white'
              }`}
            >
              <IconComponent className="h-3 w-3" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="text-dark-200">{renderTabContent()}</div>
      </div>
    </div>
  )
}

export default PropertyPanel
