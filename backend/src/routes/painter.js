/**
 * 画家接口：GET /api/painter/list 、GET /api/painter/:hid
 */
const express = require('express');
const router = express.Router();
const db = require('../db');
const { ok, notFound, serverError } = require('../middleware/response');
const { validateId } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/asyncHandler');

// 全部画家
router.get('/list', asyncHandler(async (req, res) => {
  try {
    const data = await db.findAll('painter');
    return ok(res, data);
  } catch (err) {
    console.error('[painter/list]', err);
    return serverError(res);
  }
}));

// 单个画家
router.get('/:hid', validateId('hid'), asyncHandler(async (req, res) => {
  try {
    const data = await db.findById('painter', req.params.hid);
    if (!data) return notFound(res);
    return ok(res, data);
  } catch (err) {
    console.error('[painter/:hid]', err);
    return serverError(res);
  }
}));

module.exports = router;
