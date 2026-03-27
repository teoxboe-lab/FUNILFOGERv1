'use client'

import type { ReactNode, ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'danger' | 'success' | 'ghost'
type Size    = 'sm' | 'md' | 'lg' | 'xl'

const VARIANT_STYLES: Record<Variant, { bg: string; color: string; border: string }> = {
  primary: { bg: '#FACC15', color: '#0A0A0A', border: '#0A0A0A' },
  danger:  { bg: '#BE123C', color: '#ffffff', border: '#0A0A0A' },
  success: { bg: '#064E3B', color: '#ffffff', border: '#0A0A0A' },
  ghost:   { bg: 'transparent', color: '#0A0A0A', border: '#0A0A0A' },
}

const SIZE_STYLES: Record<Size, string> = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-6 py-3 text-sm',
  lg: 'px-8 py-4 text-base',
  xl: 'px-10 py-5 text-lg',
}

export interface NeoButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  children:   ReactNode
  onClick?:   () => void
  variant?:   Variant
  size?:      Size
  disabled?:  boolean
  fullWidth?: boolean
  icon?:      ReactNode
}

export function NeoButton({
  children,
  onClick,
  variant   = 'primary',
  size      = 'md',
  disabled  = false,
  fullWidth = false,
  icon,
  ...rest
}: NeoButtonProps) {
  const v = VARIANT_STYLES[variant]

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className={[
        'inline-flex items-center justify-center gap-2',
        'border-4 font-black uppercase tracking-wide',
        'transition-all duration-100 select-none',
        'hover:translate-x-1 hover:translate-y-1 hover:shadow-none',
        'active:translate-x-1 active:translate-y-1 active:shadow-none',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0',
        SIZE_STYLES[size],
        fullWidth ? 'w-full' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        fontFamily:      'Arial Black, Arial, sans-serif',
        backgroundColor: v.bg,
        color:           v.color,
        borderColor:     v.border,
        boxShadow:       disabled ? 'none' : '8px 8px 0px 0px rgba(0,0,0,1)',
      }}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children}
    </button>
  )
}
