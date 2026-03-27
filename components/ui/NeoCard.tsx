import type { CSSProperties, MouseEvent, ReactNode } from 'react'

type Padding = 'none' | 'sm' | 'md' | 'lg'

const PADDING_MAP: Record<Padding, string> = {
  none: 'p-0',
  sm:   'p-4',
  md:   'p-6',
  lg:   'p-8',
}

export interface NeoCardProps {
  children:  ReactNode
  color?:    string          // background color — default #fff
  onClick?:  (e: MouseEvent<HTMLDivElement>) => void
  style?:    CSSProperties
  padding?:  Padding
  className?: string
}

export function NeoCard({
  children,
  color     = '#ffffff',
  onClick,
  style,
  padding   = 'md',
  className = '',
}: NeoCardProps) {
  const isClickable = typeof onClick === 'function'

  return (
    <div
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={
        isClickable
          ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(e as never) }
          : undefined
      }
      className={[
        'border-4 border-black',
        PADDING_MAP[padding],
        isClickable
          ? 'cursor-pointer transition-all duration-100 hover:translate-x-1 hover:translate-y-1 hover:shadow-none focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        backgroundColor: color,
        boxShadow:       '8px 8px 0px 0px rgba(0,0,0,1)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}
