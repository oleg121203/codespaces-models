import { useEffect, useCallback } from 'react'

export function useHotkeys(keys, callback, deps = []) {
  const handleKeyDown = useCallback((event) => {
    const hotkey = keys.toLowerCase()
    const pressedKey = event.key.toLowerCase()
    
    // Parse modifier keys
    const modifiers = {
      ctrl: event.ctrlKey || event.metaKey, // Support both Ctrl and Cmd
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey
    }

    // Parse hotkey string (e.g., "ctrl+s", "alt+shift+d")
    const parts = hotkey.split('+').map(part => part.trim())
    const key = parts[parts.length - 1] // Last part is the main key
    const requiredModifiers = parts.slice(0, -1) // Everything else are modifiers

    // Check if main key matches
    if (pressedKey !== key) return

    // Check if all required modifiers are pressed
    const modifierMatches = requiredModifiers.every(modifier => {
      switch (modifier) {
        case 'ctrl':
        case 'cmd':
          return modifiers.ctrl
        case 'alt':
          return modifiers.alt
        case 'shift':
          return modifiers.shift
        case 'meta':
          return modifiers.meta
        default:
          return false
      }
    })

    // Check if no extra modifiers are pressed (unless they're required)
    const noExtraModifiers = Object.entries(modifiers).every(([mod, pressed]) => {
      if (!pressed) return true
      
      // Allow the modifier if it's required
      if (mod === 'ctrl' && (requiredModifiers.includes('ctrl') || requiredModifiers.includes('cmd'))) return true
      if (mod === 'meta' && (requiredModifiers.includes('ctrl') || requiredModifiers.includes('cmd'))) return true
      if (mod === 'alt' && requiredModifiers.includes('alt')) return true
      if (mod === 'shift' && requiredModifiers.includes('shift')) return true
      if (mod === 'meta' && requiredModifiers.includes('meta')) return true
      
      return false
    })

    if (modifierMatches && noExtraModifiers) {
      event.preventDefault()
      callback(event)
    }
  }, [keys, callback, ...deps])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])
}

export function useMultipleHotkeys(hotkeyMap, deps = []) {
  const handleKeyDown = useCallback((event) => {
    Object.entries(hotkeyMap).forEach(([keys, callback]) => {
      const hotkey = keys.toLowerCase()
      const pressedKey = event.key.toLowerCase()
      
      const modifiers = {
        ctrl: event.ctrlKey || event.metaKey,
        alt: event.altKey,
        shift: event.shiftKey,
        meta: event.metaKey
      }

      const parts = hotkey.split('+').map(part => part.trim())
      const key = parts[parts.length - 1]
      const requiredModifiers = parts.slice(0, -1)

      if (pressedKey !== key) return

      const modifierMatches = requiredModifiers.every(modifier => {
        switch (modifier) {
          case 'ctrl':
          case 'cmd':
            return modifiers.ctrl
          case 'alt':
            return modifiers.alt
          case 'shift':
            return modifiers.shift
          case 'meta':
            return modifiers.meta
          default:
            return false
        }
      })

      const noExtraModifiers = Object.entries(modifiers).every(([mod, pressed]) => {
        if (!pressed) return true
        
        if (mod === 'ctrl' && (requiredModifiers.includes('ctrl') || requiredModifiers.includes('cmd'))) return true
        if (mod === 'meta' && (requiredModifiers.includes('ctrl') || requiredModifiers.includes('cmd'))) return true
        if (mod === 'alt' && requiredModifiers.includes('alt')) return true
        if (mod === 'shift' && requiredModifiers.includes('shift')) return true
        if (mod === 'meta' && requiredModifiers.includes('meta')) return true
        
        return false
      })

      if (modifierMatches && noExtraModifiers) {
        event.preventDefault()
        callback(event)
      }
    })
  }, [hotkeyMap, ...deps])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])
}
