import { useState, useCallback, useEffect } from 'react'

const ResizableHandle = ({ 
  direction = 'horizontal', // 'horizontal' | 'vertical'
  onResize, 
  className = '',
  thickness = 4,
  position = 'end' // 'start' | 'end'
}) => {
  const [isDragging, setIsDragging] = useState(false)
  const [startPos, setStartPos] = useState(0)

  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    setIsDragging(true)
    setStartPos(direction === 'horizontal' ? e.clientX : e.clientY)
  }, [direction])

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return

    e.preventDefault()
    const currentPos = direction === 'horizontal' ? e.clientX : e.clientY
    const delta = currentPos - startPos

    // Adjust delta based on position
    const adjustedDelta = position === 'start' ? -delta : delta

    onResize?.(adjustedDelta)
    setStartPos(currentPos)
  }, [isDragging, startPos, direction, position, onResize])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize'
      document.body.style.userSelect = 'none'

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
        document.body.style.cursor = 'default'
        document.body.style.userSelect = 'auto'
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp, direction])

  const handleStyles = {
    horizontal: {
      width: `${thickness}px`,
      height: '100%',
      cursor: 'col-resize',
      position: 'absolute',
      top: 0,
      [position === 'start' ? 'left' : 'right']: `-${thickness / 2}px`,
      zIndex: 50
    },
    vertical: {
      width: '100%',
      height: `${thickness}px`,
      cursor: 'row-resize',
      position: 'absolute',
      left: 0,
      [position === 'start' ? 'top' : 'bottom']: `-${thickness / 2}px`,
      zIndex: 50
    }
  }

  const hoverStyles = {
    backgroundColor: isDragging ? 'rgba(59, 130, 246, 0.5)' : 'transparent',
    transition: 'background-color 0.2s ease'
  }

  return (
    <div
      className={`group ${className}`}
      style={{
        ...handleStyles[direction],
        ...hoverStyles
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Visual indicator on hover */}
      <div 
        className={`w-full h-full transition-colors duration-200 ${
          direction === 'horizontal' 
            ? 'hover:bg-blue-400/20 active:bg-blue-400/40' 
            : 'hover:bg-blue-400/20 active:bg-blue-400/40'
        } ${isDragging ? 'bg-blue-400/40' : ''}`}
      />
      
      {/* Drag indicator dots (optional visual enhancement) */}
      {direction === 'horizontal' && (
        <div className="absolute inset-y-0 left-1/2 transform -translate-x-1/2 flex flex-col justify-center space-y-1 opacity-0 group-hover:opacity-50 transition-opacity">
          <div className="w-1 h-1 bg-dark-400 rounded-full"></div>
          <div className="w-1 h-1 bg-dark-400 rounded-full"></div>
          <div className="w-1 h-1 bg-dark-400 rounded-full"></div>
        </div>
      )}
      
      {direction === 'vertical' && (
        <div className="absolute inset-x-0 top-1/2 transform -translate-y-1/2 flex justify-center space-x-1 opacity-0 group-hover:opacity-50 transition-opacity">
          <div className="w-1 h-1 bg-dark-400 rounded-full"></div>
          <div className="w-1 h-1 bg-dark-400 rounded-full"></div>
          <div className="w-1 h-1 bg-dark-400 rounded-full"></div>
        </div>
      )}
    </div>
  )
}

export default ResizableHandle
