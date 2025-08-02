import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { Toaster } from 'react-hot-toast'
import { ErrorBoundary } from './components/ErrorBoundary'
import { WorkflowProvider } from './contexts/WorkflowContext'
import { LoadingSpinner } from './components/LoadingSpinner'
import { toastConfig } from './config/toast'

// 🚀 CODE SPLITTING - lazy loading компонентів
const WorkflowDashboard = lazy(() => import('./pages/WorkflowDashboard'))
const WorkflowCanvas = lazy(() => import('./components/WorkflowCanvas'))

// 🔒 SECURITY - CSP мета тег
const CSPMeta = () => (
  <meta 
    httpEquiv="Content-Security-Policy" 
    content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'" 
  />
)

function App() {
  return (
    <ErrorBoundary>
      <WorkflowProvider>
        <Router
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          {/* ♿ ACCESSIBILITY - skip navigation */}
          <a 
            href="#main-content" 
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-blue-600 focus:text-white focus:px-4 focus:py-2 focus:rounded"
          >
            Skip to main content
          </a>

          {/* 🎨 IMPROVED - semantic HTML + ARIA */}
          <div 
            role="application"
            aria-label="Workflow Canvas Application"
            className="min-h-screen bg-gradient-to-br from-canvas-50 to-canvas-100"
          >
            {/* 📢 ACCESSIBILITY - route announcements */}
            <div 
              id="route-announcer" 
              aria-live="polite" 
              aria-atomic="true" 
              className="sr-only"
            />

            <main id="main-content">
              {/* ⚡ PERFORMANCE - Suspense для lazy loading */}
              <Suspense fallback={<LoadingSpinner />}>
                <Routes>
                  <Route path="/" element={<WorkflowDashboard />} />
                  <Route path="/workflow/:id" element={<WorkflowCanvas />} />
                </Routes>
              </Suspense>
            </main>

            {/* 🎯 IMPROVED - конфігурація винесена у константи */}
            <Toaster {...toastConfig} />
          </div>
        </Router>
      </WorkflowProvider>
    </ErrorBoundary>
  )
}

export default App
