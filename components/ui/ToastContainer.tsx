'use client'

import { createPortal } from 'react-dom'
import type { Toast } from '@/hooks/useToast'

const TOAST_STYLES = {
  success: { bg: '#064E3B', icon: '✓' },
  error:   { bg: '#BE123C', icon: '✕' },
  warning: { bg: '#FACC15', icon: '!' },
  info:    { bg: '#0A0A0A', icon: 'i' },
}

interface ToastContainerProps {
  toasts:      Toast[]
  onRemove:    (id: string) => void
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  if (typeof window === 'undefined' || toasts.length === 0) return null

  return createPortal(
    <div
      className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3"
      aria-live="polite"
      aria-label="Notificações"
    >
      {toasts.map((t) => {
        const s = TOAST_STYLES[t.type]
        const isWarning = t.type === 'warning'
        return (
          <div
            key={t.id}
            className="flex items-center gap-3 border-4 border-black px-4 py-3 min-w-[280px] max-w-[380px]"
            style={{
              backgroundColor: s.bg,
              boxShadow:        '6px 6px 0px 0px rgba(0,0,0,1)',
              color:            isWarning ? '#0A0A0A' : '#fff',
            }}
          >
            <span
              className="flex-shrink-0 w-6 h-6 border-2 flex items-center justify-center text-xs font-black"
              style={{
                borderColor:     isWarning ? '#0A0A0A' : '#fff',
                fontFamily:      'Arial Black, Arial, sans-serif',
              }}
            >
              {s.icon}
            </span>
            <p
              className="flex-1 text-sm font-bold"
              style={{ fontFamily: 'Arial, sans-serif' }}
            >
              {t.message}
            </p>
            <button
              onClick={() => onRemove(t.id)}
              className="flex-shrink-0 text-xs font-black opacity-70 hover:opacity-100 transition-opacity"
              style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
              aria-label="Fechar notificação"
            >
              ✕
            </button>
          </div>
        )
      })}
    </div>,
    document.body
  )
}
