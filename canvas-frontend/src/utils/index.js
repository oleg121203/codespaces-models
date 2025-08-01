// DOM manipulation utilities
export const dom = {
  // Get element's position relative to viewport
  getPosition(element) {
    const rect = element.getBoundingClientRect()
    return {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2
    }
  },

  // Get mouse position relative to element
  getRelativePosition(event, element) {
    const rect = element.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    }
  },

  // Check if element is in viewport
  isInViewport(element) {
    const rect = element.getBoundingClientRect()
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    )
  }
}

// Math utilities
export const math = {
  // Calculate distance between two points
  distance(point1, point2) {
    const dx = point2.x - point1.x
    const dy = point2.y - point1.y
    return Math.sqrt(dx * dx + dy * dy)
  },

  // Calculate angle between two points
  angle(point1, point2) {
    return Math.atan2(point2.y - point1.y, point2.x - point1.x)
  },

  // Clamp value between min and max
  clamp(value, min, max) {
    return Math.min(Math.max(value, min), max)
  },

  // Linear interpolation
  lerp(start, end, factor) {
    return start + (end - start) * factor
  },

  // Check if point is inside rectangle
  pointInRect(point, rect) {
    return (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    )
  },

  // Check if two rectangles intersect
  rectsIntersect(rect1, rect2) {
    return !(
      rect1.x + rect1.width < rect2.x ||
      rect2.x + rect2.width < rect1.x ||
      rect1.y + rect1.height < rect2.y ||
      rect2.y + rect2.height < rect1.y
    )
  }
}

// Color utilities
export const color = {
  // Convert hex to RGB
  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null
  },

  // Convert RGB to hex
  rgbToHex(r, g, b) {
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
  },

  // Lighten/darken color
  adjustBrightness(hex, percent) {
    const rgb = this.hexToRgb(hex)
    if (!rgb) return hex

    const adjust = (value) => {
      const adjusted = Math.round(value * (1 + percent / 100))
      return Math.max(0, Math.min(255, adjusted))
    }

    return this.rgbToHex(adjust(rgb.r), adjust(rgb.g), adjust(rgb.b))
  }
}

// String utilities
export const string = {
  // Generate random ID
  generateId(prefix = 'id') {
    return `${prefix}_${Math.random().toString(36).substr(2, 9)}`
  },

  // Capitalize first letter
  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1)
  },

  // Convert camelCase to kebab-case
  kebabCase(str) {
    return str.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)
  },

  // Convert kebab-case to camelCase
  camelCase(str) {
    return str.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase())
  },

  // Truncate string with ellipsis
  truncate(str, length = 50) {
    return str.length > length ? str.slice(0, length) + '...' : str
  }
}

// File utilities
export const file = {
  // Read file as text
  async readAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsText(file)
    })
  },

  // Read file as data URL
  async readAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  },

  // Download text as file
  downloadText(text, filename, mimeType = 'text/plain') {
    const blob = new Blob([text], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  },

  // Format file size
  formatSize(bytes) {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}

// Date utilities
export const date = {
  // Format date to readable string
  format(date, options = {}) {
    const defaultOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }
    return new Intl.DateTimeFormat('en-US', { ...defaultOptions, ...options }).format(date)
  },

  // Get relative time string
  timeAgo(date) {
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)

    if (diffInSeconds < 60) return 'just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`
    if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`
    return `${Math.floor(diffInSeconds / 31536000)} years ago`
  }
}
