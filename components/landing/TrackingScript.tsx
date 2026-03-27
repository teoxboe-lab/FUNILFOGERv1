'use client'

import { useEffect, useRef } from 'react'

// ── Tipos ─────────────────────────────────────────────────────

interface TrackEvent {
  tipo:      string
  valor?:    string
  ts:        number  // timestamp relativo em ms desde page_view
}

interface BatchPayload {
  session_id: string
  funil_id:   string
  events:     TrackEvent[]
  meta?: {
    tempo_total_segundos?: number
    scroll_maximo?:        number
    video_assistido?:      number
    clicou_cta?:           boolean
  }
}

export interface TrackingScriptProps {
  funilId:  string
  pixelId?: string | null
}

// ── Helpers ───────────────────────────────────────────────────

function detectDevice(): string {
  const ua = navigator.userAgent
  if (/Mobi|Android/i.test(ua)) return 'mobile'
  if (/iPad|Tablet/i.test(ua))  return 'tablet'
  return 'desktop'
}

function detectBrowser(): string {
  const ua = navigator.userAgent
  if (ua.includes('Chrome') && !ua.includes('Edg')) return 'Chrome'
  if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari'
  if (ua.includes('Firefox')) return 'Firefox'
  if (ua.includes('Edg'))     return 'Edge'
  return 'Other'
}

function getUtmParams(): Record<string, string> {
  const params = new URLSearchParams(window.location.search)
  const utm: Record<string, string> = {}
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    const val = params.get(key)
    if (val) utm[key] = val
  }
  return utm
}

function beaconOrFetch(url: string, data: BatchPayload) {
  const body = JSON.stringify(data)
  if (navigator.sendBeacon) {
    return navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))
  }
  // Fallback para browsers sem sendBeacon
  fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true })
    .catch(() => {/* silencioso */})
}

// ── Componente invisível ──────────────────────────────────────

export function TrackingScript({ funilId, pixelId }: TrackingScriptProps) {
  const sessionId    = useRef<string>('')
  const startTime    = useRef<number>(0)
  const queue        = useRef<TrackEvent[]>([])
  const scrollMax    = useRef<number>(0)
  const videoMax     = useRef<number>(0)
  const clicouCta    = useRef<boolean>(false)
  const scrollSent   = useRef<Set<number>>(new Set())
  const videoSent    = useRef<Set<number>>(new Set())
  const flushTimer   = useRef<ReturnType<typeof setInterval> | null>(null)

  function relTs() { return Date.now() - startTime.current }

  function pushEvent(tipo: string, valor?: string) {
    queue.current.push({ tipo, valor, ts: relTs() })
  }

  async function flush(isFinal = false) {
    if (queue.current.length === 0 && !isFinal) return
    const events  = [...queue.current]
    queue.current = []

    const payload: BatchPayload = {
      session_id: sessionId.current,
      funil_id:   funilId,
      events,
      meta: {
        tempo_total_segundos: Math.round((Date.now() - startTime.current) / 1000),
        scroll_maximo:        scrollMax.current,
        video_assistido:      videoMax.current,
        clicou_cta:           clicouCta.current,
      },
    }

    if (isFinal && typeof navigator !== 'undefined') {
      beaconOrFetch('/api/track', payload)
    } else {
      fetch('/api/track', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      }).catch(() => {/* silencioso */})
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return

    // ── Inicialização ────────────────────────────────────

    sessionId.current = crypto.randomUUID()
    startTime.current = Date.now()
    const utms = getUtmParams()

    // page_view com contexto completo
    pushEvent('page_view', JSON.stringify({
      dispositivo: detectDevice(),
      navegador:   detectBrowser(),
      referrer:    document.referrer || null,
      url:         window.location.href,
      ...utms,
    }))

    // Flush inicial imediato
    flush()

    // Flush periódico a cada 5 segundos
    flushTimer.current = setInterval(() => flush(), 5000)

    // ── Scroll tracking ──────────────────────────────────

    function onScroll() {
      const scrolled  = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      if (docHeight <= 0) return

      const pct = Math.round((scrolled / docHeight) * 100)
      scrollMax.current = Math.max(scrollMax.current, pct)

      for (const marco of [25, 50, 75, 100]) {
        if (pct >= marco && !scrollSent.current.has(marco)) {
          scrollSent.current.add(marco)
          pushEvent(`scroll_${marco}`, String(pct))
        }
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })

    // ── Video tracking ───────────────────────────────────

    function setupVideo() {
      const video = document.querySelector<HTMLVideoElement>('[data-funil-video]')
      if (!video) return

      video.addEventListener('play', () => {
        if (!videoSent.current.has(0)) {
          videoSent.current.add(0)
          pushEvent('video_play')
        }
      })

      video.addEventListener('timeupdate', () => {
        if (!video.duration || video.duration === 0) return
        const pct = Math.round((video.currentTime / video.duration) * 100)
        videoMax.current = Math.max(videoMax.current, pct)

        for (const marco of [10, 20, 30, 40, 50, 60, 70, 80, 90]) {
          if (pct >= marco && !videoSent.current.has(marco)) {
            videoSent.current.add(marco)
            pushEvent(`video_${marco}`, String(pct))
          }
        }
      })

      video.addEventListener('ended', () => {
        if (!videoSent.current.has(100)) {
          videoSent.current.add(100)
          videoMax.current = 100
          pushEvent('video_complete')
        }
      })
    }

    // Tenta imediatamente e depois aguarda carregamento do video
    setupVideo()
    const videoObserver = new MutationObserver(() => setupVideo())
    videoObserver.observe(document.body, { childList: true, subtree: true })

    // ── CTA click tracking ───────────────────────────────

    function onCtaClick(e: MouseEvent) {
      const target = e.target as HTMLElement
      if (target.closest('[data-funil-cta]')) {
        clicouCta.current = true
        pushEvent('cta_click')
        flush()
      }
    }

    document.addEventListener('click', onCtaClick)

    // ── Exit intent (mouse sai pelo topo) ────────────────

    let exitFired = false
    function onMouseOut(e: MouseEvent) {
      if (!exitFired && e.clientY <= 0) {
        exitFired = true
        pushEvent('exit_intent')
      }
    }

    document.addEventListener('mouseleave', onMouseOut)

    // ── Page leave (beforeunload + visibilitychange) ─────

    function onBeforeUnload() {
      const durSec = Math.round((Date.now() - startTime.current) / 1000)
      pushEvent('page_leave', String(durSec))
      flush(true)
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        const durSec = Math.round((Date.now() - startTime.current) / 1000)
        pushEvent('page_leave', String(durSec))
        flush(true)
      }
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('visibilitychange', onVisibilityChange)

    // ── Meta Pixel (se pixelId fornecido) ────────────────

    if (pixelId) {
      injectMetaPixel(pixelId)
    }

    // ── Cleanup ──────────────────────────────────────────

    return () => {
      if (flushTimer.current) clearInterval(flushTimer.current)
      window.removeEventListener('scroll',       onScroll)
      document.removeEventListener('click',      onCtaClick)
      document.removeEventListener('mouseleave', onMouseOut)
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      videoObserver.disconnect()
    }
  }, [funilId, pixelId])

  return null  // componente invisível — não renderiza nada
}

// ── Meta Pixel injection ──────────────────────────────────────

function injectMetaPixel(pixelId: string) {
  if (document.getElementById('meta-pixel-script')) return

  const script = document.createElement('script')
  script.id = 'meta-pixel-script'
  script.innerHTML = `
    !function(f,b,e,v,n,t,s){
      if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)
    }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init','${pixelId.replace(/[^0-9]/g, '')}');
    fbq('track','PageView');
  `
  document.head.appendChild(script)
}
