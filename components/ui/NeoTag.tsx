export interface NeoTagProps {
  text:       string
  color?:     string   // background — default amarelo
  textColor?: string   // cor do texto — default preto
}

export function NeoTag({
  text,
  color     = '#FACC15',
  textColor = '#0A0A0A',
}: NeoTagProps) {
  return (
    <span
      className="inline-flex items-center border-2 border-black px-2 py-0.5 text-xs font-black uppercase tracking-wide"
      style={{
        fontFamily:      'Arial Black, Arial, sans-serif',
        backgroundColor: color,
        color:           textColor,
        boxShadow:       '2px 2px 0px 0px rgba(0,0,0,1)',
      }}
    >
      {text}
    </span>
  )
}
