import Link from 'next/link'

export default function NotFound() {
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
          border:    '4px solid #000',
          boxShadow: '8px 8px 0px 0px #000',
          padding:   '48px 40px',
          textAlign: 'center',
          maxWidth:  '480px',
          width:     '100%',
        }}
      >
        <p
          style={{
            fontFamily: '"Arial Black", Arial, sans-serif',
            fontSize:   '72px',
            fontWeight: 900,
            color:      '#000',
            margin:     '0 0 8px',
            lineHeight: 1,
          }}
        >
          404
        </p>
        <h1
          style={{
            fontFamily:    '"Arial Black", Arial, sans-serif',
            fontSize:      '22px',
            fontWeight:    900,
            color:         '#000',
            textTransform: 'uppercase',
            marginBottom:  '16px',
          }}
        >
          Página não encontrada
        </h1>
        <p style={{ color: '#555', marginBottom: '32px' }}>
          O endereço que você acessou não existe.
        </p>
        <Link
          href="/"
          style={{
            display:        'inline-block',
            background:     '#000',
            color:          '#FFE500',
            fontFamily:     '"Arial Black", Arial, sans-serif',
            fontWeight:     900,
            fontSize:       '16px',
            textTransform:  'uppercase',
            padding:        '14px 28px',
            border:         '4px solid #000',
            boxShadow:      '4px 4px 0px 0px #000',
            textDecoration: 'none',
          }}
        >
          VOLTAR AO INÍCIO
        </Link>
      </div>
    </main>
  )
}
