// 队友展示板的 12 关赏析内容 + SVG 视觉，融合进 Vue 首页使用。
// 数据来源：仓库根目录 index-full.html（队友 11-jpg-eng 提供，原文件保持不动）。

export const LEVELS = [
  { type: '名画赏析', title: '清明上河图', author: '北宋 · 张择端', dynasty: '北宋', year: '约1100年',
    desc1: '《清明上河图》以长卷形式，生动记录了北宋都城汴京的城市面貌与当时社会各阶层的生活状况，是中国古代风俗画的巅峰之作。',
    desc2: '全图构图疏密有致，人物、舟船、桥梁、店铺错落其间，被誉为“中华第一神品”，也是研究宋代社会的重要图像史料。',
    facts: ['画种：风俗长卷', '形式：绢本设色', '藏地：故宫博物院'], color: '#8a9a6b' },
  { type: '名画赏析', title: '富春山居图', author: '元 · 黄公望', dynasty: '元', year: '1350年',
    desc1: '《富春山居图》是元代画家黄公望晚年的代表作，以浙江富春江为背景，描绘山川平远、林木苍秀的江南景致。',
    desc2: '全图用墨淡雅，山石皴法洒脱，被誉为“画中之兰亭”，对后世文人山水画影响深远。',
    facts: ['画种：文人山水', '形式：纸本水墨', '特点：平淡天真'], color: '#7f9a8e' },
  { type: '名画赏析', title: '千里江山图', author: '北宋 · 王希孟', dynasty: '北宋', year: '1113年',
    desc1: '《千里江山图》是十八岁画家王希孟的唯一传世作品，以青绿设色描绘连绵山峦与浩渺江湖，气势恢宏。',
    desc2: '全卷构图宏大，设色瑰丽，将青绿山水推向巅峰，是中国十大传世名画之一。',
    facts: ['画种：青绿山水', '形式：绢本设色', '长度：近12米'], color: '#6f9479' },
  { type: '名画赏析', title: '溪山行旅图', author: '北宋 · 范宽', dynasty: '北宋', year: '约1000年',
    desc1: '《溪山行旅图》以雄浑的巨碑式构图著称，主峰巍峨耸立，占据画面三分之二，给人以强烈的视觉震撼。',
    desc2: '范宽用“雨点皴”表现山石质感，兼具北方山水的雄强与写实精神，被尊为北宋山水典范。',
    facts: ['画种：全景山水', '形式：绢本水墨', '技法：雨点皴'], color: '#7a8b7f' },
  { type: '名画赏析', title: '墨梅图', author: '元 · 王冕', dynasty: '元', year: '约1340年',
    desc1: '《墨梅图》以水墨绘梅花，枝干挺劲，花朵疏朗，不假丹青而自有清气。',
    desc2: '画上题诗“不要人夸好颜色，只留清气满乾坤”，将文人画“诗书画印”一体的精神体现得淋漓尽致。',
    facts: ['画种：文人花鸟', '形式：纸本水墨', '精神：清气满乾坤'], color: '#9a8b7a' },
  { type: '文人介绍', title: '苏 轼', author: '北宋 · 文学家、书画家', dynasty: '北宋', year: '1037—1101',
    desc1: '苏轼是北宋中期文坛领袖，诗、词、文、书、画皆精，主张“诗画本一律，天工与清新”。',
    desc2: '他提倡文人画理论，强调画作应寄托胸臆、抒发情感，对后世文人画的发展影响深远。',
    facts: ['身份：唐宋八大家之一', '号：东坡居士', '主张：诗画一律'], color: '#8a8f7a' },
  { type: '文人介绍', title: '王 维', author: '唐 · 诗人、画家', dynasty: '唐', year: '701—761',
    desc1: '王维被后世尊为文人画之祖，以山水田园诗画著称，主张“画中有诗，诗中有画”。',
    desc2: '其水墨山水清淡自然，追求意境与禅意，奠定了文人画“以淡为宗”的审美基调。',
    facts: ['称号：诗佛', '画风：水墨淡彩', '理念：诗中有画'], color: '#7f948a' },
  { type: '文人介绍', title: '唐 寅', author: '明 · 书画家', dynasty: '明', year: '1470—1524',
    desc1: '唐寅字伯虎，吴门画派代表人物，山水、人物、花鸟无所不精，才情横溢。',
    desc2: '其作品兼具文人雅趣与市井气息，笔墨潇洒，题跋风趣，深受后世喜爱。',
    facts: ['称号：江南第一才子', '流派：吴门画派', '擅长：山水人物'], color: '#9a8f7f' },
  { type: '文人介绍', title: '八大山人', author: '清 · 画家', dynasty: '清', year: '1626—1705',
    desc1: '八大山人朱耷为明宗室遗民，其画笔墨简练孤傲，常以白眼向鱼的禽鸟寄托亡国之痛。',
    desc2: '画面大量留白，构图奇崛，将文人画的写意精神推向极致，影响近现代画坛深远。',
    facts: ['身份：明宗室遗民', '画风：简笔写意', '特点：墨点无多泪点多'], color: '#7a808c' },
  { type: '朝代脉络', title: '唐 · 画中有诗', author: '文人画的源头', dynasty: '唐', year: '618—907',
    desc1: '唐代王维、郑虔等人以诗入画，水墨山水初具雏形，文人画的精神内核开始孕育。',
    desc2: '这一时期的绘画由工笔重彩逐渐向水墨写意过渡，为后世文人画奠定了理论与审美基础。',
    facts: ['关键词：诗画同源', '代表：王维', '画风：水墨初兴'], color: '#9a907a' },
  { type: '朝代脉络', title: '宋 · 格物致知', author: '文人画的成熟', dynasty: '宋', year: '960—1279',
    desc1: '宋代文人画趋于成熟，苏轼、米芾等提出系统的文人画理论，强调“逸笔草草，不求形似”。',
    desc2: '山水画在宋代达到高峰，既有范宽的雄浑，也有郭熙的平远，格物精神与诗意并存。',
    facts: ['关键词：格物与写意', '代表：苏轼、米芾', '成就：山水高峰'], color: '#7f9a86' },
  { type: '朝代脉络', title: '元明清 · 写意风流', author: '文人画的鼎盛', dynasty: '元—清', year: '1271—1912',
    desc1: '元四家、明吴门画派、清四僧与扬州画派相继崛起，文人画成为画坛主流，诗书画印融为一体。',
    desc2: '各家各派争奇斗艳，写意精神不断深化，留下无数传世佳作，构筑起中国绘画的辉煌篇章。',
    facts: ['关键词：诗书画印', '代表：元四家、四僧', '影响：近现代画坛'], color: '#8a8a7d' }
]

// 文人立像
export function scholarSVG(robe, pose, scale) {
  const s = scale || 1
  let arms = ''
  if (pose === 'scroll') arms = `<rect x="16" y="96" width="34" height="9" rx="4" fill="#e8dcc0" stroke="#8b6f47" stroke-width="1.5"/><circle cx="16" cy="100.5" r="5" fill="#c9a24b"/><circle cx="50" cy="100.5" r="5" fill="#c9a24b"/>`
  else if (pose === 'fan') arms = `<path d="M46 104 Q64 78 82 104 Q64 96 46 104 Z" fill="#e8dcc0" stroke="#b8402c" stroke-width="1.5"/><line x1="64" y1="100" x2="64" y2="120" stroke="#8b6f47" stroke-width="3"/>`
  else if (pose === 'point') arms = `<path d="M78 100 L96 84" stroke="${robe}" stroke-width="9" stroke-linecap="round"/>`
  else arms = `<path d="M20 106 L16 130 M84 106 L88 130" stroke="${robe}" stroke-width="9" stroke-linecap="round"/>`
  return `<svg width="${52 * s}" height="${150 * s}" viewBox="0 0 100 160">
    <ellipse cx="50" cy="152" rx="34" ry="5" fill="rgba(0,0,0,.12)"/>
    <path d="M50 54 Q26 68 22 150 L78 150 Q74 68 50 54 Z" fill="${robe}" stroke="#2b2b2b" stroke-width="1.5"/>
    <path d="M50 54 L50 150" stroke="#f3e9d2" stroke-width="1.5" opacity=".6"/>
    <path d="M38 60 Q50 78 62 60" stroke="#f3e9d2" stroke-width="1.5" fill="none" opacity=".5"/>
    <rect x="30" y="104" width="40" height="6" fill="#8b6f47" opacity=".85"/>
    ${arms}
    <circle cx="50" cy="34" r="16" fill="#e6cba6" stroke="#2b2b2b" stroke-width="1.2"/>
    <path d="M38 34 q5 -4 10 0 M52 34 q5 -4 10 0" stroke="#2b2b2b" stroke-width="1.4" fill="none"/>
    <path d="M46 44 q4 8 8 0" stroke="#2b2b2b" stroke-width="1.3" fill="none"/>
    <ellipse cx="50" cy="19" rx="14" ry="5" fill="#3a3a3a"/>
    <path d="M40 18 Q50 6 60 18 Z" fill="#3a3a3a"/>
    <rect x="36" y="17" width="28" height="3" fill="#2b2b2b"/>
  </svg>`
}

// 卷轴画作
export function paintingSVG(color, scale) {
  const s = scale || 1
  return `<svg width="${58 * s}" height="${130 * s}" viewBox="0 0 70 160">
    <line x1="35" y1="2" x2="35" y2="14" stroke="#8b6f47" stroke-width="1.5"/>
    <rect x="8" y="14" width="54" height="6" rx="3" fill="#6b4f2a"/>
    <rect x="12" y="20" width="46" height="120" fill="#efe4c8" stroke="#2b2b2b" stroke-width="1"/>
    <path d="M12 110 Q25 78 38 104 Q50 82 58 100 L58 140 L12 140 Z" fill="${color}" opacity=".75"/>
    <path d="M12 128 Q28 108 44 126 Q52 116 58 124 L58 140 L12 140 Z" fill="#4f5f54" opacity=".7"/>
    <path d="M18 60 q6 -14 12 0 q-6 6 -12 0" fill="#8a9a8c" opacity=".5"/>
    <circle cx="48" cy="46" r="7" fill="#b8402c" opacity=".7"/>
    <line x1="44" y1="56" x2="50" y2="80" stroke="#2b2b2b" stroke-width="1" opacity=".4"/>
    <rect x="6" y="140" width="58" height="7" rx="3" fill="#6b4f2a"/>
  </svg>`
}

// 关卡详情大挂轴
export function bigArtSVG(level) {
  return `<svg viewBox="0 0 120 240" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="18" width="92" height="204" fill="#efe4c8" stroke="#2b2b2b" stroke-width="2"/>
    <rect x="10" y="12" width="100" height="8" rx="4" fill="#6b4f2a"/>
    <rect x="8" y="222" width="104" height="10" rx="4" fill="#6b4f2a"/>
    <line x1="60" y1="2" x2="60" y2="12" stroke="#8b6f47" stroke-width="2"/>
    <path d="M14 170 Q36 118 58 160 Q80 120 106 158 L106 210 L14 210 Z" fill="${level.color}" opacity=".8"/>
    <path d="M14 190 Q40 158 66 188 Q88 166 106 186 L106 216 L14 216 Z" fill="#405247" opacity=".85"/>
    <path d="M24 96 q10 -26 20 0 q-10 12 -20 0" fill="#8a9a8c" opacity=".55"/>
    <path d="M62 72 q12 -30 24 0 q-12 14 -24 0" fill="#8a9a8c" opacity=".45"/>
    <circle cx="86" cy="52" r="12" fill="#b8402c" opacity=".75"/>
    <line x1="78" y1="68" x2="84" y2="110" stroke="#2b2b2b" stroke-width="1.4" opacity=".5"/>
    <rect x="22" y="26" width="12" height="12" fill="#b8402c" opacity=".85"/>
    <text x="28" y="36" font-size="9" fill="#fff" text-anchor="middle" font-family="serif">印</text>
  </svg>`
}

export const NAV_GROUPS = ['名画赏析', '文人介绍', '朝代脉络']
