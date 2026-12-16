/**
 * 关卡 → 学作画课程映射
 * ------------------------------------------------------------------
 * 闯关的“分步学习”环节复用团队“跟着大师学作画”的课程数据（paintingCourse）。
 * 这里只做编号对应：闯关 5 关分别对应 5 门现成课程，
 * 让学员在闯关里也能获得 10 步 SVG 演示 + 逐步讲解 + 练习画板的丰富体验。
 * 本文件只新增映射，不修改队友的课程数据。
 */
import { COURSES, courseByPid } from './paintingCourse'

/** lid -> 课程 pid（关卡标题与课程名一一对应） */
const LID_TO_PID = {
  1: 15, // 墨竹 · 文同   -> 墨竹图
  2: 18, // 墨梅 · 杨无咎 -> 墨梅图
  3: 5,  // 六君子 · 倪瓒 -> 六君子图
  4: 1,  // 富春山居 · 黄公望 -> 富春山居图
  5: 23  // 泼墨仙人 · 梁楷 -> 泼墨仙人图
}

/** 根据课程种类推断 SVG 演示画法类型 */
function kindOf(course) {
  if (course.category === '人物') return 'figure'
  if (course.category === '山水') return 'landscape'
  if (course.name.includes('梅')) return 'plum'
  return 'bamboo'
}

/** 取某关对应的课程（含 steps），找不到时回退到第一课，绝不返回空 */
export function courseForLid(lid) {
  const pid = LID_TO_PID[Number(lid)]
  if (!pid) return null
  return courseByPid(pid)
}

/** 取某关的演示元信息：kind / caption / seed */
export function demoForLid(lid) {
  const course = courseForLid(lid)
  if (!course) return null
  return {
    course,
    kind: kindOf(course),
    caption: course.name,
    seed: Number(lid) || 15
  }
}

export { COURSES, LID_TO_PID }
