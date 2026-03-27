export interface ProgressBarProps {
  value:      number   // valor atual
  max?:       number   // valor maximo — default 100
  color?:     string   // cor do preenchimento — default amarelo
  showLabel?: boolean  // exibe percentual
}

export function ProgressBar({
  value,
  max       = 100,
  color     = '#FACC15',
  showLabel = true,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)))

  return (
    <div className="w-full flex flex-col gap-1">
      {showLabel && (
        <div className="flex justify-between items-center">
          <span
            className="text-xs font-black uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
          >
            {pct}%
          </span>
          <span
            className="text-xs font-bold"
            style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A99' }}
          >
            {value}/{max}
          </span>
        </div>
      )}

      {/* Track */}
      <div
        className="w-full border-4 border-black"
        style={{ backgroundColor: '#fff', height: '24px' }}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={`${pct}%`}
      >
        {/* Fill — sem border-radius, solido */}
        <div
          className="h-full transition-all duration-300"
          style={{
            width:           `${pct}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  )
}
