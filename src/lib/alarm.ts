// The vibration of the phone is weak, so a sound comes with it.
let audio: AudioContext | undefined

/** Browsers only allow sound after a tap, so this is called from the buttons. */
export function allowSound() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

function beep(hertz: number, at: number, seconds: number) {
  if (audio?.state !== 'running') return
  const start = audio.currentTime + at
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.frequency.value = hertz
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(0.8, start + 0.02)
  volume.gain.setValueAtTime(0.8, start + seconds - 0.04)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
  tone.connect(volume).connect(audio.destination)
  tone.start(start)
  tone.stop(start + seconds)
}

/** 3, 2, 1. */
export const tick = () => beep(660, 0, 0.12)
/** Start now. */
export const start = () => beep(990, 0, 0.45)

/** A set on time or a rest is over. */
export function timeIsUp() {
  navigator.vibrate?.([700, 150, 700, 150, 900])
  for (const at of [0, 0.35, 0.7]) beep(880, at, 0.25)
}
