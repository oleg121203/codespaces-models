// React import removed - using JSX transform
import { Outlet, Link, useLocation } from 'react-router-dom'
import { 
  Home, 
  FolderOpen, 
  Palette, 
  Settings, 
  GitBranch,
  Zap
} from 'lucide-react'

function Layout() {
  const location = useLocation()

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true
    if (path !== '/' && location.pathname.startsWith(path)) return true
    return false
  }

  const navigation = [
    { name: 'Workflows', href: '/', icon: Home },
    { name: 'Projects', href: '/projects', icon: FolderOpen },
    { name: 'Templates', href: '/templates', icon: Palette },
  ]

  return (
    <div className="min-h-screen bg-canvas-50">
      {/* Header */}
      <header className="bg-white border-b border-canvas-200 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-canvas-900">Canvas MCP</h1>
                <p className="text-xs text-canvas-500">Visual Development Platform</p>
              </div>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center space-x-1">
            {navigation.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`
                    flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors
                    ${isActive(item.href)
                      ? 'bg-primary-100 text-primary-700'
                      : 'text-canvas-600 hover:text-canvas-900 hover:bg-canvas-100'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center space-x-3">
            <button className="btn btn-ghost btn-sm">
              <Settings className="w-4 h-4" />
            </button>
            <div className="flex items-center space-x-2 text-sm text-canvas-500">
              <GitBranch className="w-4 h-4" />
              <span>v1.0.0</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Mobile Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-canvas-200 px-4 py-2">
        <div className="flex justify-around">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`
                  flex flex-col items-center space-y-1 px-3 py-2 rounded-md text-xs font-medium transition-colors
                  ${isActive(item.href)
                    ? 'text-primary-700'
                    : 'text-canvas-600'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

export default Layout
