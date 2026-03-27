'use client'

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

interface Props {
  href:    string
  label:   string
  ctaId?:  string // valor para data-funil-cta
}

export default function CtaButton({ href, label, ctaId = 'principal' }: Props) {
  const handleClick = () => {
    // Dispara evento de conversão no Meta Pixel se disponível
    window.fbq?.('track', 'InitiateCheckout')
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-funil-cta={ctaId}
      onClick={handleClick}
      style={{
        display:         'block',
        background:      '#00C853',
        color:           '#fff',
        fontFamily:      '"Arial Black", Arial, sans-serif',
        fontWeight:      900,
        fontSize:        'clamp(18px, 4vw, 26px)',
        textTransform:   'uppercase',
        letterSpacing:   '0.05em',
        padding:         '18px 32px',
        minHeight:       '56px',
        border:          '4px solid #000',
        boxShadow:       '8px 8px 0px 0px #007830',
        textDecoration:  'none',
        textAlign:       'center',
        lineHeight:      1.2,
        // Hover handled via CSS classes in globals.css
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement
        el.style.transform  = 'translate(4px, 4px)'
        el.style.boxShadow  = '4px 4px 0px 0px #007830'
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement
        el.style.transform  = ''
        el.style.boxShadow  = '8px 8px 0px 0px #007830'
      }}
    >
      {label} →
    </a>
  )
}
