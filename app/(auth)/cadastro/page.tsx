'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const ERROS: Record<string, string> = {
  'User already registered':        'Este email ja esta cadastrado.',
  'Password should be at least 6':  'A senha deve ter pelo menos 6 caracteres.',
  'Invalid email':                  'Email invalido.',
  'Too many requests':              'Muitas tentativas. Aguarde alguns minutos.',
  'Signup requires a valid password': 'Informe uma senha valida.',
}

function traduzirErro(msg: string): string {
  for (const [key, value] of Object.entries(ERROS)) {
    if (msg.includes(key)) return value
  }
  return 'Ocorreu um erro. Tente novamente.'
}

export default function CadastroPage() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail]         = useState('')
  const [senha, setSenha]         = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [erro, setErro]           = useState('')
  const [sucesso, setSucesso]     = useState(false)
  const [loading, setLoading]     = useState<'email' | 'google' | 'apple' | null>(null)

  async function handleCadastro(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    if (senha !== confirmar) {
      setErro('As senhas nao coincidem.')
      return
    }
    if (senha.length < 6) {
      setErro('A senha deve ter pelo menos 6 caracteres.')
      return
    }

    setLoading('email')

    const { error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setErro(traduzirErro(error.message))
      setLoading(null)
      return
    }

    // Se confirmacao de email estiver desabilitada no Supabase → redireciona direto
    const { data: { session } } = await supabase.auth.getSession()
    if (session) {
      router.push('/criar')
      router.refresh()
      return
    }

    // Confirmacao de email habilitada → mostra mensagem de sucesso
    setSucesso(true)
    setLoading(null)
  }

  async function handleOAuth(provider: 'google' | 'apple') {
    setErro('')
    setLoading(provider)

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setErro(traduzirErro(error.message))
      setLoading(null)
    }
  }

  // Estado de sucesso — aguardando confirmacao de email
  if (sucesso) {
    return (
      <main
        className="min-h-screen flex items-center justify-center p-4"
        style={{ backgroundColor: '#F5F1E3' }}
      >
        <div
          className="w-full max-w-md border-4 border-black p-10 text-center"
          style={{
            backgroundColor: '#064E3B',
            boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)',
          }}
        >
          <div className="text-6xl mb-4">✉️</div>
          <h2
            className="text-2xl uppercase mb-3 text-white"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900 }}
          >
            VERIFIQUE SEU EMAIL
          </h2>
          <p className="text-white/80 text-sm font-bold mb-6"
             style={{ fontFamily: 'Arial, sans-serif' }}>
            Enviamos um link de confirmacao para <strong>{email}</strong>.
            Clique no link para ativar sua conta e acessar o FunnelForge.
          </p>
          <Link
            href="/login"
            className="inline-block border-4 border-white px-8 py-3 text-sm font-black uppercase text-white
                       hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
            style={{
              fontFamily: 'Arial Black, Arial, sans-serif',
              boxShadow: '6px 6px 0px 0px rgba(255,255,255,0.5)',
            }}
          >
            IR PARA O LOGIN
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: '#F5F1E3' }}
    >
      <div className="w-full max-w-md">

        {/* Logo / Titulo */}
        <div className="text-center mb-8">
          <h1
            className="text-4xl uppercase tracking-tight"
            style={{
              fontFamily: 'Arial Black, Arial, sans-serif',
              fontWeight: 900,
              color: '#0A0A0A',
            }}
          >
            FUNNEL<span style={{ color: '#FACC15' }}>FORGE</span>
          </h1>
          <p className="mt-1 text-sm font-bold uppercase text-black/60"
             style={{ fontFamily: 'Arial, sans-serif' }}>
            Crie sua conta gratuita
          </p>
        </div>

        {/* Card principal */}
        <div
          className="border-4 border-black p-8"
          style={{
            backgroundColor: '#fff',
            boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)',
          }}
        >
          {/* Erro global */}
          {erro && (
            <div
              className="border-4 border-black p-3 mb-6 text-sm font-bold uppercase"
              style={{
                backgroundColor: '#BE123C',
                color: '#fff',
                fontFamily: 'Arial, sans-serif',
              }}
            >
              {erro}
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleCadastro} noValidate>
            <div className="mb-4">
              <label
                htmlFor="email"
                className="block text-xs font-black uppercase mb-1"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="seu@email.com"
                disabled={!!loading}
                className="w-full border-4 border-black px-4 py-3 text-sm font-bold bg-white
                           focus:outline-none focus:bg-yellow-50 transition-colors disabled:opacity-60"
                style={{ fontFamily: 'Arial, sans-serif' }}
              />
            </div>

            <div className="mb-4">
              <label
                htmlFor="senha"
                className="block text-xs font-black uppercase mb-1"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
              >
                Senha
              </label>
              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                placeholder="Minimo 6 caracteres"
                disabled={!!loading}
                className="w-full border-4 border-black px-4 py-3 text-sm font-bold bg-white
                           focus:outline-none focus:bg-yellow-50 transition-colors disabled:opacity-60"
                style={{ fontFamily: 'Arial, sans-serif' }}
              />
            </div>

            <div className="mb-6">
              <label
                htmlFor="confirmar"
                className="block text-xs font-black uppercase mb-1"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
              >
                Confirmar Senha
              </label>
              <input
                id="confirmar"
                type="password"
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                required
                placeholder="Repita a senha"
                disabled={!!loading}
                className="w-full border-4 border-black px-4 py-3 text-sm font-bold bg-white
                           focus:outline-none focus:bg-yellow-50 transition-colors disabled:opacity-60"
                style={{ fontFamily: 'Arial, sans-serif' }}
              />
            </div>

            <button
              type="submit"
              disabled={!!loading}
              className="w-full border-4 border-black py-4 text-sm font-black uppercase
                         transition-all active:translate-x-1 active:translate-y-1
                         disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                fontFamily: 'Arial Black, Arial, sans-serif',
                backgroundColor: '#FACC15',
                boxShadow: loading === 'email' ? 'none' : '8px 8px 0px 0px rgba(0,0,0,1)',
                transform: loading === 'email' ? 'translate(1px,1px)' : undefined,
              }}
            >
              {loading === 'email' ? 'CRIANDO CONTA...' : 'CRIAR CONTA'}
            </button>
          </form>

          {/* Divisor */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 border-t-2 border-black/20" />
            <span className="text-xs font-black uppercase text-black/40"
                  style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}>
              ou
            </span>
            <div className="flex-1 border-t-2 border-black/20" />
          </div>

          {/* OAuth Google */}
          <button
            type="button"
            onClick={() => handleOAuth('google')}
            disabled={!!loading}
            className="w-full border-4 border-black py-4 mb-3 text-sm font-black uppercase
                       flex items-center justify-center gap-3 transition-all
                       hover:translate-x-[2px] hover:translate-y-[2px]
                       active:translate-x-1 active:translate-y-1
                       disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              fontFamily: 'Arial Black, Arial, sans-serif',
              backgroundColor: '#fff',
              boxShadow: loading === 'google' ? 'none' : '8px 8px 0px 0px rgba(0,0,0,1)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            {loading === 'google' ? 'AGUARDE...' : 'CADASTRAR COM GOOGLE'}
          </button>

          {/* OAuth Apple */}
          <button
            type="button"
            onClick={() => handleOAuth('apple')}
            disabled={!!loading}
            className="w-full border-4 border-black py-4 text-sm font-black uppercase
                       flex items-center justify-center gap-3 transition-all
                       hover:translate-x-[2px] hover:translate-y-[2px]
                       active:translate-x-1 active:translate-y-1
                       disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              fontFamily: 'Arial Black, Arial, sans-serif',
              backgroundColor: '#0A0A0A',
              color: '#fff',
              boxShadow: loading === 'apple' ? 'none' : '8px 8px 0px 0px rgba(0,0,0,1)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 814 1000" fill="currentColor" aria-hidden="true">
              <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.3-161-39.3c-73.1 0-88.4 40.2-165.7 40.2s-105.3-57.5-155.5-127.4C46 376.6 0 305.7 0 238.7c0-37.8 14.1-77.5 38.2-107 32.1-39.7 83.5-66.2 133.1-66.2 48.5 0 91.5 32.1 121.6 32.1 28.1 0 72.1-34.5 127.2-34.5 22.4 0 126.1 1.9 197.3 98.5zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
            </svg>
            {loading === 'apple' ? 'AGUARDE...' : 'CADASTRAR COM APPLE'}
          </button>
        </div>

        {/* Link login */}
        <p
          className="text-center mt-6 text-sm font-bold uppercase"
          style={{ fontFamily: 'Arial, sans-serif' }}
        >
          Ja tem conta?{' '}
          <Link
            href="/login"
            className="font-black underline underline-offset-2 hover:text-yellow-600 transition-colors"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
          >
            ENTRAR
          </Link>
        </p>
      </div>
    </main>
  )
}
