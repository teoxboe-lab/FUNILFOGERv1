'use client'

import { useEffect, useState } from 'react'

export interface LoadingStateProps {
  message?: string
  fullScreen?: boolean
}

// Blocos que se animam em sequencia — efeito neobrutalista sem border-radius
const BLOCKS = ['█', '▓', '░']

export function LoadingState({
  message    = 'CARREGANDO...',
  fullScreen = false,
}: LoadingStateProps) {
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setFrame((f) => (f + 1) % 6), 180)
    return () => clearInterval(id)
  }, [])

  const content = (
    <div className="flex flex-col items-center gap-6">
      {/* Animacao de 4 blocos quadrados */}
      <div className="flex items-end gap-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => {
          const active = frame % 4 === i
          return (
            <div
              key={i}
              className="border-4 border-black transition-all duration-150"
              style={{
                width:           active ? '28px' : '20px',
                height:          active ? '28px' : '20px',
                backgroundColor: active ? '#FACC15' : '#0A0A0A',
                boxShadow:       active ? '4px 4px 0px 0px rgba(0,0,0,1)' : 'none',
              }}
            />
          )
        })}
      </div>

      {/* Barra de progresso animada */}
      <div
        className="border-4 border-black overflow-hidden"
        style={{ width: '200px', height: '16px', backgroundColor: '#fff' }}
      >
        <div
          className="h-full transition-all duration-200"
          style={{
            width:           `${((frame + 1) / 6) * 100}%`,
            backgroundColor: '#FACC15',
          }}
        />
      </div>

      {/* Mensagem */}
      <p
        className="text-sm font-black uppercase tracking-widest"
        style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
      >
        {/* Adiciona caractere de carregamento ao final */}
        {message}
        <span style={{ opacity: frame % 2 === 0 ? 1 : 0 }}>{BLOCKS[frame % 3]}</span>
      </p>
    </div>
  )

  if (fullScreen) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ backgroundColor: '#F5F1E3' }}
        role="status"
        aria-live="polite"
        aria-label={message}
      >
        {content}
      </div>
    )
  }

  return (
    <div
      className="flex items-center justify-center p-12 w-full"
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      {content}
    </div>
  )
}
