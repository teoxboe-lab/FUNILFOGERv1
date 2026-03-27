'use client'

import type { InputHTMLAttributes } from 'react'

export interface NeoInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?:       string
  value:        string
  onChange:     (value: string) => void
  placeholder?: string
  type?:        string
  error?:       string
}

export function NeoInput({
  label,
  value,
  onChange,
  placeholder,
  type  = 'text',
  error,
  disabled,
  ...rest
}: NeoInputProps) {
  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label
          className="text-xs font-black uppercase tracking-wide"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
        >
          {label}
        </label>
      )}

      <input
        {...rest}
        type={type}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={[
          'w-full border-4 px-4 py-3 text-sm font-bold bg-white',
          'transition-all duration-100',
          'focus:outline-none',
          'placeholder:text-black/30',
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'focus:shadow-[4px_4px_0px_0px_rgba(6,182,212,1)] focus:border-black',
          error ? 'border-[#BE123C]' : 'border-black',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ fontFamily: 'Arial, sans-serif' }}
      />

      {error && (
        <span
          className="text-xs font-bold uppercase"
          style={{ color: '#BE123C', fontFamily: 'Arial, sans-serif' }}
        >
          {error}
        </span>
      )}
    </div>
  )
}
