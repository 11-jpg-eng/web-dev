/**
 * painterCoach —— 名画作者逐笔陪练
 * 根据当前落笔的墨阶、笔刷、位置与目标底稿，以画作作者的第一人称口吻
 * 判断这一笔对不对，并给出正确的墨色、笔法与四种图式画笔的用法指导。
 */
import { INKS, BRUSHES } from './pixelWorks'
import { portraitFor } from './painterImages'

const inkName = (key) => INKS.find((i) => String(i.key) === String(key))?.name || '墨'
const brushInfo = (key) => BRUSHES.find((b) => b.key === key) || BRUSHES[0]
const brushName = (key) => brushInfo(key).name

/** 主图式对应的核心笔法与用笔口诀 */
const STYLE_GUIDE = {
  '披麻皴': { brush: 'cun', tip: '中锋长线，顺山势一层层披下，线条松秀不僵直，如麻皮散落。' },
  '折带皴': { brush: 'cun', tip: '侧锋横扫后顺势折转，笔方管硬，专写平坡石岸的转折骨力。' },
  '米点皴': { brush: 'dian', tip: '卧笔横点，浓淡错落相叠，点出江南烟雨的浑厚蒙茸。' },
  '雨点皴': { brush: 'dian', tip: '短促密集地向下点戳，如雨打山石，须层层积墨才见苍茫。' },
  '卷云皴': { brush: 'cun', tip: '笔锋圆转回旋，如云气卷动，中锋带侧写出山石起伏。' },
  '斧劈皴': { brush: 'cun', tip: '侧锋横劈，一笔扫出方硬石面，笔势峻利，宜配浓墨焦墨。' },
  '白描': { brush: 'cun', tip: '纯以细劲线条勾勒，不靠浓墨烘染，线要清圆有骨、起收分明。' },
  '泼墨': { brush: 'ran', tip: '大笔饱墨趁湿倾泻，一笔分出浓淡，重在气势淋漓而非逐格描摹。' },
  '积墨': { brush: 'ran', tip: '由淡至浓层层叠加，待干再加，越积越厚而不板滞。' },
  '点苔皴': { brush: 'dian', tip: '以焦墨错落点苔，醒出山石精神，点要疏密有致，不可排匀。' }
}

/** 四种画笔的使用要诀 */
const BRUSH_USAGE = {
  cun: '「皴」笔中锋或侧锋行线，用来立山石骨架、写肌理；顺山势走，忌笔笔僵直。',
  dian: '「点」笔卧笔点下，用来点苔、点叶、写烟岚；浓淡错落，点与点之间要透气。',
  ran: '「染」笔以水墨晕开，用来铺远山、分明暗层次；下笔要轻，层层加才干净。',
  blank: '「留白」笔擦去墨色，计白当黑，云气、水道、雪意全靠它留出来。'
}

/** 取当前画作作者肖像（lab/ 部署在子路径，使用相对路径） */
export function portraitOfWork(work) {
  if (!work) return './portraits/p3.jpg'
  const p = portraitFor({ hid: work.pid })
  if (p && p.startsWith('/')) return '.' + p
  return p || './portraits/p3.jpg'
}

/** 从主图式推断最契合的图式笔刷 */
export function mainBrushOf(work) {
  return STYLE_GUIDE[work?.brush]?.brush || 'cun'
}

/** 根据当前步骤推荐笔墨 */
function stepAdvice(work, stepIndex) {
  const s = work?.steps?.[stepIndex] || work?.steps?.[0]
  return s || null
}

/**
 * 逐笔判定 + 教学点评
 * @param {object} p
 * @param {object} p.work 当前作品
 * @param {number} p.r 行
 * @param {number} p.c 列
 * @param {string} p.ink 当前所选墨阶 key
 * @param {string} p.brush 当前所选笔刷 key
 * @param {number} p.stepIndex 当前临摹步骤
 * @param {number[][]} p.target 目标底稿
 * @param {boolean} p.isErase 这一笔是否为擦除
 */
export function coachStroke({ work, r, c, ink, brush, stepIndex = 0, target = [], isErase = false }) {
  const author = work?.author || '老师'
  const style = work?.brush || '皴法'
  const styleGuide = STYLE_GUIDE[style] || STYLE_GUIDE['披麻皴']
  const step = stepAdvice(work, stepIndex)
  const t = Number(target?.[r]?.[c] || 0)
  const usedInk = inkName(ink)
  const usedBrush = brushName(brush)

  // ---- 情况一：此格本该留白 ----
  if (t === 0) {
    if (isErase || brush === 'blank') {
      return {
        tone: 'good', ok: true,
        title: '留白留得对',
        say: `嗯，这一格擦得正好。《${work.name}》讲究计白当黑，空出来的地方是云气与流水。`,
        advice: '留白处不必补墨，让宣纸的素净透出来，画面才有呼吸。',
        brushTip: BRUSH_USAGE.blank,
        correctInk: '', correctBrush: 'blank', r, c
      }
    }
    return {
      tone: 'bad', ok: false,
      title: '这里应当留白',
      say: `慢着，第 ${r + 1} 行第 ${c + 1} 格不宜落墨——那是《${work.name}》里让云水透气的空处。`,
      advice: `请把这一格擦净：选「留白」笔，把刚落的「${usedInk}」擦掉。`,
      brushTip: `${BRUSH_USAGE.blank} ${styleGuide.tip}`,
      correctInk: '', correctBrush: 'blank', r, c
    }
  }

  // ---- 情况二：擦掉了本该有墨的格子 ----
  if (isErase || brush === 'blank') {
    return {
      tone: 'bad', ok: false,
      title: '这一格不能擦空',
      say: `这一格是山石（或主体）的一部分，擦掉就断了势。`,
      advice: `该补上「${inkName(t)}」，用「${brushName(styleGuide.brush)}」笔轻轻落回。`,
      brushTip: `${BRUSH_USAGE[styleGuide.brush]} 本画主图式是「${style}」：${styleGuide.tip}`,
      correctInk: String(t), correctBrush: styleGuide.brush, r, c
    }
  }

  const used = Number(ink)
  const inkOk = used === t
  const expectedStepBrush = step?.brush && step.brush !== 'blank' ? step.brush : styleGuide.brush
  const brushOk = brush === expectedStepBrush || brush === styleGuide.brush
    || (t <= 2 && brush === 'ran') || (t >= 5 && brush === 'dian')

  // ---- 情况三：墨色与笔法都对 ----
  if (inkOk && brushOk) {
    return {
      tone: 'good', ok: true,
      title: '这一笔，对极了',
      say: `好！「${usedInk}」配「${usedBrush}」，正是我画《${work.name}》时的分寸。`,
      advice: `继续照着淡色底稿点涂，${step ? `眼下这一步：「${step.title}」——${step.text}` : `保持「${style}」的节奏。`}`,
      brushTip: BRUSH_USAGE[brush],
      correctInk: String(t), correctBrush: brush, r, c
    }
  }

  // ---- 情况四：墨色对了，笔法不合 ----
  if (inkOk && !brushOk) {
    return {
      tone: 'warn', ok: false,
      title: '墨对了，笔法换一换',
      say: `墨色「${usedInk}」拿捏得准，只是这一笔该用「${brushName(expectedStepBrush)}」，不该用「${usedBrush}」。`,
      advice: `把笔刷切到「${brushName(expectedStepBrush)}」重落这一格：${step ? step.text : styleGuide.tip}`,
      brushTip: `${BRUSH_USAGE[expectedStepBrush]} 本画以「${style}」见长：${styleGuide.tip}`,
      correctInk: String(t), correctBrush: expectedStepBrush, r, c
    }
  }

  // ---- 情况五：墨色偏了 ----
  const diff = used - t
  const direction = diff > 0 ? '偏浓了' : '偏淡了'
  const adviceInk = inkName(t)
  // 墨色错时，以当前临摹步骤建议的笔刷为准，避免指导与步骤文字打架
  const suggestBrush = step?.brush && step.brush !== 'blank' ? step.brush : expectedStepBrush
  const inkReason = t <= 2
    ? '远山与烟岚要清淡，墨重了便压不住空灵。'
    : t >= 4
      ? '近处山石与苔痕要沉着，墨太淡立不起骨力。'
      : '中景须浓淡相济，过与不及都会坏了层次。'
  const authorLine = diff > 0
    ? `这一笔「${usedInk}」${direction}，该换「${adviceInk}」。${inkReason}`
    : `这一笔「${usedInk}」${direction}，该换「${adviceInk}」。${inkReason}`

  return {
    tone: 'bad', ok: false,
    title: `墨色${direction}`,
    say: `${authorLine}`,
    advice: `正确画法：第 ${r + 1} 行第 ${c + 1} 格用「${adviceInk}」＋「${brushName(suggestBrush)}」笔。${step ? `对照「${step.title}」：${step.text}` : ''}`,
    brushTip: `${BRUSH_USAGE[suggestBrush]} 本画主图式「${style}」：${styleGuide.tip}`,
    correctInk: String(t), correctBrush: suggestBrush, r, c
  }
}

export default coachStroke
