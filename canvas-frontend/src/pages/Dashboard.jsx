// React import removed - using JSX transform
import { useCanvas } from '../contexts/CanvasContext'
import { useProject } from '../contexts/ProjectContext'
import { 
  Plus, 
  Clock, 
  Users, 
  GitBranch, 
  Activity,
  Folder,
  Palette,
  Code,
  Zap
} from 'lucide-react'

function Dashboard() {
  const { canvas, templates } = useCanvas()
  const { projects } = useProject()

  // Create a mock canvases array from available data
  const canvases = canvas ? [canvas] : []
  const recentCanvases = canvases.slice(0, 6)
  const recentProjects = (projects || []).slice(0, 6)

  const stats = [
    {
      name: 'Active Projects',
      value: (projects || []).length,
      icon: Folder,
      color: 'text-blue-600',
      bg: 'bg-blue-100'
    },
    {
      name: 'Canvas Designs',
      value: canvases.length,
      icon: Palette,
      color: 'text-purple-600',
      bg: 'bg-purple-100'
    },
    {
      name: 'Code Generated',
      value: '23.5k',
      icon: Code,
      color: 'text-green-600',
      bg: 'bg-green-100'
    },
    {
      name: 'Active Sessions',
      value: '8',
      icon: Activity,
      color: 'text-orange-600',
      bg: 'bg-orange-100'
    }
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-canvas-900 mb-2">
          Welcome to Canvas MCP
        </h1>
        <p className="text-canvas-600">
          Visual development platform for creating and managing your projects
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.name} className="card p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center">
                <div className={`p-2 rounded-lg ${stat.bg}`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-canvas-600">{stat.name}</p>
                  <p className="text-2xl font-bold text-canvas-900">{stat.value}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="card p-6 border-2 border-dashed border-canvas-300 hover:border-primary-400 transition-colors cursor-pointer group">
          <div className="text-center">
            <div className="mx-auto w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary-200 transition-colors">
              <Plus className="w-6 h-6 text-primary-600" />
            </div>
            <h3 className="text-lg font-semibold text-canvas-900 mb-2">New Project</h3>
            <p className="text-canvas-600 text-sm">Start a new project with predefined templates</p>
          </div>
        </div>

        <div className="card p-6 border-2 border-dashed border-canvas-300 hover:border-purple-400 transition-colors cursor-pointer group">
          <div className="text-center">
            <div className="mx-auto w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-purple-200 transition-colors">
              <Palette className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-canvas-900 mb-2">New Canvas</h3>
            <p className="text-canvas-600 text-sm">Create a visual canvas design from scratch</p>
          </div>
        </div>

        <div className="card p-6 border-2 border-dashed border-canvas-300 hover:border-green-400 transition-colors cursor-pointer group">
          <div className="text-center">
            <div className="mx-auto w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-green-200 transition-colors">
              <Zap className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-canvas-900 mb-2">Generate Code</h3>
            <p className="text-canvas-600 text-sm">Generate code from your canvas designs</p>
          </div>
        </div>
      </div>

      {/* Recent Projects and Canvases */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Projects */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-canvas-900">Recent Projects</h2>
            <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View all
            </button>
          </div>
          <div className="space-y-3">
            {recentProjects.length > 0 ? (
              recentProjects.map((project) => (
                <div key={project.id} className="card p-4 hover:shadow-md transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Folder className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-canvas-900">{project.name}</h3>
                        <p className="text-sm text-canvas-500">{project.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-sm text-canvas-500 mb-1">
                        <Clock className="w-4 h-4 mr-1" />
                        <span>2h ago</span>
                      </div>
                      <div className="flex items-center text-sm text-canvas-500">
                        <GitBranch className="w-4 h-4 mr-1" />
                        <span>main</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-canvas-500">
                <Folder className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No projects yet. Create your first project!</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Canvases */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-canvas-900">Recent Canvases</h2>
            <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View all
            </button>
          </div>
          <div className="space-y-3">
            {recentCanvases.length > 0 ? (
              recentCanvases.map((canvas) => (
                <div key={canvas.id} className="card p-4 hover:shadow-md transition-shadow cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <Palette className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-canvas-900">{canvas.name}</h3>
                        <p className="text-sm text-canvas-500">
                          {canvas.elements?.length || 0} elements
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-sm text-canvas-500 mb-1">
                        <Clock className="w-4 h-4 mr-1" />
                        <span>1h ago</span>
                      </div>
                      <div className="flex items-center text-sm text-canvas-500">
                        <Users className="w-4 h-4 mr-1" />
                        <span>Solo</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-canvas-500">
                <Palette className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No canvases yet. Create your first canvas!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
