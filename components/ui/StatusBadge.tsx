type Status = 'aprovado' | 'pendente' | 'bloqueado' | 'rejeitado'

interface StatusConfig {
  label:     string
  icon:      string
  bg:        string
  color:     string
}

const STATUS_CONFIG: Record<Status, StatusConfig> = {
  aprovado:  { label: 'APROVADO',  icon: '✓', bg: '#064E3B', color: '#fff'     },
  pendente:  { label: 'PENDENTE',  icon: '◉', bg: '#FACC15', color: '#0A0A0A' },
  bloqueado: { label: 'BLOQUEADO', icon: '✕', bg: '#0A0A0A', color: '#fff'     },
  rejeitado: { label: 'REJEITADO', icon: '✗', bg: '#BE123C', color: '#fff'     },
}

export interface StatusBadgeProps {
  status: Status
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status]

  return (
    <span
      className="inline-flex items-center gap-1.5 border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-wide"
      style={{
        fontFamily:      'Arial Black, Arial, sans-serif',
        backgroundColor: cfg.bg,
        color:           cfg.color,
        boxShadow:       '3px 3px 0px 0px rgba(0,0,0,1)',
      }}
    >
      <span aria-hidden="true" className="font-black">{cfg.icon}</span>
      {cfg.label}
    </span>
  )
}
