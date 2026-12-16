/**
 * 会话内缓存：列表与详情按编号缓存，重复打开不重复请求。
 * 使用 sessionStorage，关闭标签页后自动失效。
 */
const PREFIX = 'lpm:cache:v2:'

function keyOf(key) {
  return PREFIX + key
}

export function getCache(key) {
  try {
    const raw = sessionStorage.getItem(keyOf(key))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setCache(key, value) {
  try {
    sessionStorage.setItem(keyOf(key), JSON.stringify(value))
  } catch {
    // 隐私模式或超出配额时静默降级为不缓存
  }
}

/** 命中缓存直接返回，未命中则请求并写入缓存 */
export async function withCache(key, fetcher) {
  const cached = getCache(key)
  if (cached !== null) return cached
  const data = await fetcher()
  setCache(key, data)
  return data
}

export function clearCache(key) {
  try {
    if (key) sessionStorage.removeItem(keyOf(key))
    else Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => sessionStorage.removeItem(k))
  } catch {
    // ignore
  }
}
