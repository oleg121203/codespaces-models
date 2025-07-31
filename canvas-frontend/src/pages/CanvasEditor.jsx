import React, { useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useCanvas } from '../contexts/CanvasContext'
import { 
  Save, 
  Download, 
  Undo, 
  Redo, 
  ZoomIn, 
  ZoomOut, 
  Move, 
  Square, 
  Circle, 
  Type, 
  Image, 
  ArrowLeft,
  Play,
  Settings,
  Layers,
  Palette
} from 'lucide-react'

function CanvasEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentCanvas, updateCanvas, addElement, selectedElements, selectElement } = useCanvas()
  const canvasRef = useRef(null)
  const [tool, setTool] = useState('select')
  const [zoom, setZoom] = useState(100)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  const tools = [
    { id: 'select', name: 'Select', icon: Move },
    { id: 'rectangle', name: 'Rectangle', icon: Square },
    { id: 'circle', name: 'Circle', icon: Circle },
    { id: 'text', name: 'Text', icon: Type },
    { id: 'image', name: 'Image', icon: Image },
  ]

  const handleCanvasClick = useCallback((e) => {
    if (tool === 'select') return

    const rect = canvasRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (100 / zoom)
    const y = (e.clientY - rect.top) * (100 / zoom)

    const newElement = {
      id: Date.now().toString(),
      type: tool,
      x,
      y,
      width: tool === 'text' ? 200 : 100,
      height: tool === 'text' ? 40 : 100,
      properties: {
        fill: tool === 'text' ? 'transparent' : '#3B82F6',
        stroke: '#1E40AF',
        strokeWidth: 2,
        text: tool === 'text' ? 'Edit me' : undefined,
        fontSize: tool === 'text' ? 16 : undefined,
        fontFamily: tool === 'text' ? 'Inter' : undefined,
        color: tool === 'text' ? '#1F2937' : undefined
      }
    }

    addElement(newElement)
    setTool('select')
  }, [tool, zoom, addElement])

  const handleMouseDown = (e, element) => {
    if (tool !== 'select') return
    
    setIsDragging(true)
    setDragStart({
      x: e.clientX - element.x * (zoom / 100),
      y: e.clientY - element.y * (zoom / 100)
    })
    selectElement(element.id)
    e.stopPropagation()
  }

  const handleMouseMove = useCallback((e) => {
    if (!isDragging || selectedElements.length === 0) return

    const selectedElement = currentCanvas?.elements?.find(el => el.id === selectedElements[0])
    if (!selectedElement) return

    const newX = (e.clientX - dragStart.x) * (100 / zoom)
    const newY = (e.clientY - dragStart.y) * (100 / zoom)

    const updatedElement = {
      ...selectedElement,
      x: Math.max(0, newX),
      y: Math.max(0, newY)
    }

    updateCanvas({
      ...currentCanvas,
      elements: currentCanvas.elements.map(el => 
        el.id === selectedElement.id ? updatedElement : el
      )
    })
  }, [isDragging, selectedElements, currentCanvas, dragStart, zoom, updateCanvas])

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const renderElement = (element) => {
    const style = {
      position: 'absolute',
      left: element.x,
      top: element.y,
      width: element.width,
      height: element.height,
      cursor: tool === 'select' ? 'move' : 'default',
      border: selectedElements.includes(element.id) ? '2px solid #3B82F6' : 'none'
    }

    const commonProps = {
      style,
      onMouseDown: (e) => handleMouseDown(e, element),
      className: 'transition-colors'
    }

    switch (element.type) {
      case 'rectangle':
        return (
          <div
            key={element.id}
            {...commonProps}
            style={{
              ...style,
              backgroundColor: element.properties.fill,
              border: `${element.properties.strokeWidth}px solid ${element.properties.stroke}`,
              borderRadius: '4px'
            }}
          />
        )
      
      case 'circle':
        return (
          <div
            key={element.id}
            {...commonProps}
            style={{
              ...style,
              backgroundColor: element.properties.fill,
              border: `${element.properties.strokeWidth}px solid ${element.properties.stroke}`,
              borderRadius: '50%'
            }}
          />
        )
      
      case 'text':
        return (
          <div
            key={element.id}
            {...commonProps}
            style={{
              ...style,
              color: element.properties.color,
              fontSize: element.properties.fontSize,
              fontFamily: element.properties.fontFamily,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
              border: selectedElements.includes(element.id) ? '2px solid #3B82F6' : '1px dashed transparent'
            }}
            contentEditable
            suppressContentEditableWarning
          >
            {element.properties.text}
          </div>
        )
      
      default:
        return null
    }
  }

  return (
    <div className="h-screen flex flex-col bg-canvas-50">
      {/* Top Toolbar */}
      <div className="bg-white border-b border-canvas-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/projects')}
            className="btn btn-ghost btn-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </button>
          
          <div className="h-6 w-px bg-canvas-200"></div>
          
          <h1 className="font-semibold text-canvas-900">
            {currentCanvas?.name || 'Untitled Canvas'}
          </h1>
        </div>

        <div className="flex items-center space-x-2">
          <button className="btn btn-ghost btn-sm">
            <Undo className="w-4 h-4" />
          </button>
          <button className="btn btn-ghost btn-sm">
            <Redo className="w-4 h-4" />
          </button>
          
          <div className="h-6 w-px bg-canvas-200"></div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setZoom(Math.max(25, zoom - 25))}
              className="btn btn-ghost btn-sm"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-sm text-canvas-600 min-w-[4rem] text-center">
              {zoom}%
            </span>
            <button
              onClick={() => setZoom(Math.min(400, zoom + 25))}
              className="btn btn-ghost btn-sm"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          
          <div className="h-6 w-px bg-canvas-200"></div>
          
          <button className="btn btn-ghost btn-sm">
            <Play className="w-4 h-4" />
            Preview
          </button>
          <button className="btn btn-primary btn-sm">
            <Save className="w-4 h-4 mr-1" />
            Save
          </button>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Left Toolbar */}
        <div className="w-16 bg-white border-r border-canvas-200 flex flex-col items-center py-4 space-y-2">
          {tools.map((toolItem) => {
            const Icon = toolItem.icon
            return (
              <button
                key={toolItem.id}
                onClick={() => setTool(toolItem.id)}
                className={`
                  w-10 h-10 rounded-lg flex items-center justify-center transition-colors
                  ${tool === toolItem.id
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-canvas-600 hover:bg-canvas-100'
                  }
                `}
                title={toolItem.name}
              >
                <Icon className="w-5 h-5" />
              </button>
            )
          })}
        </div>

        {/* Main Canvas Area */}
        <div className="flex-1 flex">
          <div className="flex-1 relative overflow-hidden">
            <div 
              ref={canvasRef}
              className="w-full h-full bg-white relative cursor-crosshair"
              style={{ 
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'top left',
                minWidth: '1200px',
                minHeight: '800px'
              }}
              onClick={handleCanvasClick}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              {/* Grid Pattern */}
              <div 
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage: `
                    linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)
                  `,
                  backgroundSize: '20px 20px'
                }}
              />
              
              {/* Canvas Elements */}
              {currentCanvas?.elements?.map(element => renderElement(element))}
            </div>
          </div>

          {/* Right Properties Panel */}
          <div className="w-80 bg-white border-l border-canvas-200 flex flex-col">
            {/* Panel Tabs */}
            <div className="border-b border-canvas-200">
              <div className="flex">
                <button className="flex-1 py-3 px-4 text-sm font-medium text-primary-600 border-b-2 border-primary-600">
                  <Layers className="w-4 h-4 inline mr-2" />
                  Layers
                </button>
                <button className="flex-1 py-3 px-4 text-sm font-medium text-canvas-600 hover:text-canvas-900">
                  <Palette className="w-4 h-4 inline mr-2" />
                  Properties
                </button>
              </div>
            </div>

            {/* Layers Panel */}
            <div className="flex-1 p-4">
              <div className="space-y-2">
                {currentCanvas?.elements?.map((element, index) => (
                  <div
                    key={element.id}
                    onClick={() => selectElement(element.id)}
                    className={`
                      p-3 rounded-lg border cursor-pointer transition-colors
                      ${selectedElements.includes(element.id)
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-canvas-200 hover:border-canvas-300'
                      }
                    `}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-canvas-100 rounded flex items-center justify-center">
                          {element.type === 'rectangle' && <Square className="w-4 h-4" />}
                          {element.type === 'circle' && <Circle className="w-4 h-4" />}
                          {element.type === 'text' && <Type className="w-4 h-4" />}
                          {element.type === 'image' && <Image className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-canvas-900 capitalize">
                            {element.type}
                          </div>
                          <div className="text-xs text-canvas-500">
                            Layer {currentCanvas.elements.length - index}
                          </div>
                        </div>
                      </div>
                      <button className="text-canvas-400 hover:text-canvas-600">
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                
                {(!currentCanvas?.elements || currentCanvas.elements.length === 0) && (
                  <div className="text-center py-8 text-canvas-500">
                    <Layers className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No elements yet</p>
                    <p className="text-xs">Add elements using the toolbar</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CanvasEditor
