'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useUser } from '@/components/ui/AuthProvider'

interface NavItem {
  href:    string
  label:   string
  icon:    string
  badgeKey?: string
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin',            label: 'OVERVIEW',      icon: '⬛' },
  { href: '/admin/editores',   label: 'EDITORES',      icon: '👤', badgeKey: 'editores_pendentes' },
  { href: '/admin/videos',     label: 'VÍDEOS',        icon: '▶',  badgeKey: 'videos_pendentes'  },
  { href: '/admin/modelos',    label: 'MODELOS LP',    icon: '⬜' },
  { href: '/admin/inteligencia', label: 'INTELIGÊNCIA', icon: '🧠', badgeKey: 'intel_pendentes'  },
  { href: '/admin/anuncios',   label: 'ANÚNCIOS',      icon: '📢', badgeKey: 'anuncios_pendentes'},
  { href: '/admin/funis',      label: 'FUNIS',         icon: '◈'  },
  { href: '/admin/financeiro', label: 'FINANCEIRO',    icon: '₿'  },
  { href: '/admin/acessos',    label: 'ACESSOS',       icon: '🔑' },
]

// Badges mockados — em producao viria de SWR/polling
const BADGES: Record<string, number> = {
  editores_pendentes:  2,
  videos_pendentes:    5,
  intel_pendentes:     3,
  anuncios_pendentes:  1,
}

const totalPendencias = Object.values(BADGES).reduce((a, b) => a + b, 0)

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname         = usePathname()
  const { profile }      = useUser()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div
      className="flex min-h-screen"
      style={{ backgroundColor: '#0A0A0A' }}
    >
      {/* ── SIDEBAR ─────────────────────────────────────── */}
      <aside
        className="flex-shrink-0 flex flex-col border-r-4 transition-all duration-200"
        style={{
          borderColor:     '#FACC15',
          backgroundColor: '#0A0A0A',
          width:            collapsed ? '72px' : '240px',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center gap-3 border-b-4 px-4 py-5"
          style={{ borderColor: '#FACC15' }}
        >
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p
                className="text-lg uppercase leading-none truncate"
                style={{
                  fontFamily: 'Arial Black, Arial, sans-serif',
                  fontWeight:  900,
                  color:       '#FACC15',
                }}
              >
                FUNNEL<wbr />FORGE
              </p>
              <span
                className="inline-flex items-center mt-1 border-2 border-[#BE123C] px-2 py-0.5 text-[10px] font-black uppercase"
                style={{
                  fontFamily:      'Arial Black, Arial, sans-serif',
                  backgroundColor: '#BE123C',
                  color:           '#fff',
                  boxShadow:       '2px 2px 0px 0px rgba(250,204,21,0.5)',
                }}
              >
                ADMIN
              </span>
            </div>
          )}

          {/* Toggle sidebar */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="flex-shrink-0 w-8 h-8 border-2 border-[#FACC15] flex items-center justify-center text-[#FACC15] font-black text-xs hover:bg-[#FACC15] hover:text-black transition-colors duration-100"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
            aria-label={collapsed ? 'Expandir sidebar' : 'Recolher sidebar'}
          >
            {collapsed ? '▶' : '◀'}
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href)
            const badge = item.badgeKey ? BADGES[item.badgeKey] : 0

            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  'flex items-center gap-3 px-4 py-3 text-xs font-black uppercase transition-all duration-100 relative',
                  isActive
                    ? 'bg-[#FACC15] text-black'
                    : 'text-white hover:bg-white/10 hover:text-[#FACC15]',
                ].join(' ')}
                style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                title={collapsed ? item.label : undefined}
              >
                {/* Indicador ativo */}
                {isActive && (
                  <span
                    className="absolute left-0 top-0 bottom-0 w-1"
                    style={{ backgroundColor: '#0A0A0A' }}
                  />
                )}

                <span className="text-base flex-shrink-0 w-5 text-center leading-none">
                  {item.icon}
                </span>

                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {badge > 0 && (
                      <span
                        className="flex-shrink-0 min-w-[20px] h-5 border-2 border-black flex items-center justify-center text-[10px] font-black px-1"
                        style={{
                          backgroundColor: isActive ? '#BE123C' : '#BE123C',
                          color:           '#fff',
                          fontFamily:      'Arial Black, Arial, sans-serif',
                        }}
                      >
                        {badge}
                      </span>
                    )}
                  </>
                )}

                {/* Badge collapsed */}
                {collapsed && badge > 0 && (
                  <span
                    className="absolute top-1 right-1 w-4 h-4 border border-black flex items-center justify-center text-[9px] font-black"
                    style={{ backgroundColor: '#BE123C', color: '#fff' }}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Rodape sidebar */}
        {!collapsed && (
          <div
            className="border-t-4 px-4 py-3"
            style={{ borderColor: '#FACC15' }}
          >
            <p
              className="text-[10px] font-bold uppercase truncate"
              style={{ color: '#ffffff60', fontFamily: 'Arial, sans-serif' }}
            >
              {profile?.email ?? 'admin@funnelforge.app'}
            </p>
          </div>
        )}
      </aside>

      {/* ── CONTEUDO PRINCIPAL ───────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Topbar */}
        <header
          className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b-4"
          style={{ borderColor: '#FACC15', backgroundColor: '#111111' }}
        >
          <div>
            <p
              className="text-xs font-bold uppercase"
              style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}
            >
              FunnelForge Admin
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Indicador de pendencias total */}
            {totalPendencias > 0 && (
              <div
                className="flex items-center gap-2 border-2 border-[#FACC15] px-3 py-1"
                style={{ boxShadow: '3px 3px 0px 0px rgba(250,204,21,0.4)' }}
              >
                <span
                  className="text-[10px] font-black uppercase"
                  style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
                >
                  {totalPendencias} PENDÊNCIAS
                </span>
              </div>
            )}

            {/* Avatar / email */}
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 border-2 border-[#FACC15] flex items-center justify-center text-xs font-black"
                style={{
                  backgroundColor: '#FACC15',
                  color:           '#0A0A0A',
                  fontFamily:      'Arial Black, Arial, sans-serif',
                }}
              >
                {profile?.email?.[0]?.toUpperCase() ?? 'A'}
              </div>
              <span
                className="text-xs font-bold hidden md:block max-w-[160px] truncate"
                style={{ color: '#ffffff80', fontFamily: 'Arial, sans-serif' }}
              >
                {profile?.email ?? '—'}
              </span>
            </div>
          </div>
        </header>

        {/* Pagina */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
