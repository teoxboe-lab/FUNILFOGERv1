'use client'

import { useRef, useState, useCallback } from 'react'

interface Props {
  src:     string
  poster?: string | null
  funilId: string
}

function fmtTime(s: number): string {
  if (!isFinite(s) || s < 0) return '0:00'
  const m  = Math.floor(s / 60)
  const ss = Math.floor(s % 60).toString().padStart(2, '0')
  return `${m}:${ss}`
}

export default function VideoPlayer({ src, poster, funilId }: Props) {
  const videoRef  = useRef<HTMLVideoElement>(null)
  const barRef    = useRef<HTMLDivElement>(null)

  const [playing,  setPlaying]  = useState(false)
  const [muted,    setMuted]    = useState(false)
  const [progress, setProgress] = useState(0)
  const [current,  setCurrent]  = useState(0)
  const [dur,      setDur]      = useState(0)
  const [started,  setStarted]  = useState(false)

  const toggle = () => {
    const v = videoRef.current
    if (!v) return
    v.paused ? v.play() : v.pause()
  }

  const onTimeUpdate = useCallback(() => {
    const v = videoRef.current
    if (!v || !v.duration) return
    setCurrent(v.currentTime)
    setProgress((v.currentTime / v.duration) * 100)
  }, [])

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v   = videoRef.current
    const bar = barRef.current
    if (!v || !bar || !v.duration) return
    const rect = bar.getBoundingClientRect()
    const pct  = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    v.currentTime = pct * v.duration
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
  }

  return (
    <div
      style={{
        border:     '4px solid #000',
        boxShadow:  '8px 8px 0px 0px #000',
        background: '#000',
        position:   'relative',
        userSelect: 'none',
      }}
    >
      {/* ── Elemento de vídeo ─────────────────────────────── */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        src={src}
        poster={poster ?? undefined}
        playsInline
        muted={muted}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onPlay={() => { setPlaying(true); setStarted(true) }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onLoadedMetadata={() => setDur(videoRef.current?.duration ?? 0)}
        onTimeUpdate={onTimeUpdate}
        onClick={toggle}
        data-funil-video={funilId}
        style={{
          width:     '100%',
          display:   'block',
          cursor:    'pointer',
          maxHeight: '70vh',
          objectFit: 'contain',
        }}
      />

      {/* ── Overlay de play quando pausado ────────────────── */}
      {!playing && (
        <div
          role="button"
          tabIndex={0}
          aria-label={started ? 'Retomar vídeo' : 'Reproduzir vídeo'}
          onClick={toggle}
          onKeyDown={(e) => e.key === 'Enter' && toggle()}
          style={{
            position:       'absolute',
            inset:          0,
            bottom:         '52px', // acima da barra de controles
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'center',
            cursor:         'pointer',
            background:     started ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.15)',
          }}
        >
          <div
            style={{
              width:           '76px',
              height:          '76px',
              background:      '#FFE500',
              border:          '4px solid #000',
              boxShadow:       '5px 5px 0px 0px #000',
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              fontSize:        '30px',
              color:           '#000',
              transition:      'transform 0.1s',
            }}
          >
            ▶
          </div>
        </div>
      )}

      {/* ── Barra de controles ────────────────────────────── */}
      <div
        style={{
          background:  '#000',
          borderTop:   '3px solid #FFE500',
          padding:     '10px 14px',
          display:     'flex',
          alignItems:  'center',
          gap:         '12px',
        }}
      >
        {/* Play / Pause */}
        <button
          onClick={toggle}
          aria-label={playing ? 'Pausar' : 'Reproduzir'}
          style={{
            background:     '#FFE500',
            border:         '2px solid #000',
            color:          '#000',
            fontSize:       '15px',
            width:          '34px',
            height:         '34px',
            cursor:         'pointer',
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'center',
            flexShrink:     0,
            fontFamily:     'monospace',
          }}
        >
          {playing ? '⏸' : '▶'}
        </button>

        {/* Barra de progresso */}
        <div
          ref={barRef}
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso do vídeo"
          onClick={seek}
          style={{
            flex:       1,
            height:     '8px',
            background: '#333',
            cursor:     'pointer',
            position:   'relative',
          }}
        >
          <div
            style={{
              position:   'absolute',
              left:       0,
              top:        0,
              bottom:     0,
              width:      `${progress}%`,
              background: '#FFE500',
              transition: 'width 0.15s linear',
            }}
          />
        </div>

        {/* Tempo */}
        <span
          style={{
            color:      '#fff',
            fontFamily: '"Courier New", Courier, monospace',
            fontSize:   '12px',
            flexShrink: 0,
            minWidth:   '75px',
            textAlign:  'right',
          }}
        >
          {fmtTime(current)} / {fmtTime(dur)}
        </span>

        {/* Mute */}
        <button
          onClick={toggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar'}
          style={{
            background: 'transparent',
            border:     'none',
            color:      '#fff',
            fontSize:   '20px',
            cursor:     'pointer',
            flexShrink: 0,
            lineHeight: 1,
            padding:    '0 2px',
          }}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
    </div>
  )
}
