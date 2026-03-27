'use client'

import { type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useUser } from '@/components/ui/AuthProvider'
import { LoadingState } from '@/components/ui/LoadingState'

const NAV_ITEMS = [
  { href: '/editor',         label: 'MEUS VÍDEOS'  },
  { href: '/editor/perfil',  label: 'PERFIL'       },
]

export default function EditorLayout({ children }: { children: ReactNode }) {
  const pathname        = usePathname()
  const { profile, loading, signOut } = useUser()

  if (loading) return <LoadingState fullScreen message="VERIFICANDO ACESSO" />

  // Bloqueado
  if (profile?.status === 'bloqueado') {
    return (
      <main
        className="min-h-screen flex items-center justify-center p-6"
        style={{ backgroundColor: '#F5F1E3' }}
      >
        <div
          className="w-full max-w-md border-4 border-black p-10 text-center"
          style={{ backgroundColor: '#BE123C', boxShadow: '10px 10px 0px 0px rgba(0,0,0,1)' }}
        >
          <p
            className="text-5xl mb-4"
            aria-hidden="true"
          >
            🔒
          </p>
          <h1
            className="text-2xl uppercase mb-3 text-white"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900 }}
          >
            ACESSO SUSPENSO
          </h1>
          <p
            className="text-white/80 text-sm font-bold mb-8 leading-relaxed"
            style={{ fontFamily: 'Arial, sans-serif' }}
          >
            Sua conta de editor foi bloqueada pelo administrador.
            Entre em contato com o suporte para mais informações.
          </p>
          <button
            onClick={signOut}
            className="border-4 border-white px-8 py-3 text-sm font-black uppercase text-white
                       hover:translate-x-[2px] hover:translate-y-[2px] transition-all duration-100"
            style={{
              fontFamily: 'Arial Black, Arial, sans-serif',
              boxShadow:  '6px 6px 0px 0px rgba(255,255,255,0.4)',
            }}
          >
            SAIR
          </button>
        </div>
      </main>
    )
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#F5F1E3' }}
    >
      {/* Topbar */}
      <header
        className="border-b-4 border-black px-6 py-4 flex items-center justify-between"
        style={{ backgroundColor: '#0A0A0A', boxShadow: '0 4px 0 0 rgba(0,0,0,0.3)' }}
      >
        {/* Logo + badge */}
        <div className="flex items-center gap-3">
          <p
            className="text-xl uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
          >
            FUNNEL<span style={{ color: '#fff' }}>FORGE</span>
          </p>
          <span
            className="border-2 border-[#7C3AED] px-2 py-0.5 text-[10px] font-black uppercase"
            style={{
              fontFamily:      'Arial Black, Arial, sans-serif',
              backgroundColor: '#7C3AED',
              color:           '#fff',
              boxShadow:       '2px 2px 0px 0px rgba(0,0,0,1)',
            }}
          >
            EDITOR
          </span>
        </div>

        {/* Nav + info */}
        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === '/editor'
                ? pathname === '/editor'
                : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-4 py-2 text-xs font-black uppercase border-2 transition-all duration-100"
                  style={{
                    fontFamily:      'Arial Black, Arial, sans-serif',
                    borderColor:     isActive ? '#FACC15' : 'transparent',
                    backgroundColor: isActive ? '#FACC15' : 'transparent',
                    color:           isActive ? '#0A0A0A' : '#ffffff80',
                    boxShadow:       isActive ? '3px 3px 0px 0px rgba(0,0,0,1)' : 'none',
                  }}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* Email + sair */}
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-bold hidden md:block max-w-[160px] truncate"
              style={{ color: '#ffffff60', fontFamily: 'Arial, sans-serif' }}
            >
              {profile?.email}
            </span>
            <button
              onClick={signOut}
              className="border-2 border-white/30 px-3 py-1.5 text-xs font-black uppercase text-white/60
                         hover:border-white hover:text-white transition-colors duration-100"
              style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
            >
              SAIR
            </button>
          </div>
        </div>
      </header>

      {/* Conteudo */}
      <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
        {children}
      </main>
    </div>
  )
}
