import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'
import { playTikTok, playYouTube, type ClipState } from '../lib/players'

export interface ClipSource {
  code: string
  videoId: string
  url: string
  startSec: number
  endSec: number
}

interface Props {
  platform: 'youtube' | 'tiktok'
  clip: ClipSource
  onChange?: (state: ClipState, loops: number) => void
}

/** Plays only the part between start and end, over and over. The video is streamed, never downloaded. */
export function Clip({ platform, clip, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<ClipState>('loading')
  const [loops, setLoops] = useState(0)

  useEffect(() => {
    setState('loading')
    setLoops(0)
    const play = platform === 'youtube' ? playYouTube : playTikTok
    return play(box.current!, clip, { onState: setState, onLoop: () => setLoops((n) => n + 1) })
  }, [platform, clip])

  useEffect(() => onChange?.(state, loops), [state, loops, onChange])

  return (
    <figure className="clip">
      <div className={`clip-frame ${platform}`} ref={box} />
      <figcaption>
        <span className="code">{clip.code}</span>
        <span>
          {t.tests.video[platform]}, {t.tests.video.part(clock(clip.startSec), clock(clip.endSec))}
        </span>
        <span className="muted">
          {t.tests.video.state[state]}. {t.tests.video.loops(loops)}
        </span>
        {state === 'error' && (
          <a href={clip.url} target="_blank" rel="noreferrer">
            {t.tests.video.openInstead}
          </a>
        )}
      </figcaption>
    </figure>
  )
}

export function clock(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
