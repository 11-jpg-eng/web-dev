/**
 * theaterAudio —— 拼豆工坊剧场音效引擎
 * 基于 Web Audio API 程序化合成中国风音效（钟磬、风铃、玉扣、落豆、五声琶音），
 * 无需外部音频文件，离线 / Pages 静态部署均可稳定播放。
 */

let ctx = null
let master = null
let enabled = true

// 五声音阶（宫商角徵羽）频率，用于旋律与落豆音
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0]

function ensureContext() {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.42
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') {
    try { ctx.resume() } catch { /* 等待用户手势 */ }
  }
  return ctx
}

/** 用户首次交互时解锁音频上下文 */
export function unlockTheaterAudio() {
  ensureContext()
}

export function setTheaterAudioEnabled(v) {
  enabled = !!v
}

export function isTheaterAudioEnabled() {
  return enabled
}

/** 单个带包络的泛音，可模拟钟磬 / 风铃 / 玉扣质感 */
function tone(freq, start, duration, options = {}) {
  if (!ctx || !master) return
  const {
    type = 'sine',
    gain = 0.2,
    attack = 0.006,
    decay = duration,
    detune = 0,
    pan = 0
  } = options
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (detune) osc.detune.setValueAtTime(detune, start)

  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay)

  let out = env
  if (ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner()
    panner.pan.value = pan
    env.connect(panner)
    out = panner
  }
  osc.connect(env)
  out.connect(master)
  osc.start(start)
  osc.stop(start + attack + decay + 0.04)
}

/** 短促噪声，用于光幕扫过的"唰"声 */
function whoosh(start, duration = 0.42, gain = 0.06) {
  if (!ctx || !master) return
  const len = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(420, start)
  filter.frequency.exponentialRampToValueAtTime(2600, start + duration * 0.55)
  filter.frequency.exponentialRampToValueAtTime(600, start + duration)
  filter.Q.value = 1.2
  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(gain, start + duration * 0.3)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  src.connect(filter)
  filter.connect(env)
  env.connect(master)
  src.start(start)
  src.stop(start + duration + 0.02)
}

/** 开场：庄重铜钟 + 泛音铺底 */
export function playTheaterOpen() {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.02
  tone(196.0, t, 1.9, { type: 'sine', gain: 0.22, attack: 0.01 })
  tone(392.0, t, 1.5, { type: 'sine', gain: 0.11, attack: 0.01 })
  tone(587.33, t + 0.02, 1.1, { type: 'triangle', gain: 0.045, attack: 0.015 })
  tone(293.66, t + 0.28, 1.3, { type: 'sine', gain: 0.09, attack: 0.01 })
  tone(440.0, t + 0.54, 1.1, { type: 'sine', gain: 0.08, attack: 0.01 })
  whoosh(t, 0.75, 0.045)
}

/** 幕间转场：风铃轻响 + 光幕扫过，direction 决定声像走向 */
export function playTheaterTransition(direction = 'next') {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.01
  const dir = direction === 'prev' ? -1 : 1
  whoosh(t, 0.46, 0.075)
  const notes = direction === 'prev' ? [659.25, 523.25, 392.0] : [392.0, 523.25, 659.25]
  notes.forEach((f, i) => {
    tone(f, t + i * 0.09, 0.85 - i * 0.12, {
      type: 'sine', gain: 0.12, attack: 0.005, pan: dir * (i - 1) * 0.35
    })
    tone(f * 2, t + i * 0.09, 0.35, {
      type: 'sine', gain: 0.025, attack: 0.004, pan: dir * (i - 1) * 0.35
    })
  })
}

/** 按钮点击：玉扣轻叩 */
export function playTheaterClick() {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.005
  tone(783.99, t, 0.13, { type: 'sine', gain: 0.09, attack: 0.003 })
  tone(1567.98, t, 0.06, { type: 'sine', gain: 0.025, attack: 0.002 })
}

/** 落豆声：清脆木质"嗒"，按五声音阶循环变化 */
export function playTheaterBead(step = 0) {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.003
  const f = PENTATONIC[step % PENTATONIC.length] * 1.5
  tone(f, t, 0.09, { type: 'triangle', gain: 0.055, attack: 0.002 })
  tone(f * 2.02, t, 0.045, { type: 'sine', gain: 0.018, attack: 0.002 })
}

/** 完成 / 评分：上行五声琶音 + 收尾钟磬 */
export function playTheaterFinish() {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.02
  ;[261.63, 293.66, 329.63, 392.0, 523.25].forEach((f, i) => {
    tone(f, t + i * 0.11, 0.9, { type: 'sine', gain: 0.11, attack: 0.008 })
    tone(f * 2, t + i * 0.11, 0.38, { type: 'triangle', gain: 0.02, attack: 0.008 })
  })
  tone(783.99, t + 0.62, 1.4, { type: 'sine', gain: 0.09, attack: 0.01 })
}

/** 作者点评：画对了，清亮双音铃（宫 → 徵） */
export function playCoachCorrect() {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.003
  tone(523.25, t, 0.42, { type: 'sine', gain: 0.1, attack: 0.004 })
  tone(783.99, t + 0.08, 0.6, { type: 'sine', gain: 0.09, attack: 0.004 })
  tone(1567.98, t + 0.08, 0.22, { type: 'sine', gain: 0.02, attack: 0.003 })
}

/** 作者点评：画错了，温和木鱼提示（不刺耳） */
export function playCoachWrong() {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.003
  tone(329.63, t, 0.16, { type: 'triangle', gain: 0.07, attack: 0.004 })
  tone(293.66, t + 0.11, 0.26, { type: 'sine', gain: 0.075, attack: 0.005 })
}

/** 语音开关切换提示 */
export function playTheaterToggle(on) {
  if (!enabled) return
  const c = ensureContext()
  if (!c) return
  const t = c.currentTime + 0.004
  tone(on ? 523.25 : 392.0, t, 0.18, { type: 'sine', gain: 0.08, attack: 0.004 })
  tone(on ? 659.25 : 329.63, t + 0.06, 0.2, { type: 'sine', gain: 0.06, attack: 0.004 })
}
