import { useState } from 'react'
import { X, Edit3, Trash2, Info, Zap } from 'lucide-react'

const ConnectionEditor = ({ connection, nodes, onUpdate, onDelete, onClose }) => {
  const [localConnection, setLocalConnection] = useState({ ...connection })
  const [isDirty, setIsDirty] = useState(false)

  const sourceNode = nodes.find(n => n.id === connection.sourceId)
  const targetNode = nodes.find(n => n.id === connection.targetId)

  const handleUpdate = updates => {
    setLocalConnection(prev => ({ ...prev, ...updates }))
    setIsDirty(true)
  }

  const handleSave = () => {
    onUpdate(localConnection)
    setIsDirty(false)
  }

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this connection?')) {
      onDelete(connection.id)
      onClose()
    }
  }

  const dataTypeOptions = [
    { value: 'any', label: 'Any', color: 'gray' },
    { value: 'string', label: 'String', color: 'purple' },
    { value: 'number', label: 'Number', color: 'blue' },
    { value: 'boolean', label: 'Boolean', color: 'amber' },
    { value: 'object', label: 'Object', color: 'cyan' },
    { value: 'array', label: 'Array', color: 'lime' },
  ]

  const getDataTypeColor = type => {
    const option = dataTypeOptions.find(opt => opt.value === type)
    return option?.color || 'gray'
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-md rounded-lg border border-gray-700 bg-gray-800 p-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Zap className="h-5 w-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-white">Connection Editor</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 transition-colors hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Connection Info */}
        <div className="mb-6 rounded-lg bg-gray-900 p-4">
          <div className="mb-2 flex items-center space-x-2 text-sm text-gray-300">
            <Info className="h-4 w-4" />
            <span>Connection Details</span>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Source:</span>
              <span className="text-white">
                {sourceNode?.data?.label || sourceNode?.type}
                <span className="ml-1 text-gray-500">→ {localConnection.sourcePort}</span>
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Target:</span>
              <span className="text-white">
                {targetNode?.data?.label || targetNode?.type}
                <span className="ml-1 text-gray-500">→ {localConnection.targetPort}</span>
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">ID:</span>
              <span className="font-mono text-xs text-gray-500">{connection.id}</span>
            </div>
          </div>
        </div>

        {/* Properties */}
        <div className="mb-6 space-y-4">
          {/* Label */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">Label</label>
            <input
              type="text"
              value={localConnection.label || ''}
              onChange={e => handleUpdate({ label: e.target.value })}
              placeholder="Connection label (optional)"
              className="w-full rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Data Type */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">Data Type</label>
            <select
              value={localConnection.dataType || 'any'}
              onChange={e => handleUpdate({ dataType: e.target.value })}
              className="w-full rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
            >
              {dataTypeOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Current Value (if exists) */}
          {localConnection.value !== null && localConnection.value !== undefined && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">Current Value</label>
              <div className="rounded-lg border border-gray-600 bg-gray-900 px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-white">
                    {typeof localConnection.value === 'string' && localConnection.value.length > 50
                      ? localConnection.value.substring(0, 50) + '...'
                      : String(localConnection.value)}
                  </span>
                  <span
                    className={`rounded px-2 py-1 text-xs text-${getDataTypeColor(localConnection.dataType)}-400 bg-${getDataTypeColor(localConnection.dataType)}-900`}
                  >
                    {typeof localConnection.value}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Style Options */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">Style</label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={localConnection.style?.dashed || false}
                  onChange={e =>
                    handleUpdate({
                      style: { ...localConnection.style, dashed: e.target.checked },
                    })
                  }
                  className="rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-300">Dashed line</span>
              </label>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between border-t border-gray-700 pt-4">
          <button
            onClick={handleDelete}
            className="flex items-center space-x-2 rounded-lg bg-red-600 px-4 py-2 text-white transition-colors hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="rounded-lg bg-gray-600 px-4 py-2 text-white transition-colors hover:bg-gray-700"
            >
              Cancel
            </button>
            {isDirty && (
              <button
                onClick={handleSave}
                className="flex items-center space-x-2 rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700"
              >
                <Edit3 className="h-4 w-4" />
                <span>Save</span>
              </button>
            )}
          </div>
        </div>

        {/* Metadata */}
        <div className="mt-4 border-t border-gray-700 pt-4">
          <div className="space-y-1 text-xs text-gray-500">
            <div>Created: {new Date(localConnection.metadata?.createdAt).toLocaleString()}</div>
            {localConnection.metadata?.lastUpdated && (
              <div>Updated: {new Date(localConnection.metadata.lastUpdated).toLocaleString()}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ConnectionEditor
