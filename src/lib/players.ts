export type ClipState = 'loading' | 'ready' | 'playing' | 'error'

export interface Part {
  videoId: string
  startSec: number
  /** Null plays to the end of the video. */
  endSec: number | null
}

export function videoIdOf(url: string): string | null {
  return /[?&]v=([\w-]{11})/.exec(url)?.[1] ?? /tiktok\.com\/.*\/video\/(\d+)/.exec(url)?.[1] ?? null
}

interface Events {
  onState(state: ClipState): void
}

// YouTube -----------------------------------------------------------------

interface YTPlayer {
  seekTo(seconds: number, allowSeekAhead: boolean): void
  playVideo(): void
  getCurrentTime(): number
  destroy(): void
}

interface YTApi {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      playerVars: Record<string, string | number>
      events: { onReady(): void; onError(): void; onStateChange(e: { data: number }): void }
    }
  ) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTApi
    onYouTubeIframeAPIReady?: () => void
  }
}

let youTubeApi: Promise<YTApi> | null = null

function loadYouTube(): Promise<YTApi> {
  youTubeApi ??= new Promise<YTApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!)
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      youTubeApi = null
      script.remove()
      reject(new Error('YouTube could not be loaded'))
    }
    document.head.append(script)
  })
  return youTubeApi
}

export function playYouTube(box: HTMLElement, part: Part, events: Events): () => void {
  const ENDED = 0
  const PLAYING = 1
  let player: YTPlayer | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let closed = false

  const restart = () => {
    player!.seekTo(part.startSec, true)
    player!.playVideo()
  }

  loadYouTube().then(
    (YT) => {
      if (closed) return
      const target = document.createElement('div')
      box.append(target)
      player = new YT.Player(target, {
        videoId: part.videoId,
        playerVars: { start: Math.floor(part.startSec), playsinline: 1, rel: 0 },
        events: {
          onReady: () => events.onState('ready'),
          onError: () => events.onState('error'),
          onStateChange: ({ data }) => {
            clearInterval(timer)
            if (data === ENDED) restart()
            if (data !== PLAYING) return
            events.onState('playing')
            timer = setInterval(() => {
              if (part.endSec !== null && player!.getCurrentTime() >= part.endSec) restart()
            }, 200)
          }
        }
      })
    },
    () => {
      if (!closed) events.onState('error')
    }
  )

  return () => {
    closed = true
    clearInterval(timer)
    player?.destroy()
    box.replaceChildren()
  }
}

// TikTok ------------------------------------------------------------------

const TIKTOK = 'https://www.tiktok.com'

/** TikTok has no start or end setting. The player says where it is, and the app moves it. */
export function playTikTok(box: HTMLElement, part: Part, events: Events): () => void {
  const ENDED = 0
  const PLAYING = 1
  const frame = document.createElement('iframe')
  let atStart = false
  let ready = false

  const send = (type: string, value?: number) =>
    frame.contentWindow?.postMessage({ type, value, 'x-tiktok-player': true }, TIKTOK)

  const restart = () => {
    send('seekTo', part.startSec)
    send('play')
  }

  // Set after a jump, so that late messages about the old position do not count as another loop.
  let jumping = false

  const listen = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || e.origin !== TIKTOK) return
    const { type, value } = (e.data ?? {}) as { type?: string; value?: unknown }
    if (type === 'onPlayerReady') {
      ready = true
      events.onState('ready')
    } else if (type === 'onError' || type === 'onPlayerError') {
      events.onState('error')
    } else if (type === 'onStateChange') {
      if (value === PLAYING) {
        events.onState('playing')
        if (!atStart) {
          atStart = true
          if (part.startSec) send('seekTo', part.startSec)
        }
      } else if (value === ENDED && !jumping) {
        jumping = true
        restart()
      }
    } else if (type === 'onCurrentTime') {
      const now = (value as { currentTime: number }).currentTime
      if (part.endSec === null || now < part.endSec) jumping = false
      else if (!jumping) {
        jumping = true
        restart()
      }
    }
  }

  window.addEventListener('message', listen)
  const giveUp = setTimeout(() => {
    if (!ready) events.onState('error')
  }, 15_000)
  frame.src = `${TIKTOK}/player/v1/${part.videoId}?rel=0&description=0&music_info=0`
  frame.allow = 'autoplay; fullscreen; encrypted-media'
  frame.title = 'TikTok'
  box.append(frame)

  return () => {
    window.removeEventListener('message', listen)
    clearTimeout(giveUp)
    box.replaceChildren()
  }
}
