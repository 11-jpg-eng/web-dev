import { ref, computed } from 'vue'
import { BRUSH_LESSON } from '@/data/levelQuiz'

/**
 * 闯关学习历程 · 轻游戏化激励
 * ------------------------------------------------------------------
 * 不改动判分与关卡数据，只在本地记录「连续打卡 / 今日完成 / 成就」，
 * 让学员每次回到关卡页都能看到自己的成长，降低“不知道从哪开始”的门槛。
 * 数据放 localStorage，与进度 progress 相互独立，清掉也不影响闯关。
 */

const STORAGE_KEY = 'painting-journey-v1'

function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function daysBetween(from, to) {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000)
}

function readJourney() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const saved = raw ? JSON.parse(raw) : {}
    return {
      date: saved.date || '',
      streak: Number(saved.streak) || 0,
      todayCount: Number(saved.todayCount) || 0,
      totalCompleted: Number(saved.totalCompleted) || 0
    }
  } catch (e) {
    return { date: '', streak: 0, todayCount: 0, totalCompleted: 0 }
  }
}

function writeJourney(value) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch (e) {
    // 隐私模式下忽略，不影响闯关
  }
}

// 模块级单例：列表页与关卡页共享同一份打卡状态
const journey = ref(readJourney())

// ---------- 笔法卡牌图鉴 + 我的画廊 ----------
const COLLECTION_KEY = 'painting-collection-v1'
const CARD_CODES = ['Z', 'C', 'N', 'D', 'R', 'M', 'G', 'L']

function readCollection() {
  try {
    const raw = localStorage.getItem(COLLECTION_KEY)
    const saved = raw ? JSON.parse(raw) : {}
    return {
      cards: saved.cards && typeof saved.cards === 'object' ? saved.cards : {},
      arts: Array.isArray(saved.arts) ? saved.arts.slice(0, 12) : []
    }
  } catch (e) {
    return { cards: {}, arts: [] }
  }
}

const collection = ref(readCollection())

function persistCollection() {
  try {
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(collection.value))
  } catch (e) {
    // 超出本地存储时保留内存中的数据，不影响本次闯关
  }
}

/** 官方关按主笔法配卡；拓展关按序号轮换，保证八张卡都能收集到 */
const OFFICIAL_CARD = { 1: 'Z', 2: 'G', 3: 'N', 4: 'R', 5: 'M' }
export function brushCodeForLesson(lesson) {
  if (!lesson) return ''
  const lid = Number(lesson.lid)
  if (OFFICIAL_CARD[lid]) return OFFICIAL_CARD[lid]
  return CARD_CODES[Math.abs(lid - 101) % CARD_CODES.length]
}

/** 通关解锁一张笔法卡，返回是否为新卡（用于结果页提示） */
function unlockBrushCard(code) {
  if (!code || collection.value.cards[code]) return false
  collection.value = {
    ...collection.value,
    cards: { ...collection.value.cards, [code]: Date.now() }
  }
  persistCollection()
  return true
}

/** 收藏一张作品缩略图（最多 12 张，避免占满本地存储） */
function saveArtwork(art) {
  if (!art?.data) return
  const item = { lid: art.lid, title: art.title, data: art.data, ts: Date.now() }
  const arts = [item, ...(collection.value.arts || [])].slice(0, 12)
  collection.value = { ...collection.value, arts }
  persistCollection()
}

const cards = computed(() => CARD_CODES.map((code) => {
  const info = BRUSH_LESSON[code] || { name: code, steps: [], note: '' }
  return { code, ...info, got: !!collection.value.cards[code], at: collection.value.cards[code] }
}))
const cardCount = computed(() => cards.value.filter((c) => c.got).length)

/** 闯关途中的小教练口吻，随机但不重复感强 */
const CHEERS = [
  '别怕画歪，古人也是从第一笔开始的。',
  '看一遍就懂，画一笔就是进步。',
  '慢慢来，这一笔写完你就学会一个技法了。',
  '大胆落笔，墨色浓淡都没有标准答案。',
  '画得像不像不重要，看懂用笔才是真本事。',
  '你已经比刚才多会一步了，继续。',
  '手腕放松，笔跟着感觉走。',
  '这一点一画，就是从欣赏到创作的跨越。'
]

export function cheerFor(seed = 0) {
  return CHEERS[Math.abs(Number(seed) || 0) % CHEERS.length]
}

/** 成就定义：用文字/符号做徽章，避免依赖外部图片 */
export const BADGES = [
  { id: 'first', name: '初出茅庐', mark: '一', type: 'count', need: 1, desc: '通关 1 关' },
  { id: 'three', name: '小有心得', mark: '三', type: 'count', need: 3, desc: '通关 3 关' },
  { id: 'ten', name: '笔墨达人', mark: '十', type: 'count', need: 10, desc: '通关 10 关' },
  { id: 'star10', name: '星光初现', mark: '★', type: 'stars', need: 10, desc: '累计 10 颗星' },
  { id: 'streak3', name: '日日临池', mark: '日', type: 'streak', need: 3, desc: '连续 3 天练习' }
]

export function useGameJourney() {
  const today = computed(() => journey.value.date === dateKey())
  const todayCount = computed(() => today.value ? journey.value.todayCount : 0)
  const streak = computed(() => journey.value.streak || 0)

  /** 通关后记录一次（未完成不打断打卡节奏） */
  function recordComplete() {
    const key = dateKey()
    const next = { ...journey.value }
    if (next.date === key) {
      next.todayCount = (next.todayCount || 0) + 1
    } else {
      const gap = next.date ? daysBetween(next.date, key) : 999
      next.streak = gap === 1 ? (next.streak || 0) + 1 : 1
      next.date = key
      next.todayCount = 1
    }
    next.totalCompleted = (next.totalCompleted || 0) + 1
    journey.value = next
    writeJourney(next)
  }

  /** 根据进度计算成就；传入 progress 与 lessons 即可，不依赖后端 */
  function badgesFor(progress = {}, completedCount = 0, totalStars = 0) {
    return BADGES.map((b) => {
      const value = b.type === 'stars' ? totalStars
        : b.type === 'streak' ? streak.value
          : completedCount
      return { ...b, value, unlocked: value >= b.need }
    })
  }

  /** 找下一关：第一关未通关且已解锁的；全通关返回 null */
  function nextLevelFor(lessons = [], progress = {}) {
    for (let i = 0; i < lessons.length; i++) {
      const lv = lessons[i]
      if (progress[lv.lid]?.completed) continue
      if (i === 0 || progress[lessons[i - 1].lid]?.completed) return lv
    }
    return null
  }

  return {
    journey, today, todayCount, streak,
    recordComplete, badgesFor, nextLevelFor,
    collection, cards, cardCount, unlockBrushCard, saveArtwork
  }
}
