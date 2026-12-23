/**
 * 笔墨图式「生动赏析」配置：按图式名称/关键词归类到 9 种笔法表现，
 * 提供大白话比喻、三个一眼能懂的特点，以及动态笔触演示所需的参数。
 * 纯前端补充，不改动任何后端数据。
 */

const GROUPS = [
  {
    id: 'cun', label: '皴法', desc: '画山石肌理的笔法',
    match: /披麻|牛毛|解索|荷叶|乱柴|直擦|斧劈|折带|刮铁|钉头|马牙|矾头|鬼面|骷髅|卷云|弹涡|解锁|米点|雨点|豆瓣|芝麻|点苔|苔/,
    profiles: [
      {
        test: /斧劈|折带|刮铁|钉头|马牙|矾头|鬼面|骷髅/,
        id: 'chop',
        analogy: '像侧着刀刃劈石头，一刀一个方硬面',
        action: '侧锋横扫，起笔重、收笔利落，转折出棱角',
        story: '南宋李唐画北方大山，那里的石头被风霜劈得棱角分明，竖着慢慢勾根本画不出那股硬劲。他把毛笔侧过来，像挥斧头一样横扫几下，一刀就是一个切面。后来马远、夏圭接着用，画面只留一角，气势反而更足。',
        traits: [
          { title: '侧锋横扫', note: '笔躺下来擦过去，一笔一片', icon: 'chop' },
          { title: '方硬棱角', note: '转折见方，石头显得硬朗', icon: 'angle' },
          { title: '黑白利落', note: '一刀下去明暗分明，不作拖泥带水', icon: 'contrast' }
        ]
      },
      {
        test: /米点|雨点|豆瓣|芝麻|点苔|苔|落茄/,
        id: 'dot',
        analogy: '像往山上撒一把大小不一的墨点，一下就提神了',
        action: '卧笔或竖笔点下去，聚成一团、散成几颗',
        story: '米芾父子住在江南，天天看雨雾里的山：山轮廓都糊了，只剩一团团水墨。干脆不勾线了，把笔躺下来横着点，点点连成一片，画出了有名的「米氏云山」。后来画家又在山坡上点几颗浓墨，像给整幅画提了提神，这就是点苔。',
        traits: [
          { title: '聚散成组', note: '几点挨一起、几点散开，有节奏', icon: 'cluster' },
          { title: '大小浓淡', note: '大点重、小点轻，绝不一般齐', icon: 'dotsize' },
          { title: '点醒画面', note: '大片淡墨里几颗浓点，山就活了', icon: 'spark' }
        ]
      },
      {
        test: /卷云|弹涡|解锁/,
        id: 'swirl',
        analogy: '像云气在石头上打旋，一笔卷出一个涡',
        action: '手腕转着圈行笔，线条圆转不断',
        story: '北宋郭熙看北方山石经年风化，棱角磨圆了，山头还老缠着翻卷的云气。他便转着手腕画，线条一圈圈卷起来，石头像在云里浮着。《早春图》里的山，就是这么「卷」出来的。',
        traits: [
          { title: '圆转卷曲', note: '线条不打折，顺着弧线绕', icon: 'swirl' },
          { title: '连绵不断', note: '一笔接一笔，像云气翻卷', icon: 'flow' },
          { title: '烟岚流动', note: '石头像被云雾裹着，不生硬', icon: 'mist' }
        ]
      },
      {
        test: /.*/,
        id: 'longline',
        analogy: '像把一束麻丝顺着山坡披下来',
        action: '中锋顺着山势一笔笔往下拖，长线交叠、由淡到浓',
        story: '五代董源在江南看土山，雨水把坡面冲出一道道柔长的纹路，不像北方石头那样方硬。他就顺着坡势拉长线，一笔披下来、再叠一笔，山一下子变软了。黄公望画《富春山居图》用了这种笔法，一画就是好几年，线条不急不躁，像老人慢慢散步。',
        traits: [
          { title: '顺坡走线', note: '长线跟着山形弯，不硬拉直', icon: 'wave' },
          { title: '疏密叠层', note: '坡脚密、山脊疏，山就有厚度', icon: 'layers' },
          { title: '由淡到浓', note: '一遍遍加墨，越叠越温润', icon: 'ink' }
        ]
      }
    ]
  },
  {
    id: 'blank', label: '留白与构图', desc: '不画的地方也有戏',
    match: /留白|计白|空白|三远|边角|全景|平远|S\s*形|对角线|散点|分段|扇面|禅意|一角半边/,
    profiles: [{
      id: 'blank',
      analogy: '不画的地方才是主角——空白就是云、是水、是远',
      action: '只勾山的一角或一线，其余交给纸本身',
      story: '马远画《寒江独钓图》，整张纸只画一条小船、一个低头钓鱼的人，别的一个墨点都不加。可你盯着看，四周全是空荡荡的江水，天地静得能听见风。不画水，反倒比画满更让人觉得水无边——这就是「计白当黑」。',
      traits: [
        { title: '以无胜有', note: '不画水，留白就是浩渺的水', icon: 'blank' },
        { title: '一角半边', note: '景挤在一侧，反而更显开阔', icon: 'corner' },
        { title: '留想象', note: '看得少，想得多，意境就出来了', icon: 'eye' }
      ]
    }]
  },
  {
    id: 'ink', label: '墨法', desc: '水和墨怎么玩出层次',
    match: /泼墨|积墨|破墨|焦墨|宿墨|淡墨|浓墨|渴墨|冲墨|渍墨|拖泥带水|没骨|水墨/,
    profiles: [{
      id: 'ink',
      analogy: '一滴墨落进清水里，化开、叠厚、撞出新层次',
      action: '大块落墨，或层层积染，或浓淡互相冲撞',
      story: '相传唐代王洽喝到兴头上，把墨直接泼在纸上，顺势抹出云山，醒了连自己都觉得痛快。后来画家摸出了门道：水多加就是淡墨，少加是浓墨；等干一遍再叠一遍叫积墨，湿墨撞上浓墨叫破墨。同是一砚墨，能玩出好几种脾气。',
      traits: [
        { title: '墨分五色', note: '焦浓重淡清，靠加水调出来', icon: 'ink' },
        { title: '层层叠加', note: '干一遍再染一遍，厚而不闷', icon: 'layers' },
        { title: '浓淡相破', note: '湿墨碰浓墨，自己长出边界', icon: 'splash' }
      ]
    }]
  },
  {
    id: 'line', label: '线描', desc: '纯用一根线勾出形',
    match: /白描|铁线|兰叶|钉头鼠尾|游丝|曹衣|吴带|描/,
    profiles: [{
      id: 'line',
      analogy: '不涂颜色，只靠一根线的粗细轻重勾出衣纹和神态',
      action: '中锋匀速行笔，提按之间线粗细自然变化',
      story: '东晋顾恺之画人物不上颜色，一根线从衣领拖到裙摆，匀细不断，人称「春蚕吐丝」。到了唐代吴道子，线忽然活了：衣带一笔挑起来像被风吹跑，看的人觉得画中人要走了，所以有「吴带当风」的说法。',
      traits: [
        { title: '一根线到底', note: '不靠明暗，全看线', icon: 'wave' },
        { title: '提按出粗细', note: '按下去粗、提起来细', icon: 'taper' },
        { title: '衣带当风', note: '线一飘，人物就像动起来', icon: 'flow' }
      ]
    }]
  },
  {
    id: 'color', label: '设色', desc: '墨骨上再罩一层颜色',
    match: /浅绛|青绿|金碧|淡彩|设色/,
    profiles: [{
      id: 'color',
      analogy: '先用墨勾好骨架，再像上色一样淡淡罩一层',
      action: '墨线打底，赭石或石青石绿一层层敷上去',
      story: '文人画先立墨骨，再谈颜色：用赭石薄薄罩一层，像秋阳照在山坡上，叫「浅绛」；换成石青石绿一层层敷，就变成富丽夺目的青绿山水，《千里江山图》把这一路推到了极致。颜色再好看，也压不住底下的笔墨。',
      traits: [
        { title: '墨骨为先', note: '先有笔墨，颜色才不浮', icon: 'ink' },
        { title: '薄施淡染', note: '一层层罩，透得出底下的墨', icon: 'layers' },
        { title: '色不碍墨', note: '颜色是陪衬，不抢笔墨的风头', icon: 'contrast' }
      ]
    }]
  },
  {
    id: 'composite', label: '综合与写意', desc: '画法之外的文人趣味',
    match: /.*/,
    profiles: [{
      id: 'composite',
      analogy: '少画几笔、多留点意思，最后题字盖章才算完整',
      action: '以书入画、简笔写意，诗书画印落在一张纸上',
      story: '苏轼画完画总爱题几句诗，他说「诗画本一律」——画里说不尽的，让诗接着说。后来赵孟頫把写字的笔法带进画里，再盖上一方朱红小印，画面一下就平衡了。从此文人画不只要画得好，还要有意思、有学问。',
      traits: [
        { title: '以书入画', note: '写字的手势带进画里', icon: 'wave' },
        { title: '形简意足', note: '笔越少，味道越足', icon: 'blank' },
        { title: '诗书画印', note: '题跋配朱印，画面才平衡', icon: 'seal' }
      ]
    }]
  }
]

/** 名字由来：按名称关键词给一句大白话解释，让人一眼记住 */
const ORIGIN_NOTES = [
  [/披麻/, '长线一束束披散下来，像披开的麻丝'],
  [/斧劈/, '侧锋扫下去，像斧头劈木石'],
  [/折带/, '横笔一折，像折了一道的带子'],
  [/牛毛/, '细线密密排，像一身牛毛'],
  [/解索/, '线条弯转正绕，像解开的绳索'],
  [/卷云/, '线条卷着圈，像翻腾的云气'],
  [/米点|落茄/, '米芾父子爱用的横点，干脆叫「米点」'],
  [/雨点/, '短点密密麻麻，像下了一阵雨'],
  [/豆瓣/, '一颗颗短点，圆圆像豆瓣'],
  [/点苔|苔/, '点在山石上，代替石头上的青苔'],
  [/荷叶/, '线条从顶上分叉，像荷叶的筋'],
  [/钉头/, '起笔一顿重，像颗钉子头'],
  [/马牙/, '小方块排排站，像一排马牙'],
  [/乱柴/, '线条交错散乱，像一堆柴火'],
  [/留白|计白/, '纸上的空白不计较，反倒当主角用'],
  [/泼墨/, '墨直接往纸上泼，痛快淋淋漓漓'],
  [/积墨/, '干一遍叠一遍，墨越积越厚'],
  [/破墨/, '浓墨淡墨趁湿撞在一起，互相「破」开'],
  [/渴墨|焦墨/, '笔里水少，擦出来干巴巴的涩味'],
  [/白描/, '白纸上一根线，一点颜色不敷'],
  [/兰叶/, '一笔起收有粗细，像一片兰叶'],
  [/游丝/, '细得像蛛丝，连绵不断'],
  [/吴带/, '衣带飘起来，像吴道子画里被风吹的'],
  [/浅绛/, '水墨上薄薄罩一层赭石，像淡淡秋色'],
  [/青绿/, '石青石绿敷上去，山色浓丽'],
  [/诗书画印/, '画完题诗、写字、盖印，四样凑齐']
]

/** 按笔法 id 直接取赏析配置（供闯关页按笔法取来历、特点、动作口诀） */
export function profileOfId(id) {
  for (const g of GROUPS) {
    const p = g.profiles.find((x) => x.id === id)
    if (p) return { group: g.id, groupLabel: g.label, ...p }
  }
  const last = GROUPS[GROUPS.length - 1]
  return { group: last.id, groupLabel: last.label, ...last.profiles[0] }
}

export function nameOriginOf(name) {
  const n = String(name || '')
  const hit = ORIGIN_NOTES.find(([re]) => re.test(n))
  return hit ? hit[1] : '看一眼演示，名字的来历就明白了'
}

/** 小墨点角色的俏皮旁白，让画面会「说话」 */
export const BUDDY_LINES = {
  longline: '看我顺坡一拉～山就软了',
  chop: '侧锋！一刀切出硬棱角',
  dot: '啪、啪、啪，点几下就提神',
  swirl: '手腕转个圈，云气卷起来啦',
  blank: '这里我啥也不画……可全是水！',
  ink: '滴答，一滴墨化出一座山',
  line: '一根线，也能把衣带吹起来',
  color: '先勾墨骨，再轻轻罩层色',
  composite: '题两行字、盖个红印，收工！'
}

export const GROUP_TABS = GROUPS.map((g) => ({ id: g.id, label: g.label, desc: g.desc }))

/** 按名称与关键词取该图式的生动赏析配置 */
export function visualProfileOf(item) {
  const name = String(item?.name || item?.title || '')
  const kw = String(item?.keywords || '')
  const text = `${name} ${kw}`
  for (const g of GROUPS) {
    if (!g.match.test(text)) continue
    return { group: g.id, groupLabel: g.label, ...(g.profiles.find((p) => !p.test || p.test.test(text)) || g.profiles[0]) }
  }
  const last = GROUPS[GROUPS.length - 1]
  return { group: last.id, groupLabel: last.label, ...last.profiles[0] }
}

/** 按类别筛选图式列表 */
export function groupOf(item) {
  return visualProfileOf(item).group
}

/** 特点小图：极简 SVG 路径，让三个特点一眼看懂 */
export const TRAIT_ICONS = {
  chop: 'M4 20 L16 6 L22 12 L28 4',
  angle: 'M5 22 L13 10 L20 18 L27 7',
  contrast: 'M4 20 L14 8 L28 20 Z M4 8 L8 12',
  cluster: 'M8 14h2 M12 12h2 M15 15h2 M22 9h2 M24 13h2 M11 20h2',
  dotsize: 'M8 12a3 3 0 1 0 0 .1 M17 16a2 2 0 1 0 0 .1 M23 10a4 4 0 1 0 0 .1',
  spark: 'M6 22 Q16 10 26 20 M14 8h2 M13 9h4',
  swirl: 'M5 20 C8 8 22 6 24 14 C26 20 16 23 14 17 C13 13 19 12 19 16',
  flow: 'M4 18 C10 8 18 24 28 10',
  mist: 'M4 18 Q10 14 16 18 T28 18 M8 11 Q14 8 20 11',
  wave: 'M4 22 C9 12 13 20 18 10 C21 5 25 12 28 8',
  layers: 'M4 10 Q12 6 20 10 M6 16 Q14 12 24 16 M4 22 Q14 18 28 22',
  ink: 'M16 4 C10 12 7 16 7 20a9 9 0 0 0 18 0c0-4-3-8-9-16Z',
  blank: 'M4 20 Q12 12 20 18 M4 24 H28 M22 8h2 M25 11h1',
  corner: 'M4 24 L12 10 L20 24 Z M22 8h4v4',
  eye: 'M4 14 Q16 5 28 14 Q16 23 4 14 Z M16 14a2 2 0 1 0 0 .1',
  splash: 'M8 9 Q16 4 24 10 Q28 18 18 22 Q8 24 6 16 Z M12 13h6',
  taper: 'M4 22 Q14 16 28 7',
  seal: 'M9 6h14v18H9z M13 11h6 M13 16h6'
}
