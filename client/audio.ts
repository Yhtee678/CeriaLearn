import { mediaUrl } from './media'
import { allowsPlaygroundAudio, type AudioScreen } from './app/screens'

interface Preferences {
  soundEnabled: boolean
  bgmEnabled: boolean
  bgmVolume: number
  voiceVolume: number
  sfxVolume: number
}

const defaults: Preferences = { soundEnabled: false, bgmEnabled: false, bgmVolume: 20, voiceVolume: 60, sfxVolume: 30 }
const key = 'cerialearn.audio.v1'

function preferences(): Preferences {
  const settings = { ...defaults }
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!stored) return settings
    for (const field of ['soundEnabled', 'bgmEnabled'] as const) {
      if (typeof stored[field] === 'boolean') settings[field] = stored[field]
    }
    for (const field of ['bgmVolume', 'voiceVolume', 'sfxVolume'] as const) {
      if (Number.isFinite(stored[field])) settings[field] = Math.max(0, Math.min(100, stored[field]))
    }
  } catch { /* retain defaults */ }
  return settings
}

export class AudioController {
  settings = preferences()
  private page: AudioScreen = 'welcome'
  private feedbackTimer?: ReturnType<typeof setTimeout>
  private readonly retained = new Map<string, string>()
  private readonly preparing = new Map<string, Promise<void>>()
  private readonly decoded = new Map<string, AudioBuffer>()
  private readonly scheduled = new Set<AudioBufferSourceNode>()
  private context?: AudioContext

  private unlock() {
    if (!this.settings.soundEnabled || !window.AudioContext) return
    this.context ??= new AudioContext()
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
  }

  async preload(paths: readonly string[]) {
    await Promise.allSettled(paths.map(path => {
      if (this.retained.has(path)) return
      const existing = this.preparing.get(path)
      if (existing) return existing
      const request = (async () => {
        const response = await fetch(mediaUrl(path), { signal: AbortSignal.timeout(5000) })
        if (!response.ok || !response.headers.get('Content-Type')?.startsWith('audio/')) return
        const blob = await response.blob()
        this.retained.set(path, URL.createObjectURL(blob))
        if (/^audio\/(sfx|feedback)\/(correct|retry)\.mp3$/.test(path) && window.AudioContext) {
          const context = this.context ??= new AudioContext()
          this.decoded.set(path, await context.decodeAudioData(await blob.arrayBuffer()))
        }
      })().finally(() => this.preparing.delete(path))
      this.preparing.set(path, request)
      return request
    }))
  }
  private revision = 0
  private voice?: HTMLAudioElement
  private effect?: HTMLAudioElement
  private bgm?: HTMLAudioElement
  private readonly celebrated = new Set<string>()

  change(update: Partial<Preferences>) {
    this.settings = { ...this.settings, ...update }
    this.unlock()
    try { localStorage.setItem(key, JSON.stringify(this.settings)) } catch { /* memory preferences remain usable */ }
    this.reset()
  }

  route(page: AudioScreen) {
    const from = this.page
    this.page = page
    this.cancelTransient()
    this.music()
    if (from !== page && allowsPlaygroundAudio(from) && allowsPlaygroundAudio(page)) this.playEffect('selection-confirmation')
  }

  reset = () => {
    this.cancelTransient()
    this.music()
  }

  private cancelTransient() {
    clearTimeout(this.feedbackTimer)
    this.revision++
    this.voice?.pause()
    this.effect?.pause()
    for (const source of this.scheduled) source.stop()
    this.scheduled.clear()
    this.voice = undefined
    this.effect = undefined
  }

  private permitted() { return this.settings.soundEnabled && this.page !== 'teacher' && !document.hidden }

  private create(path: string, volume: number) {
    if (!this.permitted() || volume <= 0) return
    const player = new Audio(this.retained.get(path) ?? mediaUrl(path))
    player.volume = volume / 100
    return player
  }

  private music() {
    if (!this.permitted() || !this.settings.bgmEnabled || !allowsPlaygroundAudio(this.page) || this.settings.bgmVolume <= 0) {
      this.bgm?.pause()
      return
    }
    if (!this.bgm) {
      this.bgm = new Audio(mediaUrl('audio/bgm/playground-bgm.mp3'))
      this.bgm.loop = true
    }
    this.bgm.volume = this.settings.bgmVolume / 100
    void this.bgm.play().catch(() => {})
  }

  replay(path: string) {
    this.unlock()
    this.cancelTransient()
    this.playVoice(path)
  }

  private playVoice(path: string) {
    this.voice = this.create(path, this.settings.voiceVolume)
    void this.voice?.play().catch(() => {})
  }

  playEffect(name: string) {
    if (this.scheduled.size || (this.voice && !this.voice.paused)) return
    this.effect?.pause()
    this.effect = this.create('audio/sfx/' + name + '.mp3', this.settings.sfxVolume)
    void this.effect?.play().catch(() => {})
  }

  feedback(correct: boolean) {
    this.cancelTransient()
    if (!this.permitted()) return
    this.unlock()
    const name = correct ? 'correct' : 'retry'
    const effect = this.decoded.get('audio/sfx/' + name + '.mp3')
    const voice = this.decoded.get('audio/feedback/' + name + '.mp3')
    const context = this.context
    if (context?.state === 'running' &&
        (effect || this.settings.sfxVolume === 0) && (voice || this.settings.voiceVolume === 0)) {
      // Give both buffers one short scheduling window on the same audio clock.
      let time = context.currentTime + .025
      for (const [buffer, volume] of [[effect, this.settings.sfxVolume], [voice, this.settings.voiceVolume]] as const) {
        if (!buffer || !volume) continue
        const source = context.createBufferSource()
        const gain = context.createGain()
        gain.gain.value = volume / 100
        source.buffer = buffer
        source.connect(gain).connect(context.destination)
        this.scheduled.add(source)
        source.onended = () => {
          this.scheduled.delete(source)
          source.disconnect()
          gain.disconnect()
        }
        source.start(time)
        time += buffer.duration
      }
      return
    }
    const revision = this.revision
    const follow = () => {
      if (revision !== this.revision) return
      clearTimeout(this.feedbackTimer)
      this.revision++
      this.effect?.pause()
      this.playVoice('audio/feedback/' + name + '.mp3')
    }
    const player = this.create('audio/sfx/' + name + '.mp3', this.settings.sfxVolume)
    this.effect = player
    if (!player) return follow()
    this.feedbackTimer = setTimeout(follow, 1800)
    player.onplaying = () => {
      if (revision !== this.revision) return
      clearTimeout(this.feedbackTimer)
      const duration = player.duration
      player.onplaying = null
      this.feedbackTimer = setTimeout(follow, Number.isFinite(duration) ? Math.min(2500, duration * 1000 + 300) : 1800)
    }
    player.onended = follow
    player.onerror = follow
    void player.play().catch(follow)
  }

  celebrate(id: string) {
    if (this.celebrated.has(id)) return
    this.celebrated.add(id)
    this.cancelTransient()
    this.playEffect('celebration-jingle')
  }
}
