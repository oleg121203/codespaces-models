import React, { useState, useRef } from 'react'
import { Search, Filter, SortAsc, SortDesc, Grid, List } from 'lucide-react'

const WorkflowLibrary = ({ workflows = [], onSelectWorkflow, onCreateNew }) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [sortBy, setSortBy] = useState('updated')
  const [sortOrder, setSortOrder] = useState('desc')
  const [viewMode, setViewMode] = useState('grid')
  const searchRef = useRef(null)

  const filteredWorkflows = workflows
    .filter(workflow => {
      if (filterType !== 'all' && workflow.type !== filterType) return false
      if (searchTerm && !workflow.name.toLowerCase().includes(searchTerm.toLowerCase())) return false
      return true
    })
    .sort((a, b) => {
      let aVal, bVal
      switch (sortBy) {
        case 'name':
          aVal = a.name.toLowerCase()
          bVal = b.name.toLowerCase()
          break
        case 'created':
          aVal = new Date(a.metadata?.createdAt || Date.now())
          bVal = new Date(b.metadata?.createdAt || Date.now())
          break
        case 'updated':
          aVal = new Date(a.metadata?.updatedAt || Date.now())
          bVal = new Date(b.metadata?.updatedAt || Date.now())
          break
        case 'nodes':
          aVal = a.nodes?.length || 0
          bVal = b.nodes?.length || 0
          break
        default:
          return 0
      }
      
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1
      } else {
        return aVal < bVal ? 1 : -1
      }
    })

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return 'Invalid date'
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch (error) {
      return 'Invalid date'
    }
  }

  const getTypeColor = (type) => {
    return type === 'agent_builder' 
      ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' 
      : 'bg-green-500/20 text-green-300 border-green-500/30'
  }

  const getTypeLabel = (type) => {
    return type === 'agent_builder' ? 'Agent' : 'Workflow'
  }

  return (
    <div className="h-full flex flex-col bg-gradient-dark">
      {/* Header */}
      <div className="p-6 border-b border-dark-600">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-white">Workflow Library</h2>
          <button
            onClick={onCreateNew}
            className="bg-gradient-accent text-white px-4 py-2 rounded-lg font-medium hover:shadow-glow transition-all"
          >
            Create New
          </button>
        </div>

        {/* Search and Filters */}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400 w-4 h-4" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search workflows..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-dark-400 focus:ring-2 focus:ring-accent-primary focus:border-accent-primary transition-all"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white focus:ring-2 focus:ring-accent-primary focus:border-accent-primary transition-all"
            title="Filter by workflow type"
          >
            <option value="all">All Types</option>
            <option value="agent_builder">Agents</option>
            <option value="workflow_builder">Workflows</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white focus:ring-2 focus:ring-accent-primary focus:border-accent-primary transition-all"
            title="Sort workflows by"
          >
            <option value="updated">Last Updated</option>
            <option value="created">Created Date</option>
            <option value="name">Name</option>
            <option value="nodes">Size</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="p-2 bg-dark-700 border border-dark-600 rounded-lg text-dark-300 hover:text-white hover:bg-dark-600 transition-all"
            title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
          >
            {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
          </button>

          <div className="flex border border-dark-600 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 transition-all ${viewMode === 'grid' ? 'bg-accent-primary text-white' : 'bg-dark-700 text-dark-300 hover:text-white hover:bg-dark-600'}`}
              title="Grid view"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 transition-all ${viewMode === 'list' ? 'bg-accent-primary text-white' : 'bg-dark-700 text-dark-300 hover:text-white hover:bg-dark-600'}`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="text-sm text-dark-400">
          {filteredWorkflows.length} of {workflows.length} workflows
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {filteredWorkflows.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-dark-400 mb-4">
              {searchTerm || filterType !== 'all' ? 'No workflows match your filters' : 'No workflows found'}
            </div>
            {(searchTerm || filterType !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setFilterType('all')
                  searchRef.current?.focus()
                }}
                className="text-accent-primary hover:text-accent-secondary font-medium transition-colors"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredWorkflows.map(workflow => (
              <div
                key={workflow.id}
                onClick={() => onSelectWorkflow(workflow)}
                className="bg-dark-800/50 backdrop-blur-sm rounded-lg border border-dark-600 p-4 hover:bg-dark-700/50 hover:border-accent-primary/50 hover:shadow-glow transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-medium text-white group-hover:text-accent-primary transition-colors truncate">
                    {workflow.name}
                  </h3>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getTypeColor(workflow.type)}`}>
                    {getTypeLabel(workflow.type)}
                  </span>
                </div>

                <p className="text-sm text-dark-300 mb-4 line-clamp-2">
                  {workflow.description || 'No description available'}
                </p>

                <div className="flex items-center justify-between text-xs text-dark-400 mb-2">
                  <span>{workflow.nodes?.length || 0} nodes</span>
                  <span>{workflow.connections?.length || 0} connections</span>
                </div>

                <div className="text-xs text-dark-500">
                  Updated {formatDate(workflow.metadata?.updatedAt)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredWorkflows.map(workflow => (
              <div
                key={workflow.id}
                onClick={() => onSelectWorkflow(workflow)}
                className="bg-dark-800/50 backdrop-blur-sm rounded-lg border border-dark-600 p-4 hover:bg-dark-700/50 hover:border-accent-primary/50 hover:shadow-glow transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white group-hover:text-accent-primary transition-colors truncate">
                        {workflow.name}
                      </h3>
                      <p className="text-sm text-dark-300 truncate">
                        {workflow.description || 'No description available'}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-6 text-sm text-dark-400">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getTypeColor(workflow.type)}`}>
                        {getTypeLabel(workflow.type)}
                      </span>
                      <span>{workflow.nodes?.length || 0} nodes</span>
                      <span>{workflow.connections?.length || 0} connections</span>
                      <span className="text-xs text-dark-500">
                        {formatDate(workflow.metadata?.updatedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default WorkflowLibrary
