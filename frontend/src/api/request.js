import axios from 'axios'

/**
 * 统一请求封装：
 * - 业务层只拿到响应中的 data 字段
 * - code !== 200 由响应拦截器统一抛错，业务层 catch 后降级展示
 */
const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json;charset=utf-8' }
})

request.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res && res.code === 200) {
      return res.data
    }
    const message = res?.message || '请求失败，请稍后重试'
    const error = new Error(message)
    error.code = res?.code
    return Promise.reject(error)
  },
  (error) => {
    let message = '网络异常，请稍后重试'
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      message = '请求超时，请稍后重试'
    } else if (error.response) {
      message = `服务异常（${error.response.status}），请稍后重试`
    }
    return Promise.reject(new Error(message))
  }
)

export default request
