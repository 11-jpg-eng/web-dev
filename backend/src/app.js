/**
 * Express 应用装配：CORS / 路由 / 404 / 统一异常处理
 */
const express = require('express');
const cors = require('cors');
const config = require('./config');
const db = require('./db');
const { ok, fail, serverError } = require('./middleware/response');

const app = express();

// 跨域：课程作业阶段允许全部来源，前端 axios 可直接访问
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 服务信息：便于确认服务状态与当前数据源
app.get('/', (req, res) => {
  return ok(res, {
    name: '中国文人画数字赏析平台 - 后端查询服务',
    dataSource: db.mode,
    endpoints: [
      '/api/painter/list', '/api/painter/:hid',
      '/api/painting/list', '/api/painting/:pid',
      '/api/brush/list', '/api/brush/:lid',
      '/api/lesson/list', '/api/lesson/:lid'
    ]
  });
});

// 健康检查
app.get('/api/health', (req, res) => ok(res, { status: 'ok', dataSource: db.mode }));

// 业务路由
app.use('/api/painter', require('./routes/painter'));
app.use('/api/painting', require('./routes/painting'));
app.use('/api/brush', require('./routes/brush'));
app.use('/api/lesson', require('./routes/lesson'));

// 未匹配路由 → 统一 404
app.use((req, res) => {
  return fail(res, 404, '接口不存在', null, 404);
});

// 统一异常处理
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('[uncaught]', err && err.stack ? err.stack : err);
  if (res.headersSent) return next(err);
  return serverError(res);
});

module.exports = app;
