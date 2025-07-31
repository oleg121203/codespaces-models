import React, { useState, useEffect } from 'react'
import { useWorkflow } from '../contexts/WorkflowContext'
import workflowService from '../services/workflowService'
import { 
  Settings, 
  Database, 
  Key, 
  Globe, 
  Bell, 
  Shield,
  Save,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react'

const WorkflowSettings = ({ workflowId }) => {
  const { currentWorkflow, updateWorkflow } = useWorkflow()
  const [activeTab, setActiveTab] = useState('general')
  const [settings, setSettings] = useState({
    general: {
      name: '',
      description: '',
      tags: [],
      version: '1.0.0',
      autoSave: true,
      gridSize: 20,
      snapToGrid: true,
      showGrid: true
    },
    execution: {
      timeout: 300,
      retryAttempts: 3,
      retryDelay: 1000,
      parallelExecution: false,
      errorHandling: 'stop',
      logging: 'normal'
    },
    api: {
      webhookUrl: '',
      apiKeys: {},
      rateLimit: 100,
      allowedOrigins: []
    },
    security: {
      requireAuth: false,
      allowedUsers: [],
      permissions: {
        read: true,
        write: true,
        execute: true,
        share: false
      }
    },
    notifications: {
      onSuccess: false,
      onError: true,
      onStart: false,
      email: '',
      webhook: ''
    }
  })
  const [isSaving, setIsSaving] = useState(false)
  const [showApiKeys, setShowApiKeys] = useState({})
  const [systemStatus, setSystemStatus] = useState(null)

  const tabs = [
    { id: 'general', label: 'General', icon: Settings },
    { id: 'execution', label: 'Execution', icon: RefreshCw },
    { id: 'api', label: 'API & Integration', icon: Globe },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell }
  ]

  useEffect(() => {
    if (currentWorkflow) {
      setSettings(prev => ({
        ...prev,
        general: {
          ...prev.general,
          name: currentWorkflow.name || '',
          description: currentWorkflow.description || '',
          ...currentWorkflow.settings
        }
      }))
    }
  }, [currentWorkflow])

  useEffect(() => {
    loadSystemStatus()
  }, [])

  const loadSystemStatus = async () => {
    try {
      const status = await workflowService.getSystemStatus()
      setSystemStatus(status)
    } catch (error) {
      console.error('Failed to load system status:', error)
    }
  }

  const handleSettingChange = (category, key, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }))
  }

  const handleNestedSettingChange = (category, parentKey, childKey, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [parentKey]: {
          ...prev[category][parentKey],
          [childKey]: value
        }
      }
    }))
  }

  const handleSave = async () => {
    if (!currentWorkflow) return

    setIsSaving(true)
    try {
      const updatedWorkflow = {
        ...currentWorkflow,
        name: settings.general.name,
        description: settings.general.description,
        settings: {
          ...settings.general,
          execution: settings.execution,
          api: settings.api,
          security: settings.security,
          notifications: settings.notifications
        }
      }

      await updateWorkflow(updatedWorkflow)
      
      // Save to backend
      if (workflowId) {
        await workflowService.updateWorkflow(workflowId, updatedWorkflow)
      }
    } catch (error) {
      console.error('Failed to save settings:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const renderGeneralSettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Workflow Name
        </label>
        <input
          type="text"
          value={settings.general.name}
          onChange={(e) => handleSettingChange('general', 'name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Description
        </label>
        <textarea
          value={settings.general.description}
          onChange={(e) => handleSettingChange('general', 'description', e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Version
        </label>
        <input
          type="text"
          value={settings.general.version}
          onChange={(e) => handleSettingChange('general', 'version', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">Canvas Settings</h3>
        
        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-700">Auto Save</label>
            <p className="text-sm text-gray-500">Automatically save changes while editing</p>
          </div>
          <button
            onClick={() => handleSettingChange('general', 'autoSave', !settings.general.autoSave)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              settings.general.autoSave ? 'bg-blue-600' : 'bg-gray-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                settings.general.autoSave ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-700">Show Grid</label>
            <p className="text-sm text-gray-500">Display grid lines on canvas</p>
          </div>
          <button
            onClick={() => handleSettingChange('general', 'showGrid', !settings.general.showGrid)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              settings.general.showGrid ? 'bg-blue-600' : 'bg-gray-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                settings.general.showGrid ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-700">Snap to Grid</label>
            <p className="text-sm text-gray-500">Align nodes to grid when moving</p>
          </div>
          <button
            onClick={() => handleSettingChange('general', 'snapToGrid', !settings.general.snapToGrid)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              settings.general.snapToGrid ? 'bg-blue-600' : 'bg-gray-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                settings.general.snapToGrid ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Grid Size (px)
          </label>
          <input
            type="number"
            min="10"
            max="50"
            value={settings.general.gridSize}
            onChange={(e) => handleSettingChange('general', 'gridSize', parseInt(e.target.value))}
            className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>
    </div>
  )

  const renderExecutionSettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Execution Timeout (seconds)
        </label>
        <input
          type="number"
          min="30"
          max="3600"
          value={settings.execution.timeout}
          onChange={(e) => handleSettingChange('execution', 'timeout', parseInt(e.target.value))}
          className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className="text-sm text-gray-500 mt-1">Maximum time for workflow execution</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Retry Attempts
        </label>
        <input
          type="number"
          min="0"
          max="10"
          value={settings.execution.retryAttempts}
          onChange={(e) => handleSettingChange('execution', 'retryAttempts', parseInt(e.target.value))}
          className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className="text-sm text-gray-500 mt-1">Number of retry attempts on failure</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Retry Delay (ms)
        </label>
        <input
          type="number"
          min="100"
          max="10000"
          step="100"
          value={settings.execution.retryDelay}
          onChange={(e) => handleSettingChange('execution', 'retryDelay', parseInt(e.target.value))}
          className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className="text-sm text-gray-500 mt-1">Delay between retry attempts</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Error Handling
        </label>
        <select
          value={settings.execution.errorHandling}
          onChange={(e) => handleSettingChange('execution', 'errorHandling', e.target.value)}
          className="w-48 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="stop">Stop on Error</option>
          <option value="continue">Continue on Error</option>
          <option value="skip">Skip Failed Nodes</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Logging Level
        </label>
        <select
          value={settings.execution.logging}
          onChange={(e) => handleSettingChange('execution', 'logging', e.target.value)}
          className="w-48 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="minimal">Minimal</option>
          <option value="normal">Normal</option>
          <option value="detailed">Detailed</option>
          <option value="debug">Debug</option>
        </select>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <label className="text-sm font-medium text-gray-700">Parallel Execution</label>
          <p className="text-sm text-gray-500">Execute independent nodes in parallel</p>
        </div>
        <button
          onClick={() => handleSettingChange('execution', 'parallelExecution', !settings.execution.parallelExecution)}
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
            settings.execution.parallelExecution ? 'bg-blue-600' : 'bg-gray-200'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              settings.execution.parallelExecution ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    </div>
  )

  const renderSystemStatus = () => {
    if (!systemStatus) return null

    return (
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-3">System Status</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-gray-600">API Server</span>
            <div className="flex items-center">
              {systemStatus.api?.status === 'healthy' ? (
                <CheckCircle className="w-4 h-4 text-green-500 mr-1" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-500 mr-1" />
              )}
              <span className={systemStatus.api?.status === 'healthy' ? 'text-green-600' : 'text-red-600'}>
                {systemStatus.api?.status || 'Unknown'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Database</span>
            <div className="flex items-center">
              {systemStatus.database?.status === 'healthy' ? (
                <CheckCircle className="w-4 h-4 text-green-500 mr-1" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-500 mr-1" />
              )}
              <span className={systemStatus.database?.status === 'healthy' ? 'text-green-600' : 'text-red-600'}>
                {systemStatus.database?.status || 'Unknown'}
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Workflow Settings</h2>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Sidebar */}
        <div className="w-64 border-r border-gray-200 bg-gray-50">
          <div className="p-4">
            <nav className="space-y-1">
              {tabs.map(tab => {
                const IconComponent = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg ${
                      activeTab === tab.id
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <IconComponent className="w-4 h-4 mr-3" />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>
          
          {/* System Status */}
          <div className="p-4">
            {renderSystemStatus()}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'general' && renderGeneralSettings()}
          {activeTab === 'execution' && renderExecutionSettings()}
          {/* Add other tab contents as needed */}
        </div>
      </div>
    </div>
  )
}

export default WorkflowSettings
