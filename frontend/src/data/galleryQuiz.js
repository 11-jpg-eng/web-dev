/**
 * 画家与作品 · 趣味问答题库生成器
 * ------------------------------------------------------------------
 * 基于 painter / painting 两张表的真实关联数据动态出题，
 * 并融合闯关模块的 15 道精编趣闻题，形成「看图认画 / 名作配对 /
 * 朝代考考 / 题材辨识 / 画风找人 / 典故趣闻」六类题目。
 * 纯前端生成，不依赖后端额外接口。
 */
import { LEVEL_QUIZ } from './levelQuiz'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pickDistractors(pool, exclude, count = 3) {
  const used = new Set([String(exclude)])
  const out = []
  for (const item of shuffle(pool)) {
    const key = String(item)
    if (!used.has(key)) {
      used.add(key)
      out.push(item)
      if (out.length === count) break
    }
  }
  return out
}

function makeQuestion(q, options, answer, explain, extra = {}) {
  return { q, options, answer, explain, ...extra }
}

/** 把闯关精编题合并进题库（统一结构） */
function curatedQuestions() {
  const out = []
  Object.entries(LEVEL_QUIZ || {}).forEach(([lid, item]) => {
    ;(item.questions || []).forEach((q) => {
      out.push(makeQuestion(q.q, q.options, q.answer, q.explain, {
        type: '典故趣闻',
        tag: item.painter,
        fact: `${item.painterFact} ${item.workFact}`,
        lid
      }))
    })
  })
  return out
}

/**
 * 生成全量题池
 * @param {Array} painters 画家列表
 * @param {Array} paintings 作品列表
 */
export function buildQuizPool(painters = [], paintings = []) {
  const pool = []
  const nameOf = new Map(painters.map((p) => [String(p.hid), p.name]))
  const worksOf = new Map()
  paintings.forEach((w) => {
    const k = String(w.painter_hid)
    if (!worksOf.has(k)) worksOf.set(k, [])
    worksOf.get(k).push(w)
  })

  const painterNames = painters.map((p) => p.name).filter(Boolean)
  const workNames = paintings.map((w) => w.name).filter(Boolean)
  const dynasties = [...new Set(painters.map((p) => p.dynasty).filter(Boolean))]
  const themes = [...new Set(paintings.map((w) => w.theme).filter(Boolean))]

  // 1. 看图认画：给作品缩略图，问作者
  paintings.forEach((w) => {
    const author = nameOf.get(String(w.painter_hid))
    if (!author || !w.img_url) return
    const opts = shuffle([author, ...pickDistractors(painterNames, author)])
    pool.push(makeQuestion(
      `这幅《${w.name}》出自哪位画家之手？`,
      opts,
      opts.indexOf(author),
      `${author}（${painters.find((p) => p.name === author)?.dynasty || ''}）的《${w.name}》，${w.theme || ''}。${w.intro || ''}`,
      { type: '看图认画', image: w.img_url, caption: `《${w.name}》`, tag: author }
    ))
  })

  // 2. 名作配对：给画家，问代表作
  painters.forEach((p) => {
    const works = worksOf.get(String(p.hid)) || []
    if (!works.length) return
    const w = works[0]
    const opts = shuffle([w.name, ...pickDistractors(workNames, w.name)])
    pool.push(makeQuestion(
      `下列哪一幅是${p.name}的代表作？`,
      opts,
      opts.indexOf(w.name),
      `${p.name}，${p.dynasty || ''}${p.category ? '·' + p.category : ''}。《${w.name}》为其传世作品，${w.theme || ''}。`,
      { type: '名作配对', tag: p.name }
    ))
  })

  // 3. 朝代考考
  painters.forEach((p) => {
    if (!p.dynasty || dynasties.length < 4) return
    const opts = shuffle([p.dynasty, ...pickDistractors(dynasties, p.dynasty)])
    pool.push(makeQuestion(
      `画家${p.name}生活在哪个朝代？`,
      opts,
      opts.indexOf(p.dynasty),
      `${p.name}，${p.dynasty}${p.category ? '，' + p.category : ''}。${p.intro || ''}`,
      { type: '朝代考考', tag: p.name }
    ))
  })

  // 4. 题材辨识（干扰项避开「山水 / 山水风物」这类包含关系的近似词）
  paintings.forEach((w) => {
    if (!w.theme || themes.length < 4) return
    const distinct = themes.filter((t) => !t.includes(w.theme) && !w.theme.includes(t))
    const distractors = pickDistractors(distinct.length >= 3 ? distinct : themes, w.theme)
    const opts = shuffle([w.theme, ...distractors])
    pool.push(makeQuestion(
      `《${w.name}》属于哪一类题材？`,
      opts,
      opts.indexOf(w.theme),
      `《${w.name}》为${nameOf.get(String(w.painter_hid)) || '佚名'}所作，题材「${w.theme}」，关键词：${w.keywords || '—'}。`,
      { type: '题材辨识', image: w.img_url, tag: w.name }
    ))
  })

  // 5. 画风找人：给关键词/画派，找画家
  painters.forEach((p) => {
    const kw = String(p.keywords || '').split(/[,，、]/).filter(Boolean)
    if (!kw.length || !p.category) return
    const hint = kw.slice(0, 2).join('、')
    const opts = shuffle([p.name, ...pickDistractors(painterNames, p.name)])
    pool.push(makeQuestion(
      `「${p.category}」，尤擅${hint}，说的是哪位画家？`,
      opts,
      opts.indexOf(p.name),
      `${p.name}（${p.dynasty || ''}）：${p.intro || ''}`,
      { type: '画风找人', tag: p.name }
    ))
  })

  // 6. 精编典故趣闻
  pool.push(...curatedQuestions())

  return pool
}

/** 从题池随机抽 count 题，尽量覆盖不同题型 */
export function sampleQuestions(pool, count = 10) {
  const byType = new Map()
  pool.forEach((q) => {
    if (!byType.has(q.type)) byType.set(q.type, [])
    byType.get(q.type).push(q)
  })
  const picked = []
  const types = shuffle([...byType.keys()])
  // 先每种题型各取一题，保证多样
  types.forEach((t) => {
    const arr = byType.get(t)
    if (arr?.length) picked.push(arr[Math.floor(Math.random() * arr.length)])
  })
  // 剩余名额从全池随机补足，避免题干重复
  const seen = new Set(picked.map((q) => q.q))
  const rest = shuffle(pool.filter((q) => !seen.has(q.q)))
  for (const q of rest) {
    if (picked.length >= count) break
    if (!seen.has(q.q)) {
      seen.add(q.q)
      picked.push(q)
    }
  }
  return shuffle(picked).slice(0, count)
}
