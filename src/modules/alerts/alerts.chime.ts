let audio: AudioContext | undefined
export function enableAudio() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
}
export function chime() {
  if (!audio || audio.state !== 'running') return
  for (const [i, hz] of [660, 880, 990].entries()) {
    const start = audio.currentTime + i * 0.14
    const wave = audio.createOscillator(),
      volume = audio.createGain()
    wave.frequency.value = hz
    volume.gain.setValueAtTime(0.001, start)
    volume.gain.exponentialRampToValueAtTime(0.16, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.27)
    wave.connect(volume).connect(audio.destination)
    wave.start(start)
    wave.stop(start + 0.28)
  }
}
