import Link from 'next/link'

export default function FunilNotFound() {
  return (
    <main
      style={{
        minHeight:      '100vh',
        background:     '#F5F1E3',
        display:        'flex',
        flexDirection:  'column',
        alignItems:     'center',
        justifyContent: 'center',
        padding:        '24px',
        fontFamily:     'Arial, sans-serif',
      }}
    >
      <div
        style={{
          background: '#000',
          border:     '4px solid #000',
          boxShadow:  '8px 8px 0px 0px #FFE500',
          padding:    '48px 40px',
          textAlign:  'center',
          maxWidth:   '480px',
          width:      '100%',
        }}
      >
        <p
          style={{
            fontFamily:    '"Arial Black", Arial, sans-serif',
            fontSize:      '72px',
            fontWeight:    900,
            color:         '#FFE500',
            margin:        '0 0 8px',
            lineHeight:    1,
          }}
        >
          404
        </p>
        <h1
          style={{
            fontFamily:    '"Arial Black", Arial, sans-serif',
            fontSize:      '22px',
            fontWeight:    900,
            color:         '#fff',
            textTransform: 'uppercase',
            marginBottom:  '16px',
          }}
        >
          Funil não encontrado
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '32px' }}>
          Este link pode ter expirado ou o endereço está incorreto.
        </p>
        <Link
          href="/"
          style={{
            display:        'inline-block',
            background:     '#FFE500',
            color:          '#000',
            fontFamily:     '"Arial Black", Arial, sans-serif',
            fontWeight:     900,
            fontSize:       '16px',
            textTransform:  'uppercase',
            padding:        '14px 28px',
            border:         '4px solid #FFE500',
            boxShadow:      '4px 4px 0px 0px rgba(255,229,0,0.5)',
            textDecoration: 'none',
          }}
        >
          VOLTAR AO INÍCIO
        </Link>
      </div>
    </main>
  )
}
