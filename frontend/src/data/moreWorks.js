/**
 * 更多可拼作品 —— 覆盖网站"作品/图鉴"里的全部名画。
 *
 * 每一幅都有确定性的 12×12 像素底稿（由作品 id 生成的构图），
 * 保证"作品里的所有图都可以拼出来"，且不依赖后端或图片加载。
 * 与 pixelWorks.js 里 4 幅精修作品合并后，共 20+ 幅可临摹。
 *
 * 墨阶：0=留白(纸) 1=清 2=淡 3=重 4=浓 5=焦
 */

// 确定性伪随机（同一 seed 永远得到同一图案）
function seeded(seed) {
  let s = (seed >>> 0) || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/**
 * 按题材生成 12×12 墨阶底稿。
 * type: 'mountain'(山水) | 'flower'(花鸟) | 'figure'(人物)
 */
function buildPattern(seed, type) {
  const rnd = seeded(seed)
  const N = 12
  const rows = []
  // 山峦轮廓：每列一个峰高（1~7 行）
  const peaks = Array.from({ length: N }, () => 2 + Math.floor(rnd() * 6))
  for (let r = 0; r < N; r++) {
    let row = ''
    for (let c = 0; c < N; c++) {
      let ink = 0
      if (type === 'mountain') {
        const h = peaks[c]
        // 山体：从 h 行往下有墨，越往下越浓；中间偏下留一道水
        if (r >= h) {
          const depth = r - h
          ink = Math.min(5, 1 + Math.floor(depth / 2) + (rnd() < 0.15 ? 1 : 0))
        }
        // 水面留白：中部横向 2 行空出
        if (r === 6 || r === 7) ink = 0
        // 远山淡影
        if (r === h - 1 && rnd() < 0.5) ink = 1
      } else if (type === 'flower') {
        // 斜出的枝干
        const trunk = Math.round(11 - c * 0.85)
        if (Math.abs(r - trunk) <= 0) ink = 4
        else if (Math.abs(r - trunk) === 1 && rnd() < 0.5) ink = 3
        // 花/叶点簇
        const fx = (c * 3 + seed) % N
        const fy = (c * 5 + seed) % N
        if (Math.abs(r - fy) <= 1 && Math.abs(c - fx) <= 1 && rnd() < 0.5) {
          ink = Math.min(5, 2 + Math.floor(rnd() * 3))
        }
      } else {
        // 人物：中心浓墨团块 + 四周留白
        const d = Math.max(Math.abs(r - 5.5), Math.abs(c - 5.5))
        if (d < 2.2) ink = 4 + (rnd() < 0.4 ? 1 : 0)
        else if (d < 3.2) ink = 2 + Math.floor(rnd() * 2)
        if (r < 2 || r > 9) ink = rnd() < 0.2 ? 1 : 0
      }
      ink = Math.max(0, Math.min(5, ink))
      row += ink === 0 ? '.' : String(ink)
    }
    rows.push(row)
  }
  return rows
}

function stepsFor(brush) {
  const main = /点|苔/.test(brush) ? 'dian' : /染|晕/.test(brush) ? 'ran' : /留白/.test(brush) ? 'blank' : 'cun'
  const inkBy = { dian: '5', ran: '2', blank: '', cun: '3' }
  const brushName = { dian: '点', ran: '染', blank: '留白', cun: '皴' }
  return [
    { title: '一 · 观势起稿', ink: '1', brush: 'ran', text: `先看整体构图，取清墨「染」出大势，理清${brush}的走向。` },
    { title: '二 · 立骨成形', ink: inkBy[main], brush: main, text: `用「${brushName[main]}」笔立出主体结构，这是《${brush}》的关键笔法。` },
    { title: '三 · 积墨层次', ink: '3', brush: 'cun', text: '层层加墨，分出浓淡干湿，让画面有前后空间。' },
    { title: '四 · 点苔留白', ink: '5', brush: 'dian', text: '焦墨点苔提神，适当留白作云水，全画便活。' }
  ]
}

/** pid -> 名称/作者/朝代/图式/题材/难度 */
const META = [
  { pid: 6, name: '匡庐图', author: '荆浩', dynasty: '五代', brush: '披麻皴', type: 'mountain', level: '进阶', desc: '荆浩全景山水，以披麻皴写庐山层峦，气象雄浑，开北方山水之宗。' },
  { pid: 7, name: '关山行旅图', author: '关仝', dynasty: '五代', brush: '点苔皴', type: 'mountain', level: '进阶', desc: '关仝继承荆浩，写关陕山川，笔简气壮，山峰耸峙如削。' },
  { pid: 8, name: '潇湘图', author: '董源', dynasty: '五代', brush: '披麻皴', type: 'mountain', level: '入门', desc: '董源江南山水代表，平缓山峦以披麻皴写出，水墨清淡温润。' },
  { pid: 9, name: '夏山图', author: '董源', dynasty: '五代', brush: '披麻皴', type: 'mountain', level: '进阶', desc: '董源夏日山居，层叠山峦与汀渚交错，笔法松秀，墨色苍润。' },
  { pid: 12, name: '五马图', author: '李公麟', dynasty: '宋', brush: '白描', type: 'figure', level: '挑战', desc: '李公麟白描杰作，以纯净线条写五马与牵马人，不施色彩而神采毕现。' },
  { pid: 13, name: '早春图', author: '郭熙', dynasty: '宋', brush: '卷云皴', type: 'mountain', level: '挑战', desc: '郭熙全景巨作，山石如云卷动，用卷云皴写早春山色，气韵生动。' },
  { pid: 20, name: '万壑松风图', author: '李唐', dynasty: '宋', brush: '斧劈皴', type: 'mountain', level: '挑战', desc: '李唐以北宗斧劈皴写万壑松风，山石方硬峭拔，笔力雄健。' },
  { pid: 21, name: '踏歌图', author: '马远', dynasty: '宋', brush: '斧劈皴', type: 'mountain', level: '进阶', desc: '马远"一角"构图，斧劈皴写峭峰，田埂上村民踏歌而归，富有生活气息。' },
  { pid: 22, name: '溪山清远图', author: '夏圭', dynasty: '宋', brush: '斧劈皴', type: 'mountain', level: '挑战', desc: '夏圭"半边"构图，长卷写江南清远山水，墨色淋漓，笔法简劲。' },
  { pid: 23, name: '泼墨仙人图', author: '梁楷', dynasty: '宋', brush: '泼墨', type: 'figure', level: '进阶', desc: '梁楷减笔泼墨人物，寥寥数笔写出仙人醉态，笔墨酣畅，开写意新境。' },
  { pid: 27, name: '鹊华秋色图', author: '赵孟頫', dynasty: '元', brush: '披麻皴', type: 'mountain', level: '进阶', desc: '赵孟頫写济南鹊山华不注，一平一尖两山相望，设色清雅，复古出新。' },
  { pid: 33, name: '青卞隐居图', author: '王蒙', dynasty: '元', brush: '解索皴', type: 'mountain', level: '挑战', desc: '王蒙以解索皴、牛毛皴层层积染，写卞山隐居，繁密苍郁，气象深沉。' },
  { pid: 42, name: '墨葡萄图', author: '徐渭', dynasty: '明', brush: '泼墨', type: 'flower', level: '进阶', desc: '徐渭大写意花鸟，泼墨写藤蔓葡萄，纵横恣肆，寄托胸中块垒。' },
  { pid: 46, name: '屈子行吟图', author: '陈洪绶', dynasty: '明', brush: '白描', type: 'figure', level: '挑战', desc: '陈洪绶白描人物，写屈原行吟泽畔，造型奇古，线条清圆细劲。' },
  { pid: 54, name: '层岩叠壑图', author: '髡残', dynasty: '清', brush: '披麻皴', type: 'mountain', level: '挑战', desc: '髡残写层岩叠壑，山石繁密，用披麻皴层层皴染，境界苍茫幽深。' },
  { pid: 58, name: '千岩万壑图', author: '龚贤', dynasty: '清', brush: '积墨', type: 'mountain', level: '挑战', desc: '龚贤以积墨法写千岩万壑，层层皴染，墨色浓重浑厚，光影沉郁。' },
  { pid: 60, name: '黄山图', author: '梅清', dynasty: '清', brush: '斧劈皴', type: 'mountain', level: '进阶', desc: '梅清写黄山奇峰，构图险峻，笔法灵动，得黄山烟云之趣。' },
  { pid: 61, name: '山水清音图', author: '石涛', dynasty: '清', brush: '披麻皴', type: 'mountain', level: '挑战', desc: '石涛山水清音，笔法纵肆多变，皴点自由，主张"笔墨当随时代"。' }
]

export const MORE_WORKS = META.map((m, i) => ({
  id: 'w' + m.pid,
  name: m.name,
  author: m.author,
  dynasty: m.dynasty,
  pid: m.pid,
  brush: m.brush,
  level: m.level,
  desc: m.desc,
  pattern: buildPattern(m.pid * 7 + i, m.type),
  steps: stepsFor(m.brush)
}))

export default MORE_WORKS
