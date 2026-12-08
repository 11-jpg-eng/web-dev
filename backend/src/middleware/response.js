/**
 * 统一返回结构 { code, msg, data }
 * 成功 code=200；编号不存在 code=404 msg="数据不存在"；参数错误 code=400
 */
function ok(res, data, msg = 'success') {
  return res.status(200).json({ code: 200, msg, data });
}

function fail(res, code, msg, data = null, httpStatus = 200) {
  return res.status(httpStatus).json({ code, msg, data });
}

function notFound(res) {
  return fail(res, 404, '数据不存在', null);
}

function badParam(res, msg = '参数错误：编号必须为正整数') {
  return fail(res, 400, msg, null);
}

function serverError(res, msg = '服务器内部错误') {
  return fail(res, 500, msg, null, 500);
}

module.exports = { ok, fail, notFound, badParam, serverError };
