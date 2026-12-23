/**
 * 真人讲解音色管理与分句朗读
 *
 * 浏览器自带 Windows / Edge 的「Online (Natural)」神经网络语音最接近真人，
 * 但语音名常为中英混排（如「Microsoft 云健 Online (Natural)」），
 * 仅按英文拼音匹配会退回老式机械音（Huihui / Yaoyao），因此这里按自然度分级挑选，
 * 并把讲解词按标点分句、加入句间停顿，模拟真人讲课的换气与节奏。
 */

let cachedVoices = null
let listenerBound = false
let speakSeq = 0
let activeTimers = []

const NATURAL_RE = /Online\s*\(Natural\)|Neural|Natural|自然/i
const OLD_SYNTH_RE = /Huihui|Yaoyao|Desktop|Microsoft Kangkang|Default/i
const MALE_RE = /云健|云希|云扬|云龙|雲龍|Yunjian|Yunxi|Yunyang|Yunlong|Kangkang|康康|男|male/i
const FEMALE_RE = /晓晓|晓伊|晓夏|晓北|晓妮|云夏|曉曼|曉佳|曉臻|曉雨|Xiaoxiao|XiaoYi|Huihui|Yaoyao|女|female/i

// 古代文人画家以沉稳男声讲授最贴合人设，按"老先生讲课"的自然度排序
const MALE_PRIORITY = [
  [/云健|Yunjian/i, 100],
  [/云希|Yunxi/i, 90],
  [/云扬|Yunyang/i, 80],
  [/云龙|雲龍|Yunlong/i, 70],
  [/康康|Kangkang/i, 30]
]

function voiceList() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  if (!listenerBound) {
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => { cachedVoices = null })
      listenerBound = true
    } catch { /* 忽略浏览器差异 */ }
  }
  if (!cachedVoices) {
    cachedVoices = window.speechSynthesis.getVoices?.() || []
  }
  return cachedVoices
}

function scoreVoice(v, gender) {
  let s = 0
  if (/^zh([-_]|$)/i.test(v.lang)) s += 50
  if (/^zh[-_]CN$/i.test(v.lang)) s += 20
  if (NATURAL_RE.test(v.name)) s += 65
  if (!v.localService) s += 15
  if (gender === 'female') {
    if (FEMALE_RE.test(v.name)) s += 50
    if (/晓晓|晓伊|Xiaoxiao|XiaoYi/i.test(v.name)) s += 40
  } else {
    if (MALE_RE.test(v.name)) s += 45
    for (const [re, bonus] of MALE_PRIORITY) {
      if (re.test(v.name)) { s += bonus; break }
    }
  }
  if (OLD_SYNTH_RE.test(v.name)) s -= 70
  return s
}

/** 挑选最自然、最贴合讲解人设的中文语音 */
export function pickNarratorVoice({ gender = 'male' } = {}) {
  const voices = voiceList()
  const zh = voices.filter((v) => /^zh([-_]|$)/i.test(v.lang))
  const pool = zh.length ? zh : voices
  if (!pool.length) return null
  return pool.slice().sort((a, b) => scoreVoice(b, gender) - scoreVoice(a, gender))[0]
}

/** 当前实际使用的音色名（用于按钮提示） */
export function narratorVoiceName(opts) {
  return pickNarratorVoice(opts)?.name || ''
}

/** 把讲解词切成适合朗读的短句，并附带句间停顿（毫秒） */
function splitForSpeech(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const parts = clean.match(/[^。！？!?；;]+[。！？!?；;]?/g) || [clean]
  const out = []
  for (const raw of parts) {
    const seg = raw.trim()
    if (!seg) continue
    // 过长句再按逗号切，避免一次读太长显得机械
    if (seg.length > 30 && /[，,、]/.test(seg)) {
      const subs = seg.match(/[^，,、]+[，,、]?/g) || [seg]
      subs.forEach((s, i) => {
        const t = s.trim()
        if (t) out.push({ text: t, pause: /[，,、]$/.test(t) ? 130 : 240 })
      })
    } else {
      out.push({ text: seg, pause: /[。！？!?；;]$/.test(seg) ? 260 : 180 })
    }
  }
  return out
}

/** 取消当前朗读（含排队中的分句） */
export function cancelNarration() {
  speakSeq++
  activeTimers.forEach((t) => clearTimeout(t))
  activeTimers = []
  try { window.speechSynthesis?.cancel?.() } catch { /* 忽略浏览器差异 */ }
  return speakSeq
}

/**
 * 分句朗读讲解词，带真人式停顿与轻微语调变化
 * @param {string} text 讲解词
 * @param {object} opts { gender, rate, pitch, volume, onStart, onEnd }
 */
export function speakNarration(text, opts = {}) {
  if (opts.seq === undefined) {
    cancelNarration()
  } else {
    activeTimers.forEach((t) => clearTimeout(t))
    activeTimers = []
    try { window.speechSynthesis?.cancel?.() } catch { /* 忽略浏览器差异 */ }
    speakSeq = opts.seq
  }
  const seq = speakSeq
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return seq
  const parts = splitForSpeech(text)
  if (!parts.length) { opts.onEnd?.(); return seq }
  const voice = pickNarratorVoice({ gender: opts.gender || 'male' })
  let started = false

  const finish = () => {
    if (seq === speakSeq) opts.onEnd?.()
  }

  const readPart = (idx) => {
    if (seq !== speakSeq) return
    const part = parts[idx]
    let advanced = false
    let fallback = null
    const advance = () => {
      if (advanced || seq !== speakSeq) return
      advanced = true
      if (fallback) clearTimeout(fallback)
      if (idx < parts.length - 1) {
        const t = setTimeout(() => readPart(idx + 1), part.pause)
        activeTimers.push(t)
      } else {
        finish()
      }
    }
    try {
      const u = new SpeechSynthesisUtterance(part.text)
      u.lang = voice?.lang || 'zh-CN'
      if (voice) u.voice = voice
      // 沉稳从容的讲解语速，句尾略放慢，模拟真人收句
      u.rate = (opts.rate ?? 0.92) - (idx === parts.length - 1 ? 0.03 : 0)
      u.pitch = opts.pitch ?? 0.94
      u.volume = opts.volume ?? 1
      u.onstart = () => {
        if (seq === speakSeq && !started) { started = true; opts.onStart?.() }
      }
      u.onend = advance
      u.onerror = advance
      window.speechSynthesis.speak(u)
      // 个别浏览器/在线语音可能不触发 onend，按文本长度兜底推进
      fallback = setTimeout(advance, Math.max(2000, part.text.length * 340 + 1200))
      activeTimers.push(fallback)
    } catch {
      advance()
    }
  }

  readPart(0)
  return seq
}
