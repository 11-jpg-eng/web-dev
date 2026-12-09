/**
 * 本地真迹图片映射：从 Wikimedia Commons 下载的公有领域名画真迹，
 * 放在 public/paintings/ 下，按作品 pid 命名。
 *
 * 用途：后端 img_url 字段为空时，前端用本地真迹图兜底，
 * 让作品列表、详情、图式关联弹窗都能显示真实画作。
 *
 * 有 17 幅（图式关联的 22 幅中的绝大部分）；未收录的返回空字符串，
 * 页面走原有的"图片暂缺"占位，不报错。
 */
const LOCAL_IMAGES = {
  1: '/paintings/1.jpg',      // 富春山居图 · 黄公望
  2: '/paintings/2.jpg',      // 渔庄秋霁图 · 倪瓒
  6: '/paintings/6.jpg',      // 匡庐图 · 荆浩
  7: '/paintings/7.jpg',      // 关山行旅图 · 关仝
  8: '/paintings/8.png',      // 潇湘图 · 董源
  9: '/paintings/9.jpg',      // 夏山图 · 董源
  12: '/paintings/12.png',    // 五马图 · 李公麟
  13: '/paintings/13.jpg',    // 早春图 · 郭熙
  16: '/paintings/16.png',    // 潇湘奇观图 · 米友仁
  20: '/paintings/20.png',    // 万壑松风图 · 李唐
  21: '/paintings/21.jpg',    // 踏歌图 · 马远
  22: '/paintings/22.jpg',    // 溪山清远图 · 夏圭
  23: '/paintings/23.jpg',    // 泼墨仙人图 · 梁楷
  27: '/paintings/27.jpg',    // 鹊华秋色图 · 赵孟頫
  33: '/paintings/33.jpg',    // 青卞隐居图 · 王蒙
  42: '/paintings/42.jpg',    // 墨葡萄图 · 徐渭
  46: '/paintings/46.jpg',    // 屈子行吟图 · 陈洪绶
  54: '/paintings/54.png',    // 层岩叠壑图 · 髡残
  58: '/paintings/58.jpg',    // 千岩万壑图 · 龚贤
  60: '/paintings/60.jpg',    // 黄山图 · 梅清（黄山十九景图册其一）
  61: '/paintings/61.jpg'     // 山水清音图 · 石涛
}

/** 取得作品图片地址：后端有 img_url 优先用后端，否则用本地真迹图 */
export function imageFor(painting) {
  if (!painting) return ''
  const remote = painting.img_url
  if (typeof remote === 'string' && remote.trim()) return remote.trim()
  return LOCAL_IMAGES[String(painting.pid)] || ''
}

export default imageFor
