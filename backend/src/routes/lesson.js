/**
 * 交互式作画教学接口（拼豆式笔墨图式练习）
 *   GET /api/lesson/list  全部教学关卡（含图式调色板）
 *   GET /api/lesson/:lid  单个关卡详情（含目标图格子 target_map）
 */
const express = require('express');
const router = express.Router();
const db = require('../db');
const { PATTERN_PALETTE } = require('../data/lessonData');
const { ok, notFound, serverError } = require('../middleware/response');
const { validateId } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/asyncHandler');

// 全部关卡 + 调色板（前端据此渲染关卡选择卡片与图式按钮）
router.get('/list', asyncHandler(async (req, res) => {
  try {
    const lessons = await db.findAll('lesson');
    return ok(res, { palette: PATTERN_PALETTE, lessons });
  } catch (err) {
    console.error('[lesson/list]', err);
    return serverError(res);
  }
}));

// 单关详情 + 目标格子（前端据此渲染 9x12 拼豆网格）
router.get('/:lid', validateId('lid'), asyncHandler(async (req, res) => {
  try {
    const lesson = await db.findById('lesson', req.params.lid);
    if (!lesson) return notFound(res);
    const cells = await db.findCellsByLesson(req.params.lid);
    return ok(res, {
      ...lesson,
      palette: PATTERN_PALETTE,
      cells
    });
  } catch (err) {
    console.error('[lesson/:lid]', err);
    return serverError(res);
  }
}));

module.exports = router;
