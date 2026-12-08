/**
 * 作品接口：GET /api/painting/list 、GET /api/painting/:pid
 */
const express = require('express');
const router = express.Router();
const db = require('../db');
const { ok, notFound, serverError } = require('../middleware/response');
const { validateId } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/asyncHandler');

// 全部作品
router.get('/list', asyncHandler(async (req, res) => {
  try {
    const data = await db.findAll('painting');
    return ok(res, data);
  } catch (err) {
    console.error('[painting/list]', err);
    return serverError(res);
  }
}));

// 单幅作品
router.get('/:pid', validateId('pid'), asyncHandler(async (req, res) => {
  try {
    const data = await db.findById('painting', req.params.pid);
    if (!data) return notFound(res);
    return ok(res, data);
  } catch (err) {
    console.error('[painting/:pid]', err);
    return serverError(res);
  }
}));

module.exports = router;
