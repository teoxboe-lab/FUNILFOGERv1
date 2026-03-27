'use client'

import type { SelectHTMLAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
}

export interface NeoSelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  label?:    string
  value:     string
  onChange:  (value: string) => void
  options:   SelectOption[]
  error?:    string
}

export function NeoSelect({
  label,
  value,
  onChange,
  options,
  error,
  disabled,
  ...rest
}: NeoSelectProps) {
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

      {/* wrapper posicionado para a seta customizada */}
      <div className="relative w-full">
        <select
          {...rest}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={[
            'w-full border-4 px-4 py-3 text-sm font-bold bg-white appearance-none',
            'transition-all duration-100',
            'focus:outline-none',
            disabled
              ? 'opacity-50 cursor-not-allowed'
              : 'focus:shadow-[4px_4px_0px_0px_rgba(6,182,212,1)] focus:border-black cursor-pointer',
            error ? 'border-[#BE123C]' : 'border-black',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ fontFamily: 'Arial, sans-serif', paddingRight: '3rem' }}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Seta customizada neobrutalista */}
        <div
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        >
          <svg
            width="12"
            height="8"
            viewBox="0 0 12 8"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M1 1L6 7L11 1" stroke="#0A0A0A" strokeWidth="2.5" strokeLinecap="square" />
          </svg>
        </div>
      </div>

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
