import React, { useState, useEffect } from 'react'
import { useCanvas } from '../contexts/CanvasContext'
import { 
  Plus, 
  Search, 
  Palette, 
  Copy, 
  Star,
  Download,
  MoreHorizontal,
  Layout,
  Smartphone,
  Monitor,
  Code
} from 'lucide-react'
import { api } from '../services/api'

function Templates() {
  const { createCanvasFromTemplate } = useCanvas()
  const [templates, setTemplates] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = async () => {
    try {
      const response = await api.getTemplates()
      setTemplates(response.templates || [])
    } catch (error) {
      console.error('Failed to load templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const categories = [
    { id: 'all', name: 'All Templates', icon: Layout },
    { id: 'web', name: 'Web Apps', icon: Monitor },
    { id: 'mobile', name: 'Mobile', icon: Smartphone },
    { id: 'api', name: 'API Design', icon: Code },
    { id: 'ui', name: 'UI Components', icon: Palette }
  ]

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleUseTemplate = async (template) => {
    try {
      await createCanvasFromTemplate(template.id)
      // Could redirect to canvas editor here
    } catch (error) {
      console.error('Failed to create canvas from template:', error)
    }
  }

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="animate-pulse">
          <div className="h-8 bg-canvas-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-canvas-200 rounded w-1/2 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card p-6">
                <div className="h-32 bg-canvas-200 rounded mb-4"></div>
                <div className="h-4 bg-canvas-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-canvas-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-canvas-900 mb-2">Templates</h1>
          <p className="text-canvas-600">Start your project with professionally designed templates</p>
        </div>
        <button className="btn btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Create Template
        </button>
      </div>

      {/* Search and Categories */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-canvas-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>
        
        <div className="flex items-center space-x-2 overflow-x-auto">
          {categories.map((category) => {
            const Icon = category.icon
            return (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`
                  flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors
                  ${selectedCategory === category.id
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-canvas-600 hover:text-canvas-900 hover:bg-canvas-100'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                <span>{category.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <div key={template.id} className="card overflow-hidden hover:shadow-lg transition-shadow group">
              {/* Template Preview */}
              <div className="relative bg-canvas-100 h-48 overflow-hidden">
                {template.preview ? (
                  <img 
                    src={template.preview} 
                    alt={template.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Palette className="w-12 h-12 text-canvas-300" />
                  </div>
                )}
                
                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => handleUseTemplate(template)}
                      className="btn btn-primary btn-sm"
                    >
                      Use Template
                    </button>
                    <button className="btn btn-ghost btn-sm text-white hover:text-canvas-900">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Template Badge */}
                {template.featured && (
                  <div className="absolute top-3 left-3">
                    <div className="bg-yellow-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center">
                      <Star className="w-3 h-3 mr-1" />
                      Featured
                    </div>
                  </div>
                )}

                {/* More Options */}
                <button className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-white rounded hover:bg-canvas-50">
                  <MoreHorizontal className="w-4 h-4 text-canvas-600" />
                </button>
              </div>

              {/* Template Info */}
              <div className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-canvas-900 mb-1">{template.name}</h3>
                    <p className="text-sm text-canvas-500 capitalize">{template.category}</p>
                  </div>
                  <div className="flex items-center text-sm text-canvas-500">
                    <Download className="w-4 h-4 mr-1" />
                    <span>{template.downloads || 0}</span>
                  </div>
                </div>

                <p className="text-canvas-600 text-sm mb-4 line-clamp-2">
                  {template.description}
                </p>

                {/* Template Tags */}
                {template.tags && template.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {template.tags.slice(0, 3).map((tag, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-canvas-100 text-canvas-600 text-xs rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                    {template.tags.length > 3 && (
                      <span className="text-xs text-canvas-500">
                        +{template.tags.length - 3} more
                      </span>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => handleUseTemplate(template)}
                    className="btn btn-primary btn-sm flex-1"
                  >
                    Use Template
                  </button>
                  <button className="btn btn-ghost btn-sm">
                    Preview
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Palette className="w-16 h-16 mx-auto text-canvas-300 mb-4" />
          <h3 className="text-lg font-medium text-canvas-900 mb-2">No templates found</h3>
          <p className="text-canvas-500 mb-6">
            {searchTerm || selectedCategory !== 'all' 
              ? 'Try adjusting your search or category filters' 
              : 'No templates available yet'
            }
          </p>
          {(searchTerm || selectedCategory !== 'all') && (
            <button 
              onClick={() => {
                setSearchTerm('')
                setSelectedCategory('all')
              }}
              className="btn btn-ghost"
            >
              Clear Filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default Templates
