/**
 * 闯关 · 笔法四幕数据（依据「笔墨图式交互赏析」的九种笔法）
 * ------------------------------------------------------------------
 * 不再复用「跟着大师学作画」的十步临摹，而是把赏析页讲的九类笔法
 * （披麻、斧劈、点苔、卷云、留白、墨法、线描、设色、综合写意）做成
 * 四幕闯关：溯源（来历）→ 辨法（特征与用笔）→ 试笔（亲手落墨）→ 入画（运用与落款）。
 * 纯前端数据与判分，不改后端任何数据。
 */
import { visualProfileOf, profileOfId } from './brushVisual'
import { GUIDE_TRACKS, PRACTICE_WORDS, PRACTICE_INVITES } from './brushCoach'
import { QUEST_REWARDS } from './brushNarration'

export const QUEST_ACTS = [
  { key: 'origin', name: '溯源', hint: '翻卷轴 · 选灵感' },
  { key: 'sense', name: '辨法', hint: '火眼金睛 · 连连看' },
  { key: 'paint', name: '试笔', hint: '亲手落一笔' },
  { key: 'apply', name: '入画', hint: '补画 · 落款盖章' }
]

/** 溯源题四个选项的小图标（right 为正确项，wrongs 与 wrongs 顺序一致） */
const ORIGIN_ICONS = {
  longline: { right: '🌧️', wrongs: ['🪨', '🌫️', '🌀'] },
  chop: { right: '🪨', wrongs: ['🌧️', '🌫️', '☁️'] },
  dot: { right: '🌫️', wrongs: ['🪨', '🎐', '🌧️'] },
  swirl: { right: '🌀', wrongs: ['🌧️', '🪨', '⚫'] },
  blank: { right: '🚣', wrongs: ['🌊', '🎨', '🖌️'] },
  ink: { right: '🍶', wrongs: ['🪨', '🌫️', '🎋'] },
  line: { right: '🧵', wrongs: ['🪨', '✒️', '🌊'] },
  color: { right: '🏞️', wrongs: ['🖌️', '🌊', '⚫'] },
  composite: { right: '📜', wrongs: ['🎨', '✏️', '🌊'] }
}

/**
 * 辨法第一关「火眼金睛」：四幅动态小画里挑出本关笔法。
 * order 为打乱后的四个笔法 id（含本关自身，位置各不相同），explain 为揭晓解说。
 */
const SPY = {
  longline: {
    order: ['chop', 'dot', 'longline', 'swirl'],
    explain: '一条条长线顺着山坡披下来，不急不躁——这正是披麻皴。方劈、横点、圆卷都是别家的脾气。'
  },
  chop: {
    order: ['chop', 'longline', 'swirl', 'dot'],
    explain: '侧锋一扫，方硬的切面就出来了，像斧头劈石头——这就是斧劈皴。'
  },
  dot: {
    order: ['longline', 'dot', 'chop', 'line'],
    explain: '卧笔横点，点点聚成一团、散开几颗，像雨雾里的米氏云山——这就是点苔兼米点。'
  },
  swirl: {
    order: ['longline', 'chop', 'dot', 'swirl'],
    explain: '手腕转着圈走笔，线条圆转连绵，石头像泡在云气里——这就是卷云皴。'
  },
  blank: {
    order: ['dot', 'ink', 'blank', 'swirl'],
    explain: '画面只占一角，大片纸面空着不画，留白反倒成了主角——这就是留白。'
  },
  ink: {
    order: ['ink', 'longline', 'dot', 'color'],
    explain: '大块落墨、层层晕开，浓淡干湿分出好几层——这就是泼墨墨法。'
  },
  line: {
    order: ['chop', 'swirl', 'line', 'longline'],
    explain: '不涂不染，只靠一根中锋线提按出粗细——这就是线描白描。'
  },
  color: {
    order: ['line', 'color', 'ink', 'dot'],
    explain: '先有墨骨，再薄薄罩上赭石、石青石绿——这就是设色。'
  },
  composite: {
    order: ['composite', 'line', 'blank', 'chop'],
    explain: '几笔简形，题诗落款再盖朱印，诗书画印凑成一卷——这就是综合写意。'
  }
}

/** 彩蛋：各幕通关的小评语 */
export const ACT_CHEERS = {
  origin: '来历摸清啦！',
  spy: '眼力可以，一眼就认出它！',
  match: '特点全对上了，记得真牢！',
  paint: '这一笔有味道！',
  apply: '补上这一笔，整幅画活啦！'
}

/** 九种笔法的闯关名片 */
const META = {
  longline: { name: '披麻皴', short: '长线皴', kicker: '像一束麻丝顺着山坡披下来' },
  chop: { name: '斧劈皴', short: '侧锋劈砍', kicker: '侧着笔，一斧劈出硬石头' },
  dot: { name: '点苔 · 米点', short: '点簇', kicker: '啪啪几点，整座山都提神' },
  swirl: { name: '卷云皴', short: '卷曲', kicker: '手腕一转，云气卷起来' },
  blank: { name: '留白', short: '留白构图', kicker: '不画的地方才是主角' },
  ink: { name: '泼墨 · 墨法', short: '五色墨', kicker: '一滴墨化出五色层次' },
  line: { name: '线描 · 白描', short: '一根线', kicker: '一根线勾出衣带当风' },
  color: { name: '设色', short: '浅绛青绿', kicker: '先立墨骨，再薄罩一层色' },
  composite: { name: '综合写意', short: '诗书画印', kicker: '少画几笔，多留点意思' }
}

/** 每类笔法的四维属性 + 四道题（来历 / 特征 / 特点 / 运用） */
const BANKS = {
  longline: {
    dims: [
      { k: '用锋', v: '中锋' },
      { k: '走势', v: '顺坡' },
      { k: '速度', v: '舒缓' },
      { k: '墨色', v: '淡叠浓' }
    ],
    origin: {
      q: '披麻皴是董源看什么悟出来的？',
      right: '江南土山被雨水冲出的柔长纹路',
      wrongs: ['北方风霜劈出的方硬石棱', '雨雾里糊成一团的墨影', '云气在石头上打旋的涡纹'],
      explain: '董源住在江南，雨后看见坡面一道道柔长的水痕，就顺着它拉长线，画出了软乎乎的江南山。'
    },
    sense: [
      {
        q: '披麻皴落笔时，笔应该怎么走？',
        right: '中锋顺着山势，一笔笔往下拖',
        wrongs: ['侧锋猛扫，一刀切出方角', '笔躺下横点，点点成团', '手腕绕圈，画成螺旋线'],
        explain: '中锋顺坡拖长线，一笔披下来再叠一笔，山体才显得温润有厚度。'
      },
      {
        q: '哪一句才是披麻皴的线条特点？',
        right: '长线交叠，坡脚密、山脊疏',
        wrongs: ['短促方折，转角像刀切', '圆转连绵，像翻卷的云气', '只画极短一小笔，其余全空'],
        explain: '披麻皴靠长线的疏密叠层：坡脚密、山脊疏，再一遍遍加墨，由淡到浓。'
      }
    ],
    apply: {
      q: '黄公望画《富春山居图》，想让山坡松软温润，最该用哪一招？',
      right: '披麻长线顺山势层层叠加',
      wrongs: ['斧劈快扫出方硬切面', '米点横点铺满山体', '石青石绿厚重平涂'],
      explain: '《富春山居图》是披麻皴的集大成之作，长线不急不躁，像老人慢慢散步。'
    }
  },
  chop: {
    dims: [
      { k: '用锋', v: '侧锋' },
      { k: '走势', v: '横劈' },
      { k: '速度', v: '迅疾' },
      { k: '墨色', v: '浓而干' }
    ],
    origin: {
      q: '李唐为什么把毛笔侧过来画北方石头？',
      right: '北方石头被风霜劈得棱角分明，直笔勾太软',
      wrongs: ['江南土坡被雨冲出长纹', '雾里的山糊成一团墨影', '石头被云气缠绕得浑圆'],
      explain: '李唐画北方大山，索性把笔侧过来像挥斧一样横扫，一刀一个切面，斧劈皴就此诞生。'
    },
    sense: [
      {
        q: '斧劈皴的用笔要领是哪一句？',
        right: '笔侧斜压稳，起笔重、收笔利落',
        wrongs: ['笔尖轻轻贴纸，慢慢拖长线', '卧笔横点，聚散成团', '转着手腕绕圈不停'],
        explain: '侧锋横扫、起笔重收笔快，才能在纸上劈出方硬的面。'
      },
      {
        q: '斧劈皴画出来的石头，给人什么感觉？',
        right: '方硬棱角、黑白分明',
        wrongs: ['软绵绵像淋过雨的坡', '圆鼓鼓像一团云', '空空荡荡只剩一线'],
        explain: '转折见方、墨色黑白利落，不作拖泥带水，是北方山石的硬脾气。'
      }
    ],
    apply: {
      q: '要画一面陡峭坚硬、明暗分明的北方山壁，最合适的是？',
      right: '侧锋快扫，几刀劈出方平面',
      wrongs: ['中锋慢慢拖出长麻线', '三颗浓墨轻轻点上去', '薄薄罩一层石青石绿'],
      explain: '斧劈皴最擅长表现北方峭壁的方硬与明暗对比，南宋马远、夏圭也常这么画。'
    }
  },
  dot: {
    dims: [
      { k: '用锋', v: '卧笔' },
      { k: '落点', v: '聚散成组' },
      { k: '速度', v: '短促' },
      { k: '墨色', v: '大小浓淡' }
    ],
    origin: {
      q: '米芾父子画江南雨雾山，为什么干脆不勾轮廓？',
      right: '山被雨雾糊成一团团墨，卧笔横点更传神',
      wrongs: ['石头被风劈出棱角要侧锋', '衣带飘起来要用长线', '坡面雨水纹要一笔笔拉长'],
      explain: '雨雾里的山看不清轮廓，米氏父子用卧笔横点，点点相连，画出了「米氏云山」。'
    },
    sense: [
      {
        q: '点苔最讲究的节奏是？',
        right: '大小浓淡不一，聚成一团、散开几颗',
        wrongs: ['颗颗一样大，排成笔直一行', '一笔拖到底，越长越好', '先把整张纸点满再说'],
        explain: '点苔像撒豆子，要成组成簇、有聚有散，大小轻重都不同才活。'
      },
      {
        q: '一幅淡墨山水画得差不多了，怎么用最少的一笔让它「提神」？',
        right: '在山石坡脚处点几组浓墨苔点',
        wrongs: ['把整座山再涂黑一层', '给每棵树描上红边', '把天染成深蓝色'],
        explain: '大片淡墨里几颗浓点，一下把轮廓和层次点醒——这就是点苔的妙处。'
      }
    ],
    apply: {
      q: '米芾父子画云山，最典型的笔法是？',
      right: '卧笔横点，点点成团、浓淡相间',
      wrongs: ['侧锋快扫出方硬切面', '中锋长线层层披下', '只留一角、其余全白'],
      explain: '米点皴以卧笔横点写云山，墨色淋漓，故称「米氏云山」。'
    }
  },
  swirl: {
    dims: [
      { k: '用锋', v: '中锋' },
      { k: '走势', v: '圆转' },
      { k: '速度', v: '连贯' },
      { k: '墨色', v: '淡而流动' }
    ],
    origin: {
      q: '郭熙的卷云皴，是怎么画出来的？',
      right: '北方山石被风磨圆，山头常缠翻卷云气，于是转腕行笔',
      wrongs: ['看江南雨水冲出的长纹', '用侧锋像斧头一样劈石头', '只用浓墨点出山上的苔'],
      explain: '郭熙看山石棱角被风磨圆、云气缠绕，就手腕转圈行笔，线条卷起来像云。'
    },
    sense: [
      {
        q: '卷云皴行笔时，手腕应该怎么动？',
        right: '转着圈走笔，线条圆转不断',
        wrongs: ['笔直往下拉，越快越直越好', '横着扫，起笔重收笔快', '只点三下就收工'],
        explain: '手腕放松，一圈接一圈，线条不打折，石头才像泡在云气里。'
      },
      {
        q: '下面哪一个词最贴卷云皴的线条？',
        right: '圆转卷曲，连绵不断',
        wrongs: ['方折生硬，棱角分明', '短促孤立，颗颗分开', '又细又直，像尺子画出来'],
        explain: '圆转不说，还要连绵；卷云皴的线像云气翻卷，石头都软了。'
      }
    ],
    apply: {
      q: '画《早春图》里晨雾缠绕、圆浑起伏的山头，最适合用？',
      right: '卷云皴，转腕画出圆转云气线',
      wrongs: ['斧劈皴，快扫出方硬面', '大字题跋盖住山头', '只留一小角其余全白'],
      explain: '《早春图》正是郭熙用卷云皴画成，山石圆浑、云气流动。'
    }
  },
  blank: {
    dims: [
      { k: '落墨', v: '惜墨' },
      { k: '构图', v: '一角留白' },
      { k: '手法', v: '收住' },
      { k: '意境', v: '以无胜有' }
    ],
    origin: {
      q: '马远《寒江独钓图》只画一船一人，为何看的人却觉得满纸是水？',
      right: '不画水，留白让观者自己补出了浩渺江水',
      wrongs: ['因为船画得特别大', '因为纸被染成了蓝色', '因为画满了水波纹'],
      explain: '计白当黑——空出来的地方不是没有，而是云、是水、是远天，看得少反而想得多。'
    },
    sense: [
      {
        q: '留白构图的关键动作是？',
        right: '只勾一角或一线，其余大片全空着',
        wrongs: ['把纸的每个角落都填满', '越画越多，气势越足', '用淡墨把空白处刷一遍'],
        explain: '留白就是忍住不画：景挤在一角，大片空白反衬出开阔与安静。'
      },
      {
        q: '「计白当黑」说的到底是什么？',
        right: '把空白当成画面的一部分来经营',
        wrongs: ['白纸不够白要涂黑', '空白是画坏了剩下的', '用黑墨把留白补上'],
        explain: '留白不是没画，而是主动安排：空处就是水、就是天，是画面的呼吸。'
      }
    ],
    apply: {
      q: '想画倪瓒「一河两岸」那样疏淡空阔的水乡，最讲究的是？',
      right: '两岸只写近树远山，中间大片留作江水',
      wrongs: ['中间密密麻麻画满水波', '两岸各画一座高山压满画面', '整张纸都用赭石罩一遍'],
      explain: '《六君子图》近景疏树、中景空白水面、远景淡淡山峦，靠留白拉出辽阔。'
    }
  },
  ink: {
    dims: [
      { k: '用笔', v: '大笔饱墨' },
      { k: '墨法', v: '浓淡干湿' },
      { k: '速度', v: '慢晕' },
      { k: '层次', v: '积墨破墨' }
    ],
    origin: {
      q: '相传哪位画家喝到兴头上，直接把墨泼在纸上画云山？',
      right: '唐代王洽',
      wrongs: ['南宋李唐', '北宋郭熙', '元代倪瓒'],
      explain: '王洽泼墨成云山的故事流传最广，后来人们还把墨法总结成焦浓重淡清五色。'
    },
    sense: [
      {
        q: '「墨分五色」靠什么调出来？',
        right: '清水加多加少，墨就有焦浓重淡清的层次',
        wrongs: ['五种不同颜色的颜料', '换五支不同大小的毛笔', '让纸自己变色'],
        explain: '一砚墨只要加水多少不同，就能分出浓淡干湿；水多则淡，水少则浓。'
      },
      {
        q: '「破墨」是怎么一回事？',
        right: '趁湿用浓墨和淡墨相撞，边界自己化开',
        wrongs: ['等干了以后再叠一层', '把墨泼到纸上就不管了', '用清水把墨全洗掉'],
        explain: '积墨是干一遍再叠一遍；破墨是趁湿让浓淡相破，长出毛茸茸的边界。'
      }
    ],
    apply: {
      q: '想画浑厚又透气的雨山：先淡墨铺底，接下来最对的做法是？',
      right: '干后积墨加厚，趁湿用浓墨破开层次',
      wrongs: ['一次用最浓的墨涂死', '只勾轮廓完全不染墨', '只用一种淡墨平铺到底'],
      explain: '泼墨、积墨、破墨配合，才能厚而不闷，墨色像会呼吸。'
    }
  },
  line: {
    dims: [
      { k: '用锋', v: '中锋' },
      { k: '行笔', v: '一笔到底' },
      { k: '提按', v: '匀中带变' },
      { k: '墨色', v: '不敷色' }
    ],
    origin: {
      q: '顾恺之的线条被比作「春蚕吐丝」，因为它？',
      right: '匀细连绵，一笔画下去不断气',
      wrongs: ['又粗又短，颗颗分开', '方硬锋利，全是棱角', '淡得几乎看不见'],
      explain: '春蚕吐丝般的线，匀匀细细连到底；线描不涂颜色，全靠一根线立形。'
    },
    sense: [
      {
        q: '吴道子「吴带当风」的衣带为什么像被风吹起来？',
        right: '中锋行笔加提按，一笔挑出粗细变化',
        wrongs: ['用侧锋把衣带涂成墨块', '把衣带画得很粗很直', '给衣带染上鲜艳颜色'],
        explain: '按下去线粗、提起来线细，收笔一挑，衣带就活了，像要飘出纸面。'
      },
      {
        q: '画人物白描时，线条的粗细变化主要靠什么？',
        right: '手腕提按的轻重',
        wrongs: ['换不同颜色的笔', '用水把墨冲淡', '把线画得越多越好'],
        explain: '线描不靠明暗和颜色，靠提按、快慢、走势把衣纹和神态勾出来。'
      }
    ],
    apply: {
      q: '要画一身素衣、衣带被风轻轻掀起的古装人物，最合适的是？',
      right: '中锋一笔到底，提按之间收笔轻挑',
      wrongs: ['侧锋快劈出方硬面', '浓墨泼成一大团', '薄薄罩一层石青石绿'],
      explain: '白描不敷色，一根中锋线见提按、见风神，正是顾恺之、吴道子的看家本事。'
    }
  },
  color: {
    dims: [
      { k: '底子', v: '先立墨骨' },
      { k: '手法', v: '薄施淡染' },
      { k: '颜色', v: '赭石 / 青绿' },
      { k: '分寸', v: '色不碍墨' }
    ],
    origin: {
      q: '青绿山水「青绿」两层颜色从哪来？',
      right: '在墨骨上薄薄罩石青、石绿，一层层敷上去',
      wrongs: ['直接用青绿涂满整张纸', '用浓墨刷出青绿色', '把石青和石绿泼在画上不管'],
      explain: '先勾好墨骨，再薄薄敷石青石绿，一层层罩出富丽的青绿山水，《千里江山图》是极致。'
    },
    sense: [
      {
        q: '「浅绛」山水最常用哪种颜色薄薄罩一层？',
        right: '赭石',
        wrongs: ['石青', '大红', '金粉'],
        explain: '浅绛就是水墨上薄薄罩一层赭石，像秋阳照在山坡上，淡雅温润。'
      },
      {
        q: '「色不碍墨」是什么意思？',
        right: '颜色不能压住笔墨，要让底下的墨骨透出来',
        wrongs: ['画面只准用墨，不许上色', '颜色越鲜艳越好', '先上色再补墨线'],
        explain: '设色是陪衬：薄施淡染、透出墨骨，颜色才不飘不浮。'
      }
    ],
    apply: {
      q: '画秋山夕照，想在已经画好的墨骨上添一层暖意，最合适的是？',
      right: '薄薄罩一层赭石，透出原来的墨线',
      wrongs: ['用石青石绿把整座山盖住', '用金粉把墨线全部描一遍', '用浓墨再涂一遍'],
      explain: '赭石薄罩是浅绛山水的招牌，暖而不艳，墨骨仍然清清楚楚。'
    }
  },
  composite: {
    dims: [
      { k: '笔法', v: '以书入画' },
      { k: '造型', v: '形简意足' },
      { k: '构成', v: '诗书画印' },
      { k: '收尾', v: '题款盖章' }
    ],
    origin: {
      q: '苏轼说「诗画本一律」，文人画到最后还要补齐哪两样才算完整？',
      right: '题诗写字，再盖一方朱印',
      wrongs: ['把颜色涂得更亮', '把每个细节画到最像', '用最浓的墨把纸填满'],
      explain: '诗书画印相配：画里说不尽的，让诗句接着说；最后盖印，画面才平衡。'
    },
    sense: [
      {
        q: '「以书入画」是指什么？',
        right: '把写字的笔法和顿挫带进画里',
        wrongs: ['在画上抄一整篇文章', '用画画的笔去写字', '把画画当成练字'],
        explain: '赵孟頫等文人把书法的用笔带入绘画，线条顿挫有致，画里带着书卷气。'
      },
      {
        q: '文人写意画讲究「形简意足」，意思是？',
        right: '笔墨少一点，意思反而更足',
        wrongs: ['画得越满越有学问', '形状越像越好', '颜色越多越高级'],
        explain: '减笔写意，少画几笔、多留点想头，笔越少味道越足。'
      }
    ],
    apply: {
      q: '画面右侧空、整幅画有点失衡，落款盖章放在哪里最合适？',
      right: '在右侧空处题两句诗并盖印，稳住画面重心',
      wrongs: ['在画正中间写满大字', '盖十几个印把空地填满', '不题字也不盖章，让它空着'],
      explain: '诗书画印落在一张纸上，题款与朱印既是落款，也是构图的一部分。'
    }
  }
}

/** 官方 5 关的主笔法（与赏析页九类笔法一一对应，保证覆盖不同笔法） */
const OFFICIAL_GROUP = { 1: 'line', 2: 'dot', 3: 'blank', 4: 'longline', 5: 'ink' }

/** 关卡 → 九类笔法 id：官方关按预设，拓展关按名称/关键词/画科匹配赏析页分组 */
export function groupForLesson(lesson) {
  if (!lesson) return 'longline'
  const lid = Number(lesson.lid)
  if (OFFICIAL_GROUP[lid]) return OFFICIAL_GROUP[lid]
  const text = `${lesson.title || ''} ${lesson.theme || ''} ${lesson.keywords || ''}`
  // visualProfileOf 返回的是赏析页里的具体笔法（id），不是大类（group）
  const hit = visualProfileOf({ name: text })
  return hit?.id || 'composite'
}

/** 题目组装：把正确项按序号错开放，避免答案总在同一个位置 */
function buildQuestion(raw, seed, icons) {
  const pos = (seed * 3 + 1) % 4
  const items = raw.wrongs.slice(0, 3).map((text, i) => ({
    text,
    icon: icons?.wrongs?.[i] || '·'
  }))
  items.splice(pos, 0, { text: raw.right, icon: icons?.right || '·' })
  return {
    q: raw.q,
    options: items.map((x) => x.text),
    icons: items.map((x) => x.icon),
    answer: pos,
    explain: raw.explain
  }
}

/** 来历故事切成三段，供「卷轴封签」逐段翻开 */
function splitStory(story) {
  const sents = (String(story || '').match(/[^。！？]+[。！？]?/g) || []).filter((s) => s.trim())
  if (sents.length >= 3) {
    const groups = [[], [], []]
    sents.forEach((s, i) => groups[Math.min(2, Math.floor((i * 3) / sents.length))].push(s))
    return groups.map((g) => g.join('')).filter(Boolean)
  }
  const s = String(story || '')
  const n = Math.ceil(s.length / 3)
  return [s.slice(0, n), s.slice(n, n * 2), s.slice(n * 2)].filter(Boolean)
}

/** 按 id 取笔法名字（火眼金睛揭晓干扰项用） */
export function brushNameById(id) {
  return (META[id] || META.longline).name
}

/** 提示：每类笔法在连连看里的顺序（右侧打乱） */
const MATCH_ORDER = {
  longline: [1, 2, 0], chop: [2, 0, 1], dot: [0, 2, 1], swirl: [1, 0, 2], blank: [2, 1, 0],
  ink: [1, 2, 0], line: [2, 0, 1], color: [0, 2, 1], composite: [1, 0, 2]
}

/** 生成某关的四幕闯关内容 */
export function buildBrushQuest(lesson) {
  const id = groupForLesson(lesson)
  const meta = META[id] || META.longline
  const bank = BANKS[id] || BANKS.longline
  const profile = profileOfId(id)
  const reward = QUEST_REWARDS[id] || QUEST_REWARDS.longline
  const spyRaw = SPY[id] || SPY.longline
  return {
    id,
    name: meta.name,
    short: meta.short,
    kicker: meta.kicker,
    groupLabel: profile.groupLabel,
    analogy: profile.analogy,
    action: profile.action,
    story: profile.story,
    storySegments: splitStory(profile.story),
    traits: profile.traits,
    dims: bank.dims,
    origin: buildQuestion(bank.origin, 0, ORIGIN_ICONS[id]),
    sense: bank.sense.map((q, i) => buildQuestion(q, i + 1)),
    apply: buildQuestion(bank.apply, 3),
    spy: {
      order: spyRaw.order.slice(),
      explain: spyRaw.explain
    },
    matchOrder: (MATCH_ORDER[id] || MATCH_ORDER.longline).slice(),
    track: GUIDE_TRACKS[id] || GUIDE_TRACKS.longline,
    word: PRACTICE_WORDS[id] || PRACTICE_WORDS.longline,
    invite: PRACTICE_INVITES[id] || PRACTICE_INVITES.longline,
    badge: reward.badge,
    work: reward.work
  }
}

/** 关卡列表卡片用：本关笔法的名字 */
export function brushNameForLesson(lesson) {
  const id = groupForLesson(lesson)
  return (META[id] || META.longline).name
}

/** 星级（与闯关其它判分保持一致） */
function starsFor(score) {
  if (score >= 90) return 3
  if (score >= 75) return 2
  if (score >= 60) return 1
  return 0
}

/**
 * 四幕闯关判分（满分 100）：
 *   溯源 20 + 辨法 30（2 题均分）+ 试笔 30（妙 30 / 好 22）+ 入画 20（运用 15 + 盖章 5）
 * 返回结构与 GameResult 对齐（accuracy/score/stars），另附 quest 明细供结果页展示。
 */
export function judgeBrushQuest({ originCorrect = false, senseCorrect = 0, senseTotal = 2, strokeTier = '', applyCorrect = false, sealed = false, badge = '', work = '' } = {}) {
  const originScore = originCorrect ? 20 : 0
  const senseScore = Math.round(30 * (senseTotal ? Math.min(1, senseCorrect / senseTotal) : 0))
  const strokeScore = strokeTier === 'good' ? 30 : strokeTier === 'ok' ? 22 : 0
  const applyScore = (applyCorrect ? 15 : 0) + (sealed ? 5 : 0)
  const score = Math.min(100, originScore + senseScore + strokeScore + applyScore)
  return {
    accuracy: score,
    score,
    stars: starsFor(score),
    correct: (originCorrect ? 1 : 0) + senseCorrect + (applyCorrect ? 1 : 0),
    total: senseTotal + 2,
    wrongCells: [],
    quest: {
      originScore, senseScore, strokeScore, applyScore,
      originCorrect, senseCorrect, senseTotal, strokeTier, applyCorrect, sealed,
      badge, work
    }
  }
}
