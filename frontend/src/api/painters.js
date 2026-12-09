import request from './request'

export function getPainters() {
  return request.get('/api/painter/list')
}
