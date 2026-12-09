/**
 * 图片懒加载：v-lazy="url"
 * - 进入视口前保留占位区域（由 .lazy-image 样式提供固定比例）
 * - 加载失败自动降级为占位纹理，不影响其他内容
 */
const SRC = new WeakMap()
let observer = null

function ensureObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return observer
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        load(entry.target)
        observer.unobserve(entry.target)
      })
    },
    { rootMargin: '200px 0px', threshold: 0.01 }
  )
  return observer
}

function load(el) {
  const src = SRC.get(el)
  if (!src) {
    el.classList.add('lazy-error')
    return
  }
  el.classList.remove('lazy-error', 'lazy-loaded')
  el.addEventListener('load', () => el.classList.add('lazy-loaded'), { once: true })
  el.addEventListener('error', () => el.classList.add('lazy-error'), { once: true })
  el.src = src
}

export default {
  mounted(el, binding) {
    SRC.set(el, binding.value)
    el.classList.add('lazy-image')
    const io = ensureObserver()
    if (io) io.observe(el)
    else load(el)
  },
  updated(el, binding) {
    if (binding.value === binding.oldValue) return
    SRC.set(el, binding.value)
    el.classList.remove('lazy-loaded', 'lazy-error')
    const io = ensureObserver()
    if (io) io.observe(el)
    else load(el)
  },
  unmounted(el) {
    if (observer) observer.unobserve(el)
    SRC.delete(el)
  }
}
