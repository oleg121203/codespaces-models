import React, { useState } from 'react'
import { useProject } from '../contexts/ProjectContext'
import { 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Folder, 
  Calendar,
  GitBranch,
  Users,
  Clock
} from 'lucide-react'

function Projects() {
  const { projects, createProject, deleteProject } = useProject()
  const [searchTerm, setSearchTerm] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    template: 'blank'
  })

  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCreateProject = async (e) => {
    e.preventDefault()
    try {
      await createProject(newProject)
      setNewProject({ name: '', description: '', template: 'blank' })
      setShowCreateModal(false)
    } catch (error) {
      console.error('Failed to create project:', error)
    }
  }

  const templates = [
    { id: 'blank', name: 'Blank Project', description: 'Start from scratch' },
    { id: 'react', name: 'React App', description: 'React application template' },
    { id: 'api', name: 'API Server', description: 'REST API server template' },
    { id: 'fullstack', name: 'Full Stack', description: 'Complete web application' }
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-canvas-900 mb-2">Projects</h1>
          <p className="text-canvas-600">Manage and organize your development projects</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-canvas-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>
        <button className="btn btn-ghost">
          <Filter className="w-4 h-4 mr-2" />
          Filter
        </button>
      </div>

      {/* Projects Grid */}
      {filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <div key={project.id} className="card p-6 hover:shadow-lg transition-shadow cursor-pointer group">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Folder className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-canvas-900 group-hover:text-primary-600 transition-colors">
                      {project.name}
                    </h3>
                    <p className="text-sm text-canvas-500">
                      {project.canvases?.length || 0} canvases
                    </p>
                  </div>
                </div>
                <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-canvas-100 rounded">
                  <MoreHorizontal className="w-4 h-4 text-canvas-400" />
                </button>
              </div>

              <p className="text-canvas-600 text-sm mb-4 line-clamp-2">
                {project.description}
              </p>

              <div className="flex items-center justify-between text-sm text-canvas-500">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    <span>{new Date(project.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center">
                    <GitBranch className="w-4 h-4 mr-1" />
                    <span>main</span>
                  </div>
                </div>
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  <span>2h ago</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-canvas-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Users className="w-4 h-4 mr-1 text-canvas-400" />
                    <span className="text-sm text-canvas-500">Solo</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-canvas-500">Active</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Folder className="w-16 h-16 mx-auto text-canvas-300 mb-4" />
          <h3 className="text-lg font-medium text-canvas-900 mb-2">No projects found</h3>
          <p className="text-canvas-500 mb-6">
            {searchTerm ? 'Try adjusting your search terms' : 'Create your first project to get started'}
          </p>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Project
          </button>
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-canvas-900 mb-4">Create New Project</h2>
              
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-canvas-700 mb-2">
                    Project Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newProject.name}
                    onChange={(e) => setNewProject(prev => ({ ...prev, name: e.target.value }))}
                    className="input w-full"
                    placeholder="My Awesome Project"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-canvas-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={newProject.description}
                    onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                    className="input w-full h-20 resize-none"
                    placeholder="Brief description of your project..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-canvas-700 mb-2">
                    Template
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {templates.map((template) => (
                      <label
                        key={template.id}
                        className={`
                          cursor-pointer p-3 border rounded-lg transition-colors
                          ${newProject.template === template.id
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-canvas-200 hover:border-canvas-300'
                          }
                        `}
                      >
                        <input
                          type="radio"
                          name="template"
                          value={template.id}
                          checked={newProject.template === template.id}
                          onChange={(e) => setNewProject(prev => ({ ...prev, template: e.target.value }))}
                          className="sr-only"
                        />
                        <div className="text-sm font-medium text-canvas-900 mb-1">
                          {template.name}
                        </div>
                        <div className="text-xs text-canvas-500">
                          {template.description}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="btn btn-ghost"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Project
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Projects
