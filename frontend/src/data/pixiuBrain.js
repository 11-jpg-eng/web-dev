import { PAINTER_ANECDOTES } from './painterAnecdotes'

/**
 * 小貔貅 · 文人画知识问答内核
 * 纯本地离线运行：基于画家 / 作品 / 趣事数据 + 内置画史词条作答，
 * 不依赖外部大模型或密钥，回答中可附带可点击的画家、作品跳转链接。
 */

const GREETING = [
  '你好呀～小貔貅来啦！我守着这一屋子文人画，谁是丹青妙手、哪幅画里有故事，尽管问我～',
  '吱～（歪头）欢迎来雅集！想听画家八卦、看名画门道，还是让我随手推一幅？',
  '来啦来啦！小貔貅已把《画史》翻到这一页，你问哪一位，我就替你讲哪一位～'
]

const GLOSSARY = [
  {
    keys: ['文人画', '什么是文人画', '文人画特点', '文人画之祖'],
    painter: '王维',
    text: '文人画是士大夫「以画写心」的画：不求形似逼真，讲究诗、书、画、印一体，借笔墨寄托胸中逸气。王维被尊为文人画之祖，苏轼提出「士人画」，到元代赵孟頫、黄公望一带臻于成熟，董其昌更以「南北宗」替它立了谱系。'
  },
  {
    keys: ['气韵生动', '气韵', '六法'],
    text: '「气韵生动」出自南朝谢赫《古画品录》「六法」，排在第一位。说的是画要有活气与精神风度，不单是画得像，而是让人觉得画里的人、山、竹都在呼吸。后来成了中国画最高的审美标尺。'
  },
  {
    keys: ['留白', '空白'],
    text: '留白不是「没画完」，而是把纸的本色当作水、雾、天、远意。倪瓒的山水大片空茫，八大的鱼四周空无一物，反倒让观者自己补出江湖与空气——「计白当黑」正是文人画的巧思。'
  },
  {
    keys: ['皴法', '披麻皴', '斧劈皴', '折带皴', '解索皴'],
    text: '皴法是用笔表现山石肌理与质感的套路：披麻皴长线松秀，适合江南土山（董源、黄公望）；斧劈皴侧锋猛扫，适合北方峭壁（李唐、马远）；折带皴方折干瘦，倪瓒最爱。看皴法，基本就能认出画家是哪一路人。'
  },
  {
    keys: ['泼墨', '泼彩', '写意', '大写意'],
    text: '泼墨是放开笔锋、以大块浓淡墨汁趁势倾泻，不求一笔一划交代清楚；写意则是以简练笔墨「写」出意趣。梁楷《泼墨仙人图》两三笔便活脱脱一个醉仙，是写意的极致；徐渭、八大山人、齐白石都沿这一脉往前走。'
  },
  {
    keys: ['工笔', '白描', '没骨'],
    text: '工笔用细线勾勒、层层渲染，工整细致（如宋代院体花鸟）；白描全靠墨线粗细顿挫立形，不施色彩（李公麟最擅）；没骨干脆不勾轮廓，直接以墨色点染成花叶（恽寿平拿手）。文人画虽崇写意，但这几样常常混着用。'
  },
  {
    keys: ['诗画合一', '诗中有画', '画中有诗'],
    text: '苏轼评王维「味摩诘之诗，诗中有画；观摩诘之画，画中有诗」。文人画常在画上题诗，让诗句与山水互相点破：画不到处诗来补，诗说尽处画又留余味。后来「题跋」成了画面构图的一部分。'
  },
  {
    keys: ['题跋', '题款', '印章', '钤印', '款识'],
    text: '题跋是画上写的诗文、年月与缘由，印章则是画家的名号、斋号或闲章。它们不只是签名：字的位置能压住画面重心，一方朱红小印还能在满纸墨色里提神。诗、书、画、印齐备，便是一幅完整的文人画。'
  },
  {
    keys: ['南北宗', '董其昌', '顿悟', '渐修'],
    painter: '董其昌',
    text: '董其昌借禅宗分南北宗论画：南宗重笔墨意趣、主张「顿悟」，奉王维、董源、元四家为正脉；北宗重勾勒刻画、讲究「渐修」，归李思训、马夏一路。这说法带有立场，却深刻影响了后世三百年的品评。'
  },
  {
    keys: ['元四家', '黄公望', '吴镇', '倪瓒', '王蒙'],
    text: '元四家指黄公望、吴镇、倪瓒、王蒙，均以山水寄隐逸之情：黄公望松秀苍茫（《富春山居图》），吴镇沉厚湿润，倪瓒疏简冷逸，王蒙繁密苍郁。四人把文人山水推到了「以笔墨写胸臆」的高峰。'
  },
  {
    keys: ['明四家', '吴门四家', '沈周', '文徵明', '唐寅', '仇英'],
    text: '明四家是苏州吴门画派的沈周、文徵明、唐寅、仇英。沈周浑厚、文徵明秀雅、唐寅潇洒带才子气、仇英工笔重彩最精。前三位偏文人写意，仇英更近院体，却同为吴门增色。'
  },
  {
    keys: ['扬州八怪', '郑板桥', '郑燮', '金农', '李鱓', '八大山人', '四僧', '四王'],
    text: '清初「四王」（王时敏、王鉴、王翚、王原祁）宗古法、重摹写，居画坛正统；「四僧」（弘仁、髡残、八大山人、石涛）则破法出新、寄寓遗民之痛。到乾隆年间，扬州画派「八怪」（郑板桥、金农、李鱓等）以怪诞率真、卖画为生，把文人画拉进市井烟火。'
  },
  {
    keys: ['胸有成竹', '文同', '墨竹'],
    painter: '文同',
    text: '「胸有成竹」出自苏轼《文与可画筼筜谷偃竹记》：文同画竹前，先要「得成竹于胸中」，落笔时一气贯注。墨竹自此成了文人「写胸中逸气」最趁手的题材，一枝一叶都能见出书法的提按顿挫。'
  },
  {
    keys: ['六要', '笔法记', '荆浩'],
    painter: '荆浩',
    text: '五代荆浩在《笔法记》里提出画之「六要」：气、韵、思、景、笔、墨，把谢赫六法发展到水墨山水上，还强调「搜妙创真」——既要搜罗山水之妙，又要写出自己的真意，是山水画的理论基石。'
  },
  {
    keys: ['画中之兰亭', '富春山居图', '剩山图', '无用师卷'],
    text: '《富春山居图》被董其昌赞为「画中之兰亭」，黄公望年近八十沿富春江慢慢写就。明末遭火分成两段：前段《剩山图》藏于浙江省博物馆，后段《无用师卷》藏于故宫博物院，一画两隔，成了流传佳话。'
  }
]

const HOWTO = [
  {
    test: /收藏|喜欢|红心|♡| favour|favorite/i,
    text: '看到心仪的画家或画作，点卡片右上角的 ♡ 就收进「我的收藏」啦；变红心 ♥ 表示已收藏。顶部导航和右下角都能打开「我的收藏」慢慢翻，存在浏览器本地，刷新也不会丢～'
  },
  {
    test: /趣味问答|答题|测验|闯关|游戏|问答/i,
    text: '页面右上角有「趣味问答」金按钮，点开是 10 道关于画家与作品的小题；想玩笔法挑战，去顶部导航的「闯关」还有四幕试笔与墨童陪练哦！'
  },
  {
    test: /学作画|怎么画|教程|步骤|画板|临摹/i,
    text: '顶部「学作画」里有 3 幅典型作品，也能搜索全部 60 幅画，选好后 10 步手把手看演示、读讲解，下面还有练习画板可以自己动笔～'
  },
  {
    test: /搜索|搜不到|怎么搜|筛选|朝代/i,
    text: '在上方搜索框输入画家名、朝代、画派、作品名，甚至趣事关键词（比如「洁癖」「白眼」「金带」）都能搜到；旁边的朝代胶囊可以一键筛选。'
  }
]

const CHITCHAT = [
  {
    test: /你是谁|叫什么|小貔貅|介绍一下你|留言/i,
    text: '我是小貔貅呀～专司替你守着这卷文人画：招财不招烦，解疑不含糊。画史轶闻、笔墨门道、哪幅画好看，问我就对啦！'
  },
  {
    test: /你好|您好|嗨|哈喽|hi|hello|在吗|早上好|晚上好/i,
    text: '你好呀～小貔貅正趴在《富春山居图》边上打盹，听见你来立刻精神了！想先聊哪位画家？'
  },
  {
    test: /谢谢|多谢|感谢|辛苦|厉害|可爱|萌|喜欢你/i,
    text: '嘿嘿，尾巴都摇起来了～能帮上忙就好，小貔貅继续替你翻画谱去！（顺手点个 ♡ 收藏，招财又招福～）'
  },
  {
    test: /再见|拜拜|bye|走了|下次/i,
    text: '慢走呀～画卷我先替你收好，下次来，小貔貅再讲个更有趣的画家轶事给你听！'
  }
]

const QUICK_ASK = [
  '谁是文人画之祖？',
  '讲个画家趣事',
  '推荐一幅名画',
  '什么是留白？',
  '元四家是谁？'
]

function clean(s) {
  return String(s || '').replace(/[《》「」『』？?！!。，,、\s]/g, '').toLowerCase()
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function linkOf(type, id, label) {
  return { type, id, label }
}

/** 组成画家回答 */
function painterAnswer(p, painters, paintings, withAnecdote = false) {
  const works = paintings.filter((w) => String(w.painter_hid) === String(p.hid))
  const an = PAINTER_ANECDOTES[p.hid]
  let text = `${p.name}，${p.dynasty || '朝代未详'} · ${p.category || '画家'}。${p.intro || ''}`
  if (withAnecdote && an) {
    text += `\n\n✦ 趣事「${an.tag}」：${an.text}`
  }
  if (works.length) {
    text += `\n\n本页收录TA的作品 ${works.length} 幅：${works.map((w) => `《${w.name}》`).join('、')}。`
  }
  const links = [linkOf('painter', p.hid, `看 ${p.name} 的画室`)]
  if (works[0]) links.push(linkOf('painting', works[0].pid, `《${works[0].name}》`))
  return { text, links }
}

/** 组成作品回答 */
function paintingAnswer(w, painters) {
  const p = painters.find((x) => String(x.hid) === String(w.painter_hid))
  let text = `《${w.name}》${p ? ` · ${p.dynasty || ''} ${p.name}` : ''}，${w.theme || '文人画'}。${w.intro || ''}`
  if (w.art_comment) text += `\n\n画里门道：${w.art_comment}`
  return {
    text,
    links: [
      linkOf('painting', w.pid, `展开《${w.name}》`),
      ...(p ? [linkOf('painter', p.hid, `拜访 ${p.name}`)] : [])
    ]
  }
}

/**
 * 主入口：返回 { text, links, suggestions }
 */
export function askPixiu(question, { painters = [], paintings = [] } = {}) {
  const raw = String(question || '').trim()
  const q = clean(raw)
  if (!q) return { text: '嗯？小貔貅竖起耳朵了，再说一遍呗～', links: [], suggestions: QUICK_ASK }

  // 1) 玩法与闲聊
  for (const item of CHITCHAT) {
    if (item.test.test(raw)) return { text: item.text, links: [], suggestions: QUICK_ASK.slice(0, 3) }
  }
  for (const item of HOWTO) {
    if (item.test.test(raw)) return { text: item.text, links: [], suggestions: QUICK_ASK.slice(0, 3) }
  }

  // 2) 推荐 / 随便看看
  if (/推荐|随便|不知道看什么|来点|介绍几位|逛逛|看什么好|随机/.test(raw)) {
    const w = pick(paintings)
    const p = w ? painters.find((x) => String(x.hid) === String(w.painter_hid)) : null
    if (w) {
      const a = paintingAnswer(w, painters)
      return {
        text: `小貔貅替你挑了一幅压箱底的：《${w.name}》${p ? `（${p.dynasty || ''} · ${p.name}）` : ''}。${w.intro || ''}\n\n点开就能慢慢看，画还会轻轻流动呢～`,
        links: a.links,
        suggestions: ['讲个画家趣事', '换一幅推荐', '什么是留白？']
      }
    }
  }

  // 3) 指定找趣事 / 八卦
  const wantAnecdote = /趣事|轶事|八卦|故事|好玩|冷知识|段子|趣闻/.test(raw)
  if (wantAnecdote) {
    const hitP = painters.find((p) => q.includes(clean(p.name)))
    if (hitP && PAINTER_ANECDOTES[hitP.hid]) {
      const an = PAINTER_ANECDOTES[hitP.hid]
      return {
        text: `这位${hitP.name}呀，最有意思的是「${an.tag}」：\n\n${an.text}`,
        links: [linkOf('painter', hitP.hid, `看 ${hitP.name} 的画室`)],
        suggestions: ['再讲一个', `介绍${hitP.name}`]
      }
    }
    const pool = painters.filter((p) => PAINTER_ANECDOTES[p.hid])
    if (pool.length) {
      const p = pick(pool)
      const an = PAINTER_ANECDOTES[p.hid]
      return {
        text: `来一则「${p.name}」的画史趣闻，标签是「${an.tag}」：\n\n${an.text}\n\n还想听谁的？直接报名字就行～`,
        links: [linkOf('painter', p.hid, `看 ${p.name} 的画室`)],
        suggestions: ['再讲一个', `介绍${p.name}`, '推荐一幅名画']
      }
    }
  }

  // 4) 直接命中画家名
  const hitPainter = painters.find((p) => p.name && q.includes(clean(p.name)))
  if (hitPainter) {
    return { ...painterAnswer(hitPainter, painters, paintings, wantAnecdote), suggestions: ['讲个画家趣事', '推荐一幅名画'] }
  }

  // 5) 直接命中作品名
  const hitPainting = paintings.find((w) => w.name && q.includes(clean(w.name)))
  if (hitPainting) {
    return { ...paintingAnswer(hitPainting, painters), suggestions: ['讲个画家趣事', '什么是留白？'] }
  }

  // 6) 画史词条
  const glossaryHit = GLOSSARY.find((g) => g.keys.some((k) => q.includes(clean(k)) || clean(k).includes(q)))
  if (glossaryHit && q.length >= 2) {
    const named = painters.find((p) => p.name === glossaryHit.painter)
    return {
      text: glossaryHit.text,
      links: named ? [linkOf('painter', named.hid, `拜访 ${named.name}`)] : [],
      suggestions: ['推荐一幅名画', '讲个画家趣事', '元四家是谁？']
    }
  }

  // 7) 朝代词条：某朝有哪些画家
  if (/哪些画家|有谁|画家有哪些|朝代/.test(raw)) {
    const d = ['唐', '五代', '宋', '元', '明', '清'].find((x) => q.includes(x))
    const list = d ? painters.filter((p) => p.dynasty === d) : []
    if (list.length) {
      return {
        text: `${d}代本页收录了 ${list.length} 位画家：${list.map((p) => p.name).join('、')}。点名字就能进画室看生平和作品～`,
        links: list.slice(0, 3).map((p) => linkOf('painter', p.hid, p.name)),
        suggestions: ['讲个画家趣事', '推荐一幅名画']
      }
    }
  }

  // 8) 关键词打分模糊匹配（画家 / 趣事 / 作品 / 词条）
  const scored = []
  painters.forEach((p) => {
    let score = 0
    const hay = [p.name, p.dynasty, p.category, p.keywords, p.intro].filter(Boolean).join(' ').toLowerCase()
    q.split(/[^\u4e00-\u9fa5a-z0-9]+/).filter((t) => t.length >= 2).forEach((t) => {
      if (hay.includes(t)) score += 3
      const an = PAINTER_ANECDOTES[p.hid]
      if (an && (an.tag + an.text).toLowerCase().includes(t)) score += 2
    })
    if (score) scored.push({ score, type: 'painter', item: p })
  })
  paintings.forEach((w) => {
    let score = 0
    const hay = [w.name, w.theme, w.keywords, w.intro].filter(Boolean).join(' ').toLowerCase()
    q.split(/[^\u4e00-\u9fa5a-z0-9]+/).filter((t) => t.length >= 2).forEach((t) => {
      if (hay.includes(t)) score += 2
    })
    if (score) scored.push({ score, type: 'painting', item: w })
  })
  scored.sort((a, b) => b.score - a.score)
  if (scored.length) {
    const top = scored[0]
    const res = top.type === 'painter'
      ? painterAnswer(top.item, painters, paintings, wantAnecdote)
      : paintingAnswer(top.item, painters)
    return { ...res, suggestions: ['讲个画家趣事', '推荐一幅名画'] }
  }

  // 9) 兜底
  const p = pick(painters.filter((x) => PAINTER_ANECDOTES[x.hid]))
  const tip = p ? `要不先听听「${p.name}」的「${PAINTER_ANECDOTES[p.hid].tag}」？` : '要不让我随手推一幅名画？'
  return {
    text: `呜…小貔貅把画谱翻了一圈，还没太摸准你说的「${raw}」～\n\n我可以陪你聊：画家生平与趣事、某幅名画的门道、皴法留白等术语，或者怎么收藏、怎么玩问答。${tip}`,
    links: [],
    suggestions: QUICK_ASK
  }
}

export { QUICK_ASK, GREETING }
