/**
 * 启动入口
 */
const app = require('./app');
const config = require('./config');
const db = require('./db');

const server = app.listen(config.port, () => {
  console.log('--------------------------------------------------');
  console.log('  中国文人画数字赏析平台 · 后端查询服务已启动');
  console.log(`  地址: http://localhost:${config.port}`);
  console.log(`  数据源: ${db.mode === 'mysql' ? 'MySQL (' + config.mysql.host + ':' + config.mysql.port + '/' + config.mysql.database + ')' : '内存种子数据(memory，零配置演示)'}`);
  console.log('--------------------------------------------------');
});

// 优雅退出
process.on('SIGINT', () => server.close(() => process.exit(0)));
