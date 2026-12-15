/**
 * 从 MySQL 导出当前全部数据，生成 src/db/seed.js
 * 保证 memory 模式与 mysql 模式数据完全一致
 * 用法：node scripts/export_seed.js（需 MySQL 运行中且 .env 配置正确）
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'wenrenhua',
    charset: 'utf8mb4'
  });
  const [painters] = await conn.execute('SELECT hid,name,dynasty,category,keywords,intro,biography,reference,img_url FROM painter ORDER BY hid');
  const [paintings] = await conn.execute('SELECT pid,painter_hid,name,theme,keywords,intro,composition,inscription,art_comment,collect_info,img_url,reference FROM painting ORDER BY pid');
  const [brushes] = await conn.execute('SELECT lid,name,category,keywords,intro,form_analyse,art_conception,relate_pid,reference FROM brush_pattern ORDER BY lid');
  await conn.end();

  const js = `/**
 * 种子数据：与数据库当前数据完全一致（由 scripts/export_seed.js 自动生成）
 * 仅在 DATA_SOURCE=memory（本地无 MySQL 演示模式）下使用
 * 共 ${painters.length} 画家 / ${paintings.length} 作品 / ${brushes.length} 图式
 */

const painters = ${JSON.stringify(painters, null, 2)};

const paintings = ${JSON.stringify(paintings, null, 2)};

const brushPatterns = ${JSON.stringify(brushes, null, 2)};

module.exports = { painters, paintings, brushPatterns };
`;
  const out = path.join(__dirname, '..', 'src', 'db', 'seed.js');
  fs.writeFileSync(out, js, 'utf8');
  console.log('生成完成:', out);
  console.log(`画家 ${painters.length} / 作品 ${paintings.length} / 图式 ${brushes.length}`);
})().catch(e => { console.error(e); process.exit(1); });
