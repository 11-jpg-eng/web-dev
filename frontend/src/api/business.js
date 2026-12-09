import request from './request'
import { imageFor } from '@/data/paintingImages'

/**
 * 给作品数据补上本地真迹图：后端 img_url 为空时，用 public/paintings 下的真迹兜底。
 * 列表与详情结构统一处理，所有消费作品数据的页面（列表/详情/弹窗）自动生效。
 */
function withLocalImage(data) {
  const fill = (p) => (p && !p.img_url ? { ...p, img_url: imageFor(p) } : p)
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
