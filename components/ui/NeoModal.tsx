'use client'

import { useEffect, useCallback, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface NeoModalProps {
  isOpen:   boolean
  onClose:  () => void
  title:    string
  children: ReactNode
}

export function NeoModal({ isOpen, onClose, title, children }: NeoModalProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    },
    [onClose]
  )

  useEffect(() => {
    if (!isOpen) return
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, handleKeyDown])

  if (!isOpen) return null

  const modal = (
    /* Overlay */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="neo-modal-title"
    >
      {/* Container */}
      <div
        className="w-full max-w-lg border-4 border-black flex flex-col max-h-[90vh]"
        style={{
          backgroundColor: '#ffffff',
          boxShadow:        '8px 8px 0px 0px rgba(0,0,0,1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b-4 border-black flex-shrink-0"
          style={{ backgroundColor: '#0A0A0A' }}
        >
          <h2
            id="neo-modal-title"
            className="text-base uppercase tracking-wide"
            style={{
              fontFamily: 'Arial Black, Arial, sans-serif',
              fontWeight:  900,
              color:       '#FACC15',
            }}
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="flex items-center justify-center w-8 h-8 border-2 border-white
                       text-white font-black text-lg leading-none
                       hover:bg-white hover:text-black transition-colors duration-100"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
          >
            ✕
          </button>
        </div>

        {/* Body — scrollavel */}
        <div className="overflow-y-auto flex-1 p-6">
          {children}
        </div>
      </div>
    </div>
  )

  // Renderiza fora da arvore DOM para evitar problemas de z-index
  return typeof window !== 'undefined'
    ? createPortal(modal, document.body)
    : null
}
