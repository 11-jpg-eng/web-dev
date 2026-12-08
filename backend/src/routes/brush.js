/**
 * 笔墨图式接口：GET /api/brush/list 、GET /api/brush/:lid
 */
const express = require('express');
const router = express.Router();
const db = require('../db');
const { ok, notFound, serverError } = require('../middleware/response');
const { validateId } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/asyncHandler');

// 全部图式
router.get('/list', asyncHandler(async (req, res) => {
  try {
    const data = await db.findAll('brush');
    return ok(res, data);
  } catch (err) {
    console.error('[brush/list]', err);
    return serverError(res);
  }
}));

// 单条图式
router.get('/:lid', validateId('lid'), asyncHandler(async (req, res) => {
  try {
    const data = await db.findById('brush', req.params.lid);
    if (!data) return notFound(res);
    return ok(res, data);
  } catch (err) {
    console.error('[brush/:lid]', err);
    return serverError(res);
  }
}));

module.exports = router;
