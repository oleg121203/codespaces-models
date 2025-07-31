import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import CanvasEditor from './pages/CanvasEditor'
import Projects from './pages/Projects'
import Templates from './pages/Templates'
import WorkflowDashboard from './pages/WorkflowDashboard'
import WorkflowEditor from './pages/WorkflowEditor'
import { CanvasProvider } from './contexts/CanvasContext'
import { ProjectProvider } from './contexts/ProjectContext'
import { WorkflowProvider } from './contexts/WorkflowContext'

function App() {
  return (
    <ProjectProvider>
      <CanvasProvider>
        <WorkflowProvider>
          <Router
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <div className="app">
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<WorkflowDashboard />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="projects" element={<Projects />} />
                  <Route path="templates" element={<Templates />} />
                  <Route path="canvas/:canvasId" element={<CanvasEditor />} />
                  <Route path="project/:projectId/canvas" element={<CanvasEditor />} />
                  <Route path="workflow/:id" element={<WorkflowEditor />} />
                </Route>
              </Routes>
            <Toaster 
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#ffffff',
                  color: '#1e293b',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '14px',
                },
                success: {
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#ffffff',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#ffffff',
                  },
                },
              }}
            />
          </div>
        </Router>
        </WorkflowProvider>
      </CanvasProvider>
    </ProjectProvider>
  )
}

export default App
