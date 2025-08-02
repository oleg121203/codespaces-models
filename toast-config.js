// 🎯 CONFIGURATION - toast налаштування
export const toastConfig = {
  position: "top-center",
  toastOptions: {
    duration: 4000,
    style: {
      background: '#1f2937',
      color: '#f3f4f6',
      border: '1px solid #374151',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '500',
      padding: '12px 16px',
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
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
      duration: 6000,
    },
    loading: {
      iconTheme: {
        primary: '#3b82f6',
        secondary: '#1f2937',
      },
    },
  },
}
