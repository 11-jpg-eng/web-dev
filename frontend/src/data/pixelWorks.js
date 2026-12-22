/**
 * 像素拼豆 · 代表画作底稿数据
 *
 * 玩法：把名画简化成 12x12 的"墨阶像素画"，玩家选墨色 + 图式笔刷逐格点涂，
 * 逐格比对目标墨阶得到"形似分"，笔刷与画作主图式的契合度得到"笔墨分"。
 *
 * 内置 4 幅精修作品 + MORE_WORKS 中其余名画，覆盖网站作品里的所有图。
 *
 * 墨阶：0=留白(纸) 1=清 2=淡 3=重 4=浓 5=焦
 * 图式笔刷：cun(皴) / dian(点) / ran(染) / blank(留白)
 *
 * 延伸知识复用 brushKnowledge.js 的 knowledgeFor(图式名)。
 */

import { MORE_WORKS } from './moreWorks.js'

/** 墨分五色：由淡到浓 */
export const INKS = [
  { key: '1', name: '清墨', color: '#ded8ca', desc: '最淡，写远山云雾' },
  { key: '2', name: '淡墨', color: '#b8b1a1', desc: '淡雅，铺陈山体' },
  { key: '3', name: '重墨', color: '#857e6f', desc: '适中，塑造结构' },
  { key: '4', name: '浓墨', color: '#524d44', desc: '浓重，刻画近景' },
  { key: '5', name: '焦墨', color: '#24221f', desc: '最浓，点苔醒画' }
]

/** 图式笔刷（对应中国画笔墨图式） */
export const BRUSHES = [
  { key: 'cun', name: '皴', glyph: '〰', desc: '中锋长线，写山石肌理（披麻、斧劈、折带）' },
  { key: 'dian', name: '点', glyph: '•••', desc: '卧笔点染，表现苔草烟岚（米点、点苔）' },
  { key: 'ran', name: '染', glyph: '◍', desc: '水墨晕染，分出层次明暗' },
  { key: 'blank', name: '留白', glyph: '□', desc: '计白当黑，擦除为宣纸' }
]

export const BRUSH_KEYS = BRUSHES.map((b) => b.key)

/** 4 幅精修代表作：底稿 + 教学步骤 */
const BASE_WORKS = [
  {
    id: 'fuchun',
    name: '富春山居图',
    author: '黄公望',
    dynasty: '元',
    pid: 1,
    brush: '披麻皴',
    level: '入门',
    desc: '元·黄公望晚年杰作，以长披麻皴写江南丘陵，线条疏朗、墨色清淡，开文人山水新境。',
    pattern: [
      '............',
      '.....11.....',
      '....1221....',
      '...122221...',
      '..12333221..',
      '.1223444321.',
      '123345544321',
      '223455554322',
      '.2345555432.',
      '..34555433..',
      '...44444....',
      '....55......'
    ],
    steps: [
      { title: '一 · 观势', ink: '1', brush: 'ran', text: '先取清墨、用「染」笔铺出远山，看清山峦由远及近的起伏走势。' },
      { title: '二 · 勾皴', ink: '3', brush: 'cun', text: '换重墨与「皴」笔，中锋长线顺山势层层披下——这正是披麻皴的要诀。' },
      { title: '三 · 点苔', ink: '5', brush: 'dian', text: '以焦墨「点」笔在山脚、坡石处点缀苔痕，浓墨醒画，提振精神。' },
      { title: '四 · 留白', ink: '', brush: 'blank', text: '用「留白」笔擦出水道与云雾，计白当黑，画面顿时空灵。' }
    ]
  },
  {
    id: 'yuzhuang',
    name: '渔庄秋霁图',
    author: '倪瓒',
    dynasty: '元',
    pid: 2,
    brush: '折带皴',
    level: '进阶',
    desc: '倪瓒「一河两岸」构图的典范：近坡远山隔水相望，大片留白，折带皴写太湖方硬坡石，疏淡简远。',
    pattern: [
      '............',
      '....2222....',
      '...233332...',
      '..23444432..',
      '............',
      '............',
      '............',
      '.....11.....',
      '....1221....',
      '...123321...',
      '..12344321..',
      '.1234554321.'
    ],
    steps: [
      { title: '一 · 一河两岸', ink: '', brush: 'blank', text: '先用「留白」笔空出中间水面——倪瓒画Large留白是主角，不是背景。' },
      { title: '二 · 远山', ink: '2', brush: 'ran', text: '取淡墨「染」出上方远山，笔要轻、墨要干，求其淡远。' },
      { title: '三 · 折带', ink: '4', brush: 'cun', text: '浓墨「皴」笔侧锋转折，写下方坡石的方硬棱角，即折带皴法。' },
      { title: '四 · 点苔', ink: '5', brush: 'dian', text: '焦墨点苔于坡脚，寥寥数点，使空寂中见生机。' }
    ]
  },
  {
    id: 'xiaoxiang',
    name: '潇湘奇观图',
    author: '米友仁',
    dynasty: '宋',
    pid: 16,
    brush: '米点皴',
    level: '进阶',
    desc: '米氏云山的代表：以卧笔横点代替线条，水墨淋漓写江南烟雨，山体在云气中若隐若现。',
    pattern: [
      '............',
      '...112211...',
      '..12233221..',
      '..12333221..',
      '...223322...',
      '............',
      '..112211....',
      '.123223321..',
      '.123233321..',
      '..233332....',
      '...23332....',
      '....22......'
    ],
    steps: [
      { title: '一 · 云气先行', ink: '', brush: 'blank', text: '先「留白」留出云烟通道，米氏云山先有气后有山。' },
      { title: '二 · 横点成山', ink: '3', brush: 'dian', text: '重墨、「点」笔卧锋横点，点簇连片——这是米点皴的核心。' },
      { title: '三 · 积墨层次', ink: '2', brush: 'ran', text: '淡墨「染」出山体明暗，层层积染，求水墨淋漓之趣。' },
      { title: '四 · 提神苔点', ink: '4', brush: 'dian', text: '浓墨点苔于山脚，于迷蒙中点出精神。' }
    ]
  },
  {
    id: 'xishan',
    name: '溪山行旅图',
    author: '范宽',
    dynasty: '宋',
    pid: 7,
    brush: '雨点皴',
    level: '挑战',
    desc: '范宽全景巨碑式构图，主峰巍峨压顶，雨点皴密点表现秦岭山岩的雄浑厚重，气势撼人。',
    pattern: [
      '.....33.....',
      '....3443....',
      '...344443...',
      '..34555443..',
      '.345555543..',
      '345555555543',
      '445555555544',
      '.4555555554.',
      '..45555554..',
      '...455554...',
      '....5555....',
      '...55..55...'
    ],
    steps: [
      { title: '一 · 巨碑主峰', ink: '4', brush: 'ran', text: '浓墨「染」出顶天立地的主峰轮廓，先立其雄浑气势。' },
      { title: '二 · 雨点皴', ink: '5', brush: 'dian', text: '焦墨「点」笔密集短点，刻画山岩肌理——范宽雨点皴笔力沉厚。' },
      { title: '三 · 积墨厚重', ink: '3', brush: 'cun', text: '重墨叠加「皴」笔，层层积墨，令山体苍劲厚重。' },
      { title: '四 · 留白飞瀑', ink: '', brush: 'blank', text: '于山腰「留白」一线飞瀑，以虚破实，全画皆活。' }
    ]
  }
]

/** 全部可拼作品：4 幅精修 + 其余名画（覆盖网站作品里的所有图） */
export const WORKS = [...BASE_WORKS, ...MORE_WORKS]

/** 把 pattern 字符串数组解析成二维墨阶数组（0-5） */
export function parsePattern(pattern) {
  return pattern.map((row) =>
    Array.from(row, (ch) => (/^[1-5]$/.test(ch) ? Number(ch) : 0))
  )
}

/** 目标墨阶数组（缓存） */
const TARGETS = Object.fromEntries(
  WORKS.map((w) => [w.id, parsePattern(w.pattern)])
)

export function targetOf(workId) {
  return TARGETS[workId] || []
}

/** 网格尺寸 */
export function sizeOf(work) {
  if (!work || !work.pattern) return { rows: 12, cols: 12 }
  return { rows: work.pattern.length, cols: work.pattern[0]?.length || 12 }
}

/**
 * 评分：逐格比对墨阶 + 笔刷契合度
 * @param {Array<Array<{ink:number,brush:string}|null>>} cells 玩家填色
 * @param {string} workId 作品 id
 * @param {string} mainBrush 主图式类型（cun/dian/ran）
 */
export function scoreCells(cells, workId, mainBrush) {
  const target = targetOf(workId)
  if (!target.length) return { shape: 0, brush: 0, total: 0, filled: 0 }
  let filled = 0
  let shapeSum = 0
  let brushHit = 0
  let brushTotal = 0
  for (let r = 0; r < target.length; r++) {
    for (let c = 0; c < target[r].length; c++) {
      const t = target[r][c]
      const cell = cells?.[r]?.[c]
      const ink = cell?.ink || 0
      if (ink) filled++
      // 形似：墨阶完全一致=1，差1=0.6，差2=0.2，其余=0
      const diff = Math.abs(ink - t)
      const m = diff === 0 ? 1 : diff === 1 ? 0.6 : diff === 2 ? 0.2 : 0
      shapeSum += m
      // 笔墨：非留白格若用了主图式笔刷则计入
      if (t > 0) {
        brushTotal++
        if (cell?.brush === mainBrush) brushHit++
      }
    }
  }
  const gridCount = target.length * target[0].length
  const shape = Math.round((shapeSum / gridCount) * 100)
  const brush = brushTotal ? Math.round((brushHit / brushTotal) * 100) : 0
  const total = Math.round(shape * 0.7 + brush * 0.3)
  return { shape, brush, total, filled }
}

/** 图式名 -> 主笔刷 key，用于评分与提示 */
export function brushTypeOf(work) {
  const n = String(work?.brush || '')
  if (/留白|空白|计白/.test(n)) return 'blank'
  if (/点|苔/.test(n)) return 'dian'
  if (/染|晕/.test(n)) return 'ran'
  if (/皴|擦/.test(n)) return 'cun'
  return 'cun'
}
