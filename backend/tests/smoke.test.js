/**
 * 接口冒烟自测：node tests/smoke.test.js
 * 需先启动服务（npm start），默认 http://localhost:3001
 */
const http = require('http');

const BASE = process.env.TEST_BASE || 'http://localhost:3001';

function request(path) {
  return new Promise((resolve, reject) => {
    http.get(BASE + path, res => {
      let body = '';
      res.on('data', chunk => (body += chunk));
      res.on('end', () => {
        let json;
        try { json = JSON.parse(body); } catch (e) { return reject(new Error('非 JSON 响应: ' + body)); }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    }).on('error', reject);
  });
}

let pass = 0, failCount = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { failCount++; console.log('  FAIL  ' + name + (detail ? ' -> ' + detail : '')); }
}

(async () => {
  console.log('=== 接口冒烟自测 ' + BASE + ' ===');
  try {
    const cases = [
      ['/api/painter/list', '画家列表', 4],
      ['/api/painting/list', '作品列表', 5],
      ['/api/brush/list', '图式列表', 4]
    ];
    for (const [path, label, minExpected] of cases) {
      const r = await request(path);
      check(label + ' code=200', r.body.code === 200, JSON.stringify(r.body));
      check(label + ' 数据量>=' + minExpected, Array.isArray(r.body.data) && r.body.data.length >= minExpected, '实际 ' + (r.body.data || []).length);
      check(label + ' CORS 头', r.headers['access-control-allow-origin'] === '*', String(r.headers['access-control-allow-origin']));
    }

    for (const [path, label] of [
      ['/api/painter/3', '画家详情'],
      ['/api/painting/1', '作品详情'],
      ['/api/brush/1', '图式详情']
    ]) {
      const r = await request(path);
      check(label + ' 返回对象', r.body.code === 200 && r.body.data && typeof r.body.data === 'object', JSON.stringify(r.body).slice(0, 120));
    }

    for (const path of ['/api/painter/999', '/api/painting/999', '/api/brush/999']) {
      const r = await request(path);
      check(path + ' 404', r.body.code === 404 && r.body.msg === '数据不存在' && r.body.data === null, JSON.stringify(r.body));
    }

    for (const path of ['/api/painter/abc', '/api/painting/0', '/api/brush/-1']) {
      const r = await request(path);
      check(path + ' 400', r.body.code === 400, JSON.stringify(r.body));
    }

    // ---- 交互式作画教学模块 ----
    const lessonList = await request('/api/lesson/list');
    check('教学关卡列表 code=200', lessonList.body.code === 200, JSON.stringify(lessonList.body).slice(0, 120));
    check('教学关卡列表=5', Array.isArray(lessonList.body.data.lessons) && lessonList.body.data.lessons.length === 5, '实际 ' + (lessonList.body.data.lessons || []).length);
    check('图式调色板=8', Array.isArray(lessonList.body.data.palette) && lessonList.body.data.palette.length === 8);

    const lesson1 = await request('/api/lesson/1');
    check('关卡详情 code=200', lesson1.body.code === 200);
    check('关卡1目标格子=108', Array.isArray(lesson1.body.data.cells) && lesson1.body.data.cells.length === 108, '实际 ' + (lesson1.body.data.cells || []).length);
    const filled = (lesson1.body.data.cells || []).filter(c => c.pattern_code !== 'L');
    check('关卡1需填格=18', filled.length === 18, '实际 ' + filled.length);

    const lesson404 = await request('/api/lesson/999');
    check('关卡999 404', lesson404.body.code === 404);
    const lesson400 = await request('/api/lesson/abc');
    check('关卡abc 400', lesson400.body.code === 400);

    const health = await request('/api/health');
    check('健康检查', health.body.code === 200 && health.body.data.status === 'ok', JSON.stringify(health.body));
  } catch (e) {
    failCount++;
    console.log('  FAIL  请求异常: ' + e.message + '（请确认服务已启动）');
  }

  console.log('=== 结果：通过 ' + pass + '，失败 ' + failCount + ' ===');
  process.exit(failCount ? 1 : 0);
})();
