import request from './request'

/**
 * 队友提供的作品照片：public/images/p{pid}.png，与数据库 60 幅作品一一对应。
 * 图片文件由队友维护，前端只读引用，不做任何改动。
 */
const TEAM_PIDS = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29, 31, 33, 35, 36, 37, 38, 39, 40, 41, 42,
  43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 60, 61,
  62, 63, 64, 65
])

/**
 * 给作品数据补上照片：后端 img_url 为空时，优先用队友的 images/p{pid}.png。
 * 队友照片缺失的个别编号（如苏轼枯木怪石图）留空，由 PaintingInfo 显示占位。
 * 列表与详情结构统一处理，所有消费作品数据的页面（列表/详情/弹窗）自动生效。
 */
function withLocalImage(data) {
  const fill = (p) => {
    if (!p || p.img_url) return p
    const pid = Number(p.pid)
    const img = TEAM_PIDS.has(pid) ? `/images/p${pid}.png` : ''
    return { ...p, img_url: img }
  }
  if (Array.isArray(data)) return data.map(fill)
  if (data && typeof data === 'object') return fill(data)
  return data
}

/** 业务接口：与后端约定，路径和编号见需求文档第 2 章 */

export function getPainterList() {
  return request.get('/painter/list')
}

export function getPainter(hid) {
  return request.get(`/painter/${encodeURIComponent(hid)}`)
}

export function getPaintingList() {
  return request.get('/painting/list').then(withLocalImage)
}

export function getPainting(pid) {
  return request.get(`/painting/${encodeURIComponent(pid)}`).then(withLocalImage)
}

export function getBrushList() {
  return request.get('/brush/list')
}

export function getBrush(lid) {
  return request.get(`/brush/${encodeURIComponent(lid)}`)
}
