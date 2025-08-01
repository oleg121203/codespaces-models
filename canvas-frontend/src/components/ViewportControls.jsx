// React import removed - using JSX transform
import { ZoomIn, ZoomOut, Maximize2, RotateCcw } from 'lucide-react'

const ViewportControls = ({ 
  zoom, 
  onZoomIn, 
  onZoomOut, 
  onReset, 
  onFitToScreen 
}) => {
  const zoomPercentage = Math.round(zoom * 100)

  return (
    <div className="flex items-center bg-dark-700/50 rounded-lg p-1">
      <button
        onClick={onZoomOut}
        className="p-2 text-dark-300 hover:text-white hover:bg-dark-600 rounded transition-all"
        title="Zoom Out"
        disabled={zoom <= 0.1}
      >
        <ZoomOut className="w-4 h-4" />
      </button>
      
      <div className="px-3 py-1 text-sm text-dark-200 font-mono min-w-[60px] text-center">
        {zoomPercentage}%
      </div>
      
      <button
        onClick={onZoomIn}
        className="p-2 text-dark-300 hover:text-white hover:bg-dark-600 rounded transition-all"
        title="Zoom In"
        disabled={zoom >= 3}
      >
        <ZoomIn className="w-4 h-4" />
      </button>
      
      <div className="h-4 w-px bg-dark-600 mx-1" />
      
      <button
        onClick={onFitToScreen}
        className="p-2 text-dark-300 hover:text-white hover:bg-dark-600 rounded transition-all"
        title="Fit to Screen"
      >
        <Maximize2 className="w-4 h-4" />
      </button>
      
      <button
        onClick={onReset}
        className="p-2 text-dark-300 hover:text-white hover:bg-dark-600 rounded transition-all"
        title="Reset View"
      >
        <RotateCcw className="w-4 h-4" />
      </button>
    </div>
  )
}

export default ViewportControls
