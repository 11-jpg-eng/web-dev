/**
 * 包装 async 路由，统一把 Promise 异常交给 Express 错误中间件
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { asyncHandler };
