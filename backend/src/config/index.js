/**
 * 全局配置：读取 .env，集中管理端口与数据源切换
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const rawSource = (process.env.DATA_SOURCE || 'memory').trim().toLowerCase();

module.exports = {
  port: Number(process.env.PORT) || 3001,
  // mysql = 连接真实 MySQL；memory = 内置种子数据（零配置演示）
  dataSource: rawSource === 'mysql' ? 'mysql' : 'memory',
  mysql: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'wenrenhua',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
  }
};
