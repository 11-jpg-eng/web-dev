/**
 * 编号参数基础校验：必须是正整数，否则在查询数据库前直接拦截
 */
function validateId(paramName) {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!/^\d+$/.test(String(value)) || Number(value) <= 0) {
      return res.status(200).json({
        code: 400,
        msg: `参数错误：${paramName} 必须为正整数`,
        data: null
      });
    }
    next();
  };
}

module.exports = { validateId };
