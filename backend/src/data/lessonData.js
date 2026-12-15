/**
 * 交互式作画教学 · 关卡数据源（单一事实来源）
 * ------------------------------------------------------------------
 * 教学形式：拼豆式临摹。把代表作拆成 12x9 网格，每格对应一种「笔墨图式」，
 * 学习者按 target_map 逐格选择图式“拼”出目标画面，从而记住该作的图式构成。
 *
 * 本文件同时被两处使用：
 *   1. memory 数据源（src/db/index.js）——直接读取 lessons / targetMap
 *   2. scripts/generate_lesson_sql.js ——生成 lesson.sql 的建表与 INSERT
 * 因此 JS 与 SQL 永远不会不一致。
 */

// 8 种笔墨图式调色板：code 为单字符，前端据此上色与显示名称
const PATTERN_PALETTE = [
  { code: 'L', name: '留白', color: '#ffffff', tip: '计白当黑，此格留空不落笔，是画面的呼吸。' },
  { code: 'Z', name: '中锋', color: '#2b2b2b', tip: '中锋行笔，笔锋居中，线条圆劲挺拔。' },
  { code: 'C', name: '侧锋', color: '#666666', tip: '侧锋阔笔，笔毫侧卧，墨色横扫成面。' },
  { code: 'N', name: '皴法', color: '#8f8168', tip: '皴擦山石纹理，表现丘壑的肌理与质感。' },
  { code: 'D', name: '点苔', color: '#111111', tip: '浓墨点苔，聚散有致，提振画面精神。' },
  { code: 'R', name: '渲染', color: '#c2b8a6', tip: '淡墨渲染，层层积染，营造氤氲层次。' },
  { code: 'M', name: '浓墨', color: '#000000', tip: '浓墨重笔，凝聚画面重心，最见笔力。' },
  { code: 'G', name: '勾勒', color: '#444444', tip: '勾勒轮廓，以线立形，骨法用笔。' }
];

// 五幅典型作品的教学关卡（pattern 每行为 12 字符，'.' 表示留白）
const LESSONS = [
  {
    lid: 1,
    title: '墨竹·文同',
    painter: '文同',
    dynasty: '北宋',
    relate_pid: 15,
    img_url: '/images/p15.png',
    grid_rows: 9,
    grid_cols: 12,
    difficulty: 1,
    intro: '从一根中锋竹竿入手，体会“胸有成竹”：竿用中锋挺立，叶以侧锋撇出，浓墨点苔提神。',
    pattern: [
      '.....Z......',
      '.....Z..D...',
      '..D..Z.D....',
      '...D.Z......',
      '....DZ..D...',
      '..D..Z.D....',
      '.....Z......',
      '.....Z..D...',
      '.....Z......'
    ]
  },
  {
    lid: 2,
    title: '墨梅·杨无咎',
    painter: '杨无咎',
    dynasty: '南宋',
    relate_pid: 18,
    img_url: '/images/p18.png',
    grid_rows: 9,
    grid_cols: 12,
    difficulty: 2,
    intro: '以勾勒写枝、浓墨点花。枝贵瘦劲曲折，花贵疏朗，Lesson 重点在“疏影横斜”的留白经营。',
    pattern: [
      '............',
      '..G.....D...',
      '...G...D....',
      '....GGD.....',
      '..D..G..D...',
      '....G.G.....',
      '...D..GG....',
      '..G.....G...',
      '............'
    ]
  },
  {
    lid: 3,
    title: '六君子·倪瓒',
    painter: '倪瓒',
    dynasty: '元',
    relate_pid: 5,
    img_url: '/images/p5.png',
    grid_rows: 9,
    grid_cols: 12,
    difficulty: 2,
    intro: '倪瓒“一河两岸”的经典图式：上段六树挺立，中段大片留白为水，下段坡石皴擦，计白当黑。',
    pattern: [
      'Z.Z.Z.Z.Z.Z.',
      'Z.Z.Z.Z.Z.Z.',
      'NNNNNNNNNNNN',
      'DD.DD.DD.DD.',
      '............',
      '............',
      'NN........NN',
      '............',
      '............'
    ]
  },
  {
    lid: 4,
    title: '富春山居·黄公望',
    painter: '黄公望',
    dynasty: '元',
    relate_pid: 1,
    img_url: '/images/p1.png',
    grid_rows: 9,
    grid_cols: 12,
    difficulty: 3,
    intro: '以披麻皴写江南土山，长线交叠、坡脚略密，中部江水留白，点苔提神，体会平淡天真之气。',
    pattern: [
      '....NNNN....',
      '..NNNNNNNN..',
      '.NNRRRRRRNN.',
      'NNRR..RRRNNN',
      '............',
      'D..........D',
      '..NNN..NNN..',
      '.NNNNNNNNNN.',
      '............'
    ]
  },
  {
    lid: 5,
    title: '泼墨仙人·梁楷',
    painter: '梁楷',
    dynasty: '南宋',
    relate_pid: 23,
    img_url: '/images/p23.png',
    grid_rows: 9,
    grid_cols: 12,
    difficulty: 3,
    intro: '减笔画的极致：浓墨写头面，侧锋阔笔扫衣袍，寥寥数笔而形神兼具，体会“笔简意繁”。',
    pattern: [
      '....MMMM....',
      '...MCCCCM...',
      '...MMMMMM...',
      '....MCCM....',
      '..CCCCCCCC..',
      '.CCCCCCCCCC.',
      '.CCC..CCC...',
      '..CC....CC..',
      '............'
    ]
  }
];

const PALETTE_MAP = Object.fromEntries(PATTERN_PALETTE.map(p => [p.code, p]));

// 展开为 target_map 格子；'.' 视为留白 L；id 从 1 自增
function buildTargetMap() {
  const cells = [];
  let id = 1;
  LESSONS.forEach(lesson => {
    lesson.pattern.forEach((row, r) => {
      if (row.length !== lesson.grid_cols) {
        throw new Error(`关卡 ${lesson.lid} 第 ${r + 1} 行长度为 ${row.length}，应为 ${lesson.grid_cols}`);
      }
      [...row].forEach((ch, c) => {
        const code = ch === '.' ? 'L' : ch;
        const item = PALETTE_MAP[code];
        if (!item) throw new Error(`未知图式代码 ${code}（关卡 ${lesson.lid} 行${r + 1} 列${c + 1}）`);
        cells.push({
          id: id++,
          lesson_lid: lesson.lid,
          row_idx: r,
          col_idx: c,
          pattern_code: code,
          pattern_name: item.name,
          color: item.color
        });
      });
    });
  });
  return cells;
}

const TARGET_MAP = buildTargetMap();

// 关卡元信息（剥离 pattern 大数组），并统计需填格数（非留白）
const LESSONS_META = LESSONS.map(({ pattern, ...meta }) => ({
  ...meta,
  fillable_count: [...pattern].join('').replace(/\./g, '').length
}));

module.exports = {
  PATTERN_PALETTE,
  PALETTE_MAP,
  LESSONS,
  LESSONS_META,
  TARGET_MAP
};
