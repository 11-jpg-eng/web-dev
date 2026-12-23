/**
 * 闯关音效 · 纯 WebAudio 合成，不依赖任何音频文件
 * ------------------------------------------------------------------
 * 浏览器要求用户手势后才能发声：所有音效都由点击 / 落笔触发，
 * 首次调用时创建 AudioContext 并自动 resume。静音状态存 localStorage。
 */

const STORAGE_KEY = 'ink-quest-sfx-muted'

let ctx = null
let master = null
let noiseBuf = null
let muted = false

try {
  muted = window.localStorage.getItem(STORAGE_KEY) === '1'
} catch (e) {
  // 无痕模式 / 禁用存储时忽略
}

export function isSfxMuted() {
  return muted
}

export function setSfxMuted(value) {
  muted = !!value
  try {
    window.localStorage.setItem(STORAGE_KEY, muted ? '1' : '0')
  } catch (e) {
    // 忽略存储失败
  }
}

function ensureCtx() {
  if (muted) return null
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.45
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  } catch (e) {
    return null
  }
}

function tone(freq, at, dur, opts = {}) {
  const c = ensureCtx()
  if (!c) return
  const { type = 'sine', vol = 0.18, to = null } = opts
  const t0 = c.currentTime + at
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(Math.max(20, freq), t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(24, to), t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain)
  gain.connect(master)
  osc.start(t0)
  osc.stop(t0 + dur + 0.04)
}

function noise(at, dur, opts = {}) {
  const c = ensureCtx()
  if (!c) return
  const { vol = 0.1, freq = 1400, q = 0.8, type = 'bandpass' } = opts
  if (!noiseBuf) {
    const len = Math.floor(c.sampleRate * 0.6)
    noiseBuf = c.createBuffer(1, len, c.sampleRate)
    const data = noiseBuf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  }
  const t0 = c.currentTime + at
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  const filter = c.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const gain = c.createGain()
  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  src.start(t0)
  src.stop(t0 + dur + 0.04)
}

export const sfx = {
  /** 轻点：翻页 / 切幕 / 选择 */
  tap() {
    tone(520, 0, 0.07, { type: 'triangle', vol: 0.1, to: 430 })
  },
  /** 启封签：纸页翻动 */
  flip() {
    noise(0, 0.16, { freq: 2300, q: 0.6, vol: 0.14 })
    tone(700, 0.01, 0.1, { type: 'sine', vol: 0.06, to: 920 })
  },
  /** 选对：上行三音 */
  correct() {
    tone(660, 0, 0.12, { type: 'triangle', vol: 0.15 })
    tone(880, 0.085, 0.15, { type: 'triangle', vol: 0.13 })
    tone(1320, 0.17, 0.22, { type: 'sine', vol: 0.09 })
  },
  /** 选错：短促下行 */
  wrong() {
    tone(260, 0, 0.15, { type: 'sawtooth', vol: 0.07, to: 150 })
    noise(0, 0.07, { freq: 320, q: 1.2, vol: 0.07 })
  },
  /** 连击：音阶随连击升高 */
  combo(n) {
    const base = 700 + Math.min(5, n) * 62
    tone(base, 0, 0.09, { type: 'triangle', vol: 0.11 })
    tone(base * 1.5, 0.065, 0.14, { type: 'sine', vol: 0.09 })
  },
  /** 落笔：纸面沙沙 + 好笔一声清音 */
  paint(good) {
    noise(0, 0.22, { freq: 900, q: 0.5, vol: 0.09 })
    if (good) {
      tone(784, 0.05, 0.14, { type: 'triangle', vol: 0.11 })
      tone(1175, 0.16, 0.2, { type: 'sine', vol: 0.09 })
    }
  },
  /** 盖章：低沉一响 + 清音 */
  stamp() {
    tone(125, 0, 0.22, { type: 'sine', vol: 0.3, to: 46 })
    noise(0, 0.1, { freq: 900, q: 0.9, vol: 0.15 })
    tone(520, 0.07, 0.26, { type: 'triangle', vol: 0.09 })
  },
  /** 成就解锁：四音小号角 */
  achv() {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, i * 0.075, 0.28, { type: 'triangle', vol: 0.1 })
    })
  },
  /** 通关：上行五音号角 */
  fanfare() {
    ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone(f, i * 0.095, 0.34, { type: 'triangle', vol: 0.12 })
    })
    noise(0.1, 0.4, { freq: 5200, q: 0.4, vol: 0.04, type: 'highpass' })
  }
}

export default sfx
