/**
 * 本地画家肖像映射：从公开资源下载，放在 public/portraits/ 下，按画家 hid 命名。
 *
 * 用途：后端 painter.img_url 多为 Wikimedia 外网地址，国内加载慢/易失败。
 * 前端优先用本地肖像（存在即用），否则回退到后端 img_url，都没有则显示占位。
 *
 * 注意部分文件扩展名为 .png（p58/p64），按实际文件名映射。
 */
const LOCAL_PORTRAITS = {
  1: '/portraits/p1.jpg',
  2: '/portraits/p2.jpg',
  3: '/portraits/p3.jpg',
  4: '/portraits/p4.jpg',
  17: '/portraits/p17.jpg',
  18: '/portraits/p18.jpg',
  22: '/portraits/p22.jpg',
  32: '/portraits/p32.jpg',
  34: '/portraits/p34.jpg',
  44: '/portraits/p44.jpg',
  45: '/portraits/p45.jpg',
  46: '/portraits/p46.jpg',
  47: '/portraits/p47.jpg',
  48: '/portraits/p48.jpg',
  50: '/portraits/p50.jpg',
  51: '/portraits/p51.jpg',
  52: '/portraits/p52.jpg',
  53: '/portraits/p53.jpg',
  55: '/portraits/p55.jpg',
  56: '/portraits/p56.jpg',
  58: '/portraits/p58.png',
  60: '/portraits/p60.jpg',
  61: '/portraits/p61.jpg',
  62: '/portraits/p62.jpg',
  64: '/portraits/p64.png',
  68: '/portraits/p68.jpg'
}

/** 本地肖像对应的 hid 列表（供统计/调试） */
export const LOCAL_PORTRAIT_IDS = Object.keys(LOCAL_PORTRAITS)

/** 取得画家肖像地址：本地肖像优先，否则用后端 img_url */
export function portraitFor(painter) {
  if (!painter) return ''
  const local = LOCAL_PORTRAITS[String(painter.hid)]
  if (local) return local
  const remote = painter.img_url
  if (typeof remote === 'string' && remote.trim()) return remote.trim()
  return ''
}

export default portraitFor
