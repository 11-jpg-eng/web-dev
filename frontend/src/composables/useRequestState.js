import { ref, onUnmounted } from 'vue'

/**
 * 统一的请求状态：加载 / 成功 / 空 / 失败
 * LoadingMask 延迟 1 秒出现，避免闪烁
 */
export function useRequestState(fetcher, options = {}) {
  const isEmptyResult = options.isEmpty || ((data) => {
    if (data == null) return true
    if (Array.isArray(data)) return data.length === 0
    if (Array.isArray(data.list)) return data.list.length === 0
    if (Array.isArray(data.items)) return data.items.length === 0
    return false
  })

  const data = ref(null)
  const loading = ref(false)
  const showLoading = ref(false)
  const empty = ref(false)
  const error = ref('')

  let timer = null
  let serial = 0

  async function run(...args) {
    const current = ++serial
    clearTimeout(timer)
    error.value = ''
    empty.value = false
    loading.value = true
    timer = setTimeout(() => {
      if (loading.value && current === serial) showLoading.value = true
    }, 1000)

    try {
      const result = await fetcher(...args)
      if (current !== serial) return null
      data.value = result
      empty.value = isEmptyResult(result)
      return result
    } catch (e) {
      if (current !== serial) return null
      data.value = null
      error.value = e?.message || '加载失败，请稍后重试'
      return null
    } finally {
      if (current === serial) {
        clearTimeout(timer)
        loading.value = false
        showLoading.value = false
      }
    }
  }

  onUnmounted(() => clearTimeout(timer))

  return { data, loading, showLoading, empty, error, run }
}
