import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import WorkflowDashboard from './pages/WorkflowDashboard'
import WorkflowCanvas from './components/WorkflowCanvas'
import { WorkflowProvider } from './contexts/WorkflowContext'

function App() {
  return (
    <WorkflowProvider>
      <Router
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <div className="min-h-screen bg-gradient-dark">
          <Routes>
            <Route path="/" element={<WorkflowDashboard />} />
            <Route path="/workflow/:id" element={<WorkflowCanvas />} />
          </Routes>
          <Toaster 
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                background: '#1f2937',
                color: '#f3f4f6',
                border: '1px solid #374151',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '500',
              },
              success: {
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#1f2937',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#1f2937',
                },
              },
            }}
          />
        </div>
      </Router>
    </WorkflowProvider>
  )
}

export default App
