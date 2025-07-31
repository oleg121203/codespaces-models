import React, { useState } from 'react'
import { X, Settings, Code, Database, Zap } from 'lucide-react'

const PropertyPanel = ({ 
  selectedNodes, 
  selectedConnections, 
  onUpdateNode, 
  canvasType 
}) => {
  const [activeTab, setActiveTab] = useState('properties')

  if (selectedNodes.length === 0 && selectedConnections.length === 0) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-sm font-medium text-gray-900">Properties</h3>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center text-gray-500">
            <Settings className="w-8 h-8 mx-auto mb-2 opacity-50" />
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
    { id: 'events', label: 'Events', icon: Zap }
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
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Label
          </label>
          <input
            type="text"
            value={node.data.label || ''}
            onChange={(e) => updateNodeProperty('data.label', e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            value={node.data.description || ''}
            onChange={(e) => updateNodeProperty('data.description', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
            [key]: value
          }
        }
      })
    }

    switch (node.type) {
      case 'model':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Model Provider
              </label>
              <select
                value={node.data.config?.provider || 'openai'}
                onChange={(e) => updateNodeConfig('provider', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="github">GitHub Models</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Model Name
              </label>
              <select
                value={node.data.config?.model || 'gpt-4o-mini'}
                onChange={(e) => updateNodeConfig('model', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="gpt-4o-mini">GPT-4o Mini</option>
                <option value="gpt-4o">GPT-4o</option>
                <option value="claude-3-sonnet">Claude 3 Sonnet</option>
                <option value="claude-3-haiku">Claude 3 Haiku</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Temperature
              </label>
              <input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={node.data.config?.temperature || 0.7}
                onChange={(e) => updateNodeConfig('temperature', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Max Tokens
              </label>
              <input
                type="number"
                min="1"
                max="4000"
                value={node.data.config?.maxTokens || 1000}
                onChange={(e) => updateNodeConfig('maxTokens', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        )

      case 'prompt':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Prompt Template
              </label>
              <textarea
                value={node.data.config?.template || ''}
                onChange={(e) => updateNodeConfig('template', e.target.value)}
                rows={6}
                placeholder="Enter your prompt template here..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Variables
              </label>
              <input
                type="text"
                value={node.data.config?.variables || ''}
                onChange={(e) => updateNodeConfig('variables', e.target.value)}
                placeholder="variable1, variable2, variable3"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        )

      case 'function':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Function Code
              </label>
              <textarea
                value={node.data.config?.code || ''}
                onChange={(e) => updateNodeConfig('code', e.target.value)}
                rows={8}
                placeholder="function process(input) {\n  // Your code here\n  return output;\n}"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Language
              </label>
              <select
                value={node.data.config?.language || 'javascript'}
                onChange={(e) => updateNodeConfig('language', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
              <label className="block text-xs font-medium text-gray-700 mb-1">
                URL
              </label>
              <input
                type="url"
                value={node.data.config?.url || ''}
                onChange={(e) => updateNodeConfig('url', e.target.value)}
                placeholder="https://api.example.com/endpoint"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Method
              </label>
              <select
                value={node.data.config?.method || 'GET'}
                onChange={(e) => updateNodeConfig('method', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Headers (JSON)
              </label>
              <textarea
                value={node.data.config?.headers || '{}'}
                onChange={(e) => updateNodeConfig('headers', e.target.value)}
                rows={3}
                placeholder='{"Content-Type": "application/json"}'
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              />
            </div>
          </div>
        )

      default:
        return (
          <div className="text-sm text-gray-500">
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
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Node ID
              </label>
              <input
                type="text"
                value={node?.id || ''}
                disabled
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Node Type
              </label>
              <input
                type="text"
                value={node?.type || ''}
                disabled
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Position
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={node?.position.x || 0}
                  onChange={(e) => onUpdateNode(node.id, {
                    ...node,
                    position: { ...node.position, x: parseInt(e.target.value) }
                  })}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  placeholder="X"
                />
                <input
                  type="number"
                  value={node?.position.y || 0}
                  onChange={(e) => onUpdateNode(node.id, {
                    ...node,
                    position: { ...node.position, y: parseInt(e.target.value) }
                  })}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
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
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Input Schema
              </label>
              <textarea
                value={JSON.stringify(node?.data.inputSchema || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const schema = JSON.parse(e.target.value)
                    onUpdateNode(node.id, {
                      ...node,
                      data: { ...node.data, inputSchema: schema }
                    })
                  } catch (err) {
                    // Invalid JSON, ignore
                  }
                }}
                rows={6}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Output Schema
              </label>
              <textarea
                value={JSON.stringify(node?.data.outputSchema || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const schema = JSON.parse(e.target.value)
                    onUpdateNode(node.id, {
                      ...node,
                      data: { ...node.data, outputSchema: schema }
                    })
                  } catch (err) {
                    // Invalid JSON, ignore
                  }
                }}
                rows={6}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono"
              />
            </div>
          </div>
        )
      case 'events':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                On Success
              </label>
              <textarea
                value={node?.data.events?.onSuccess || ''}
                onChange={(e) => onUpdateNode(node.id, {
                  ...node,
                  data: {
                    ...node.data,
                    events: {
                      ...node.data.events,
                      onSuccess: e.target.value
                    }
                  }
                })}
                rows={3}
                placeholder="console.log('Node executed successfully')"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                On Error
              </label>
              <textarea
                value={node?.data.events?.onError || ''}
                onChange={(e) => onUpdateNode(node.id, {
                  ...node,
                  data: {
                    ...node.data,
                    events: {
                      ...node.data.events,
                      onError: e.target.value
                    }
                  }
                })}
                rows={3}
                placeholder="console.error('Node execution failed', error)"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono"
              />
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900">
            {selectedNodes.length > 0 ? 'Node Properties' : 'Connection Properties'}
          </h3>
          {node && (
            <div className="text-xs text-gray-500">
              {node.type}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {tabs.map(tab => {
          const IconComponent = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 bg-blue-50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <IconComponent className="w-3 h-3 mx-auto mb-1" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {renderTabContent()}
      </div>
    </div>
  )
}

export default PropertyPanel
