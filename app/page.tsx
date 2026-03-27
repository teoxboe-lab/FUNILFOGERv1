import { redirect } from 'next/navigation'

/**
 * Raiz da aplicação — redireciona para /criar.
 * Usuários não autenticados são capturados pelo middleware e enviados ao /login.
 */
export default function Home() {
  redirect('/criar')
}
