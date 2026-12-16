/**
 * 关卡 → 学作画课程映射
 * ------------------------------------------------------------------
 * 闯关的“分步学习”环节复用团队“跟着大师学作画”的课程数据（paintingCourse）。
 * - 官方 5 关：lid -> pid 固定对应 5 门现成课程
 * - 拓展关卡（根据后端作品数据生成）：用 buildCourseForPainting 按画科生成 10 步教学
 * 本文件只新增映射，不修改队友的课程数据。
 */
import { COURSES, courseByPid, buildCourseForPainting, kindOfSubject } from './paintingCourse'
import { isExtendedLid } from './extendedLevels'

/** 官方关 lid -> 课程 pid（关卡标题与课程名一一对应） */
const LID_TO_PID = {
  1: 15, // 墨竹 · 文同   -> 墨竹图
  2: 18, // 墨梅 · 杨无咎 -> 墨梅图
  3: 5,  // 六君子 · 倪瓒 -> 六君子图
  4: 1,  // 富春山居 · 黄公望 -> 富春山居图
  5: 23  // 泼墨仙人 · 梁楷 -> 泼墨仙人图
}

/** 根据课程种类推断 SVG 演示画法类型（官方课） */
function kindOf(course) {
  if (course.category === '人物') return 'figure'
  if (course.category === '山水') return 'landscape'
  if (course.name.includes('梅')) return 'plum'
  return 'bamboo'
}

/** 官方关课程 */
function officialCourse(lid) {
  const pid = LID_TO_PID[Number(lid)]
  return pid ? courseByPid(pid) : null
}

/**
 * 取某关对应的课程（含 steps）。
 * @param lid 关卡编号
 * @param lesson 关卡详情（拓展关需要其中的作品字段）
 */
export function courseForLid(lid, lesson = null) {
  if (isExtendedLid(lid) && lesson) {
    // 拓展关：由作品真实数据按画科生成 10 步教学（复用队友能力）
    const art = {
      pid: lesson.relate_pid || 0,
      name: lesson.painter ? lesson.title.split('·')[0] : lesson.title,
      theme: lesson.theme || '',
      keywords: lesson.keywords || '',
      intro: lesson.intro || '',
      img_url: lesson.img_url || ''
    }
    return buildCourseForPainting(art, lesson.painter || '')
  }
  return officialCourse(lid)
}

/** 取某关的演示元信息：kind / caption / seed */
export function demoForLid(lid, lesson = null) {
  const course = courseForLid(lid, lesson)
  if (!course) return null
  const kind = isExtendedLid(lid)
    ? (course.kind || kindOfSubject({ name: course.name, theme: course.category }))
    : kindOf(course)
  return {
    course,
    kind,
    caption: course.name,
    seed: Number(lid) || 15
  }
}

export { COURSES, LID_TO_PID }
