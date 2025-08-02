import { useState, useCallback, useEffect, useRef } from 'react'

const ResizableHandle = ({ 
  direction = 'horizontal', // 'horizontal' | 'vertical'
  onResize, 
  className = '',
  thickness = 4,
  position = 'end' // 'start' | 'end'
}) => {
  const [isDragging, setIsDragging] = useState(false)
  const [lastPos, setLastPos] = useState(0)
  const accumulatedDelta = useRef(0)
  const rafId = useRef(null)

  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation() // Prevent canvas events
    setIsDragging(true)
    const startPos = direction === 'horizontal' ? e.clientX : e.clientY
    setLastPos(startPos)
    accumulatedDelta.current = 0
  }, [direction])

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return

    e.preventDefault()
    const currentPos = direction === 'horizontal' ? e.clientX : e.clientY
    const incrementalDelta = currentPos - lastPos

    // Adjust delta based on position
    const adjustedDelta = position === 'start' ? -incrementalDelta : incrementalDelta

    // Accumulate incremental delta
    accumulatedDelta.current += adjustedDelta

    // Update last position for next calculation
    setLastPos(currentPos)

    // Use requestAnimationFrame to throttle updates
    if (!rafId.current) {
      rafId.current = requestAnimationFrame(() => {
        if (accumulatedDelta.current !== 0) {
          console.log('ResizableHandle: calling onResize with delta:', accumulatedDelta.current, 'position:', position, 'direction:', direction)
          onResize?.(accumulatedDelta.current)
          accumulatedDelta.current = 0 // Reset after sending
        }
        rafId.current = null
      })
    }
  }, [isDragging, lastPos, direction, position, onResize])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    if (rafId.current) {
      cancelAnimationFrame(rafId.current)
      rafId.current = null
    }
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
        if (rafId.current) {
          cancelAnimationFrame(rafId.current)
          rafId.current = null
        }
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
      onDragStart={(e) => e.preventDefault()} // Prevent drag
      onDrop={(e) => e.stopPropagation()} // Stop drop events
      onDragOver={(e) => e.stopPropagation()} // Stop dragover events
    >
      {/* Visual indicator on hover */}
      <div 
        className={`w-full h-full transition-colors duration-200 ${
          direction === 'horizontal' 
            ? 'hover:bg-blue-400/20 active:bg-blue-400/40' 
            : 'hover:bg-blue-400/20 active:bg-blue-400/40'
        } ${isDragging ? 'bg-blue-400/40' : ''}`}
        onDragStart={(e) => e.preventDefault()}
        onDrop={(e) => e.stopPropagation()}
        onDragOver={(e) => e.stopPropagation()}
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
