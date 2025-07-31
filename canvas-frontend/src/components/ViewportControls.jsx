import React from 'react'
import { ZoomIn, ZoomOut, Maximize, RotateCcw } from 'lucide-react'

const ViewportControls = ({ 
  zoom, 
  onZoomIn, 
  onZoomOut, 
  onReset, 
  onFitToScreen 
}) => {
  const zoomPercentage = Math.round(zoom * 100)

  return (
    <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
      <button
        onClick={onZoomOut}
        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
        title="Zoom Out"
        disabled={zoom <= 0.1}
      >
        <ZoomOut className="w-4 h-4" />
      </button>
      
      <div className="px-2 py-1 text-sm text-gray-700 min-w-[4rem] text-center">
        {zoomPercentage}%
      </div>
      
      <button
        onClick={onZoomIn}
        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
        title="Zoom In"
        disabled={zoom >= 3}
      >
        <ZoomIn className="w-4 h-4" />
      </button>
      
      <div className="h-4 w-px bg-gray-300 mx-1" />
      
      <button
        onClick={onFitToScreen}
        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
        title="Fit to Screen"
      >
        <Maximize className="w-4 h-4" />
      </button>
      
      <button
        onClick={onReset}
        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
        title="Reset View"
      >
        <RotateCcw className="w-4 h-4" />
      </button>
    </div>
  )
}

export default ViewportControls
