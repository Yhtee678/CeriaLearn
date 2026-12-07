export const retainedImages = new Map<string, string>()
export const mediaUrl = (path: string) => '/media/' + path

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
  private page = 0
  private feedbackTimer?: ReturnType<typeof setTimeout>
  private readonly retained = new Map<string, string>()

  async preload(paths: readonly string[]) {
    await Promise.allSettled([...new Set(paths)].map(async path => {
      if (this.retained.has(path)) return
      const response = await fetch(mediaUrl(path), { signal: AbortSignal.timeout(5000) })
      if (!response.ok || !response.headers.get('Content-Type')?.startsWith('audio/')) return
      const blob = await response.blob()
      if (!this.retained.has(path)) this.retained.set(path, URL.createObjectURL(blob))
    }))
  }
  private revision = 0
  private voice?: HTMLAudioElement
  private effect?: HTMLAudioElement
  private bgm?: HTMLAudioElement
  private readonly celebrated = new Set<string>()

  change(update: Partial<Preferences>) {
    this.settings = { ...this.settings, ...update }
    try { localStorage.setItem(key, JSON.stringify(this.settings)) } catch { /* memory preferences remain usable */ }
    this.reset()
  }

  route(page: number) {
    const from = this.page
    this.page = page
    this.cancelTransient()
    this.music()
    if (from !== page && from <= 2 && page <= 2) this.playEffect('selection-confirmation')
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
    this.voice = undefined
    this.effect = undefined
  }

  private permitted() { return this.settings.soundEnabled && this.page !== 5 && !document.hidden }

  private create(path: string, volume: number) {
    if (!this.permitted() || volume <= 0) return
    const player = new Audio(this.retained.get(path) ?? mediaUrl(path))
    player.volume = volume / 100
    return player
  }

  private music() {
    if (!this.permitted() || !this.settings.bgmEnabled || this.page > 2 || this.settings.bgmVolume <= 0) {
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
    this.cancelTransient()
    this.playVoice(path)
  }

  private playVoice(path: string) {
    this.voice = this.create(path, this.settings.voiceVolume)
    void this.voice?.play().catch(() => {})
  }

  playEffect(name: string) {
    if (this.voice && !this.voice.paused) return
    this.effect?.pause()
    this.effect = this.create('audio/sfx/' + name + '.mp3', this.settings.sfxVolume)
    void this.effect?.play().catch(() => {})
  }

  feedback(correct: boolean) {
    this.cancelTransient()
    const name = correct ? 'correct' : 'retry'
    const revision = this.revision
    const follow = () => {
      if (revision !== this.revision) return
      clearTimeout(this.feedbackTimer)
      this.revision++
      this.effect?.pause()
      this.playVoice('audio/feedback/' + name + '.mp3')
    }
    this.effect = this.create('audio/sfx/' + name + '.mp3', this.settings.sfxVolume)
    if (!this.effect) return follow()
    this.feedbackTimer = setTimeout(follow, 2500)
    this.effect.onended = follow
    this.effect.onerror = follow
    void this.effect.play().catch(follow)
  }

  celebrate(id: string) {
    if (this.celebrated.has(id)) return
    this.celebrated.add(id)
    this.cancelTransient()
    this.playEffect('celebration-jingle')
  }
}
