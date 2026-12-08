/** 节流：滚动与窗口尺寸变化统一使用，间隔不小于 100ms */
export function throttle(fn, delay = 100) {
  let last = 0
  let timer = null
  let lastArgs = null

  return function throttled(...args) {
    const now = Date.now()
    lastArgs = args
    const remain = delay - (now - last)
    if (remain <= 0) {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      last = now
      fn.apply(this, lastArgs)
    } else if (!timer) {
      timer = setTimeout(() => {
        timer = null
        last = Date.now()
        fn.apply(this, lastArgs)
      }, remain)
    }
  }
}
