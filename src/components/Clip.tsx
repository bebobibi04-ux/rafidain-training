import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'
import type { VideoPart } from '../lib/model'
import { playTikTok, playYouTube, videoIdOf, type ClipState } from '../lib/players'

/** Plays only the part between start and end, over and over. The video is streamed, never downloaded. */
export function Clip({ video }: { video: VideoPart }) {
  const box = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<ClipState>('loading')
  const { platform, url, endSec } = video
  const startSec = video.startSec ?? 0

  useEffect(() => {
    const videoId = videoIdOf(url)
    if (!videoId) return setState('error')
    setState('loading')
    const play = platform === 'youtube' ? playYouTube : playTikTok
    return play(box.current!, { videoId, startSec, endSec }, { onState: setState })
  }, [platform, url, startSec, endSec])

  return (
    <figure className="clip">
      <div className={`clip-frame ${platform}`} ref={box} hidden={state === 'error'} />
      <figcaption>
        <a href={url} target="_blank" rel="noreferrer">
          {t.clip[platform]}
        </a>
        , {endSec === null ? t.clip.whole : t.clip.part(clock(startSec), clock(endSec))}
        {state === 'error' && `. ${t.clip.error}`}
      </figcaption>
    </figure>
  )
}

export function clock(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
