import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/components/ui/AuthProvider'
import { ToastContainer } from '@/components/ui/ToastContainer'

export const metadata: Metadata = {
  title: {
    default:  'FunnelForge — Funis de Alta Conversão com IA',
    template: '%s | FunnelForge',
  },
  description: 'Crie funis de vendas profissionais em minutos com inteligência artificial.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, padding: 0, background: '#F5F1E3' }}>
        <AuthProvider>
          {children}
          <ToastContainer />
        </AuthProvider>
      </body>
    </html>
  )
}
