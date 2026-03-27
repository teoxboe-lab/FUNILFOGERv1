import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Rotas publicas — sem protecao
  if (
    pathname.startsWith('/funil/') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/track') ||   // tracking de eventos e publico
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { session },
  } = await supabase.auth.getSession()

  const isLoggedIn = !!session

  // Redireciona usuario logado que tenta acessar /login ou /cadastro
  if (isLoggedIn && (pathname === '/login' || pathname === '/cadastro')) {
    return NextResponse.redirect(new URL('/criar', request.url))
  }

  // Rotas que exigem apenas sessao ativa
  const rotasUsuario = ['/criar', '/meus-funis']
  const precisaLogin = rotasUsuario.some(
    (r) => pathname === r || pathname.startsWith(r + '/')
  )

  if (precisaLogin && !isLoggedIn) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Rotas que exigem roles especificos — precisam do profile
  const precisaAdmin = pathname.startsWith('/admin')
  const precisaEditor = pathname.startsWith('/editor')

  if ((precisaAdmin || precisaEditor) && !isLoggedIn) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (precisaAdmin || precisaEditor) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', session!.user.id)
      .single()

    if (!profile) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    // /admin/* — somente role=admin
    if (precisaAdmin && profile.role !== 'admin') {
      return NextResponse.redirect(new URL('/criar', request.url))
    }

    // /editor/* — somente role=editor (ou admin) + status=ativo
    if (precisaEditor) {
      const isEditorValido =
        (profile.role === 'editor' || profile.role === 'admin') &&
        profile.status === 'ativo'

      if (!isEditorValido) {
        return NextResponse.redirect(new URL('/criar', request.url))
      }
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
