/**
 * 本地画家肖像映射：按画家 hid 命名，放在 public/portraits/ 下。
 *
 * 图像来源均为真实图像，无 AI 生成：
 *  - 26 位有传世本人画像者：从 Wikidata P18 / Commons 公开画像下载
 *  - 其余画家：用其本人代表作真迹（古画，public/images/pN.png）作头像
 *  - 5 位无作品记录者：用画史公认归属的真迹图
 * 全部本地保存，不依赖外网。
 *
 * 扩展名按实际文件名（部分为 .png）。
 */
const LOCAL_PORTRAITS = {
  1: '/portraits/p1.jpg',
  2: '/portraits/p2.jpg',
  3: '/portraits/p3.jpg',
  4: '/portraits/p4.jpg',
  6: '/portraits/p6.png',
  7: '/portraits/p7.png',
  8: '/portraits/p8.png',
  9: '/portraits/p9.png',
  10: '/portraits/p10.png',
  11: '/portraits/p11.png',
  12: '/portraits/p12.png',
  13: '/portraits/p13.png',
  14: '/portraits/p14.png',
  16: '/portraits/p16.png',
  17: '/portraits/p17.jpg',
  18: '/portraits/p18.jpg',
  19: '/portraits/p19.png',
  20: '/portraits/p20.png',
  21: '/portraits/p21.png',
  22: '/portraits/p22.jpg',
  23: '/portraits/p23.png',
  24: '/portraits/p24.png',
  25: '/portraits/p25.png',
  26: '/portraits/p26.png',
  27: '/portraits/p27.png',
  28: '/portraits/p28.png',
  29: '/portraits/p29.png',
  30: '/portraits/p30.png',
  31: '/portraits/p31.png',
  32: '/portraits/p32.jpg',
  33: '/portraits/p33.png',
  34: '/portraits/p34.jpg',
  36: '/portraits/p36.png',
  38: '/portraits/p38.png',
  39: '/portraits/p39.png',
  40: '/portraits/p40.png',
  41: '/portraits/p41.png',
  42: '/portraits/p42.png',
  43: '/portraits/p43.png',
  44: '/portraits/p44.jpg',
  45: '/portraits/p45.jpg',
  46: '/portraits/p46.jpg',
  47: '/portraits/p47.jpg',
  48: '/portraits/p48.jpg',
  49: '/portraits/p49.png',
  50: '/portraits/p50.jpg',
  51: '/portraits/p51.jpg',
  52: '/portraits/p52.jpg',
  53: '/portraits/p53.jpg',
  54: '/portraits/p54.png',
  55: '/portraits/p55.jpg',
  56: '/portraits/p56.jpg',
  57: '/portraits/p57.png',
  58: '/portraits/p58.png',
  59: '/portraits/p59.png',
  60: '/portraits/p60.jpg',
  61: '/portraits/p61.jpg',
  62: '/portraits/p62.jpg',
  63: '/portraits/p63.png',
  64: '/portraits/p64.png',
  65: '/portraits/p65.png',
  66: '/portraits/p66.png',
  67: '/portraits/p67.png',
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
