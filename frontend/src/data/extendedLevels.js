/**
 * 闯关拓展关卡 · 根据后端真实作品数据生成（不动后端文件）
 * ------------------------------------------------------------------
 * 后端 lesson 提供 5 个官方关卡；这里从 /painting/list 的 60 幅真实作品里，
 * 按“由简到难”挑选作品，生成更多闯关关卡，让学员循序渐进。
 *
 * 难度递进（画科 → 复杂度）：
 *   入门：花鸟竹石（中锋立竿、侧锋撇叶，笔法单一）
 *   进阶：浅简山水（一河两岸、留白经营）
 *   挑战：繁复山水（皴法层叠、长卷构图）
 *   宗师：人物写意（泼墨减笔、以线立形，综合功力）
 *
 * 拓展关卡 lid 从 101 起，避开官方 1-5；详情由前端现场构造，
 * 因为闯关已改为取材于「笔墨图式赏析」的笔法四幕，不再依赖后端 target_map 格子。
 */

/**
 * 进阶分组：每组挑代表作。
 * difficulty 从 3 起步，与官方 5 关（1/2/2/3/3）衔接后继续向上延伸到 6，
 * 使全部关卡呈现“入门 → 进阶 → 挑战 → 高级 → 宗师”的单调递进。
 */
const GROUPS = [
  {
    difficulty: 3,
    label: '挑战 · 花鸟竹石',
    // 优先挑这些 pid（都在后端作品库且画法简单）
    pids: [35, 47, 53, 44, 57, 63, 42, 50]
  },
  {
    difficulty: 4,
    label: '进阶 · 浅简山水',
    pids: [2, 28, 36, 31, 48, 19, 16]
  },
  {
    difficulty: 5,
    label: '高级 · 繁复山水',
    pids: [8, 13, 20, 33, 27, 51, 58, 9]
  },
  {
    difficulty: 6,
    label: '宗师 · 人物写意',
    pids: [12, 46, 65]
  }
]

const BASE_LID = 100

/** 画家 hid -> 姓名（用于关卡标题），从传入画家列表建立 */
function painterMap(painters) {
  const map = {}
  for (const p of painters || []) map[p.hid] = { name: p.name, dynasty: p.dynasty }
  return map
}

/**
 * 从后端作品数据生成拓展关卡。
 * @param paintings 后端 /painting/list 的作品数组
 * @param painters  后端 /painter/list 的画家数组
 * @returns {Array} 关卡对象（含 lid/title/painter/dynasty/intro/img_url/relate_pid/difficulty）
 */
export function buildExtendedLevels(paintings, painters) {
  const byPid = {}
  for (const p of paintings || []) byPid[p.pid] = p
  const pMap = painterMap(painters)

  const levels = []
  let lid = BASE_LID
  for (const group of GROUPS) {
    for (const pid of group.pids) {
      const art = byPid[pid]
      if (!art) continue // 后端没有这幅就不生成，完全依据后端数据
      const who = pMap[art.painter_hid] || {}
      const painter = who.name || ''
      const dynasty = who.dynasty || ''
      const shortName = art.name.replace(/图$/, '')
      levels.push({
        lid: ++lid,
        title: `${shortName}·${painter}`.replace(/·$/, ''),
        painter,
        dynasty,
        relate_pid: art.pid,
        img_url: art.img_url || '',
        grid_rows: 9,
        grid_cols: 12,
        difficulty: group.difficulty,
        intro: art.intro || `${group.label}：${art.name}，${art.keywords || '笔墨意趣'}。翻开它的笔法来历，辨一辨特点，再亲手落一笔。`,
        group: group.label,
        keywords: art.keywords || '',
        theme: art.theme || ''
      })
    }
  }
  return levels
}

/** 判断 lid 是否为拓展关（>=101） */
export function isExtendedLid(lid) {
  return Number(lid) > BASE_LID
}

export default buildExtendedLevels
