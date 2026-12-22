/**
 * 一次性清理脚本：删除没有作品的画家
 * 同步处理 seed.js / append_data.sql / localize_images.sql / fix_painter_images.sql
 * / painterImages.js / portraits 图片
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const { painters, paintings } = require('../src/db/seed');
const withWork = new Set(paintings.map((w) => w.painter_hid));
const removeIds = painters.filter((p) => !withWork.has(p.hid)).map((p) => p.hid);
console.log('待删除画家 hid:', removeIds.join(','));

const idSet = new Set(removeIds);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, s) => fs.writeFileSync(path.join(ROOT, p), s, 'utf8');

// 1. seed.js：删除 painters 数组中对应对象块
{
  const p = 'backend/src/db/seed.js';
  let s = read(p);
  const start = s.indexOf('const painters = [');
  const end = s.indexOf('\n];', start);
  if (start < 0 || end < 0) throw new Error('seed.js painters 区间未找到');
  const head = s.slice(0, start);
  const body = s.slice(start, end + 3);
  const tail = s.slice(end + 3);
  const blocks = body.split(/(?=^  \{)/m);
  const kept = blocks.filter((b) => {
    const m = b.match(/"hid":\s*(\d+)/);
    return !m || !idSet.has(Number(m[1]));
  });
  let next = head + kept.join('') + tail;
  next = next.replace('共 64 画家 / 60 作品 / 60 图式', '共 56 画家 / 60 作品 / 60 图式');
  write(p, next);
  console.log('seed.js 已更新');
}

// 2. append_data.sql：删除画家 INSERT 行
{
  const p = 'backend/sql/append_data.sql';
  const lines = read(p).split('\n');
  const pStart = lines.findIndex((l) => l.startsWith('INSERT INTO painter'));
  const pEnd = lines.findIndex((l, i) => i > pStart && l.startsWith('INSERT INTO'));
  if (pStart < 0 || pEnd < 0) throw new Error('append_data.sql painter 区间未找到');
  const kept = lines.filter((line, i) => {
    if (i <= pStart || i >= pEnd) return true;
    const m = line.match(/^\((\d+),\s*'/);
    return !m || !idSet.has(Number(m[1]));
  });
  write(p, kept.join('\n'));
  console.log('append_data.sql 已更新', lines.length - kept.length, '行');
}

// 3. localize_images.sql：删除对应 UPDATE 行 + 修正注释
{
  const p = 'backend/sql/localize_images.sql';
  const lines = read(p).split('\n');
  const kept = lines.filter((line) => {
    const m = line.match(/WHERE hid=(\d+);/);
    return !m || !idSet.has(Number(m[1]));
  });
  let s = kept.join('\n');
  s = s.replace('64 位全部本地化（26 位传世本人画像 + 38 位本人代表作真迹，无 AI 图）',
    '56 位全部本地化（有作品画家，均为本地真图）');
  s = s.replace('校验：画家=本地64/空0/外链0', '校验：画家=本地56/空0/外链0');
  write(p, s);
  console.log('localize_images.sql 已更新');
}

// 4. fix_painter_images.sql：注释 64→56
{
  const p = 'backend/sql/fix_painter_images.sql';
  write(p, read(p).replace('总画家=64  有图=64', '总画家=56  有图=56'));
}

// 5. painterImages.js：删除对应映射行
{
  const p = 'frontend/src/data/painterImages.js';
  const lines = read(p).split('\n');
  const kept = lines.filter((line) => {
    const m = line.match(/^\s*(\d+):\s*'\/portraits\//);
    return !m || !idSet.has(Number(m[1]));
  });
  write(p, kept.join('\n'));
  console.log('painterImages.js 已更新', lines.length - kept.length, '行');
}

// 6. 删除对应肖像文件
const fileMap = painters.filter((x) => idSet.has(x.hid)).map((x) => {
  const m = (x.img_url || '').match(/\/portraits\/(p\d+\.\w+)$/);
  return m ? m[1] : null;
}).filter(Boolean);
fileMap.forEach((f) => {
  const full = path.join(ROOT, 'frontend/public/portraits', f);
  if (fs.existsSync(full)) {
    fs.unlinkSync(full);
    console.log('已删除肖像', f);
  }
});
console.log('完成，剩余画家:', painters.length - removeIds.length);
