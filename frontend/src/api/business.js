import request from './request'

/** 业务接口：与后端约定，路径和编号见需求文档第 2 章 */

export function getPainterList() {
  return request.get('/painter/list')
}

export function getPainter(hid) {
  return request.get(`/painter/${encodeURIComponent(hid)}`)
}

export function getPaintingList() {
  return request.get('/painting/list')
}

export function getPainting(pid) {
  return request.get(`/painting/${encodeURIComponent(pid)}`)
}

export function getBrushList() {
  return request.get('/brush/list')
}

export function getBrush(lid) {
  return request.get(`/brush/${encodeURIComponent(lid)}`)
}
