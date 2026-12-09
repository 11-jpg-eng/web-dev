/**
 * 生成追加数据 SQL：把第3组数据表的内容转成后端三张表的 INSERT
 * 编号从现有最大值之后顺延：painter 5+, painting 6+, brush 5+
 * 关联转换：作者姓名 -> painter_hid；关联作品书名 -> relate_pid
 * 标签：顿号 -> 英文逗号
 */
const fs = require('fs');
const path = require('path');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'source_data.json'), 'utf8'));
const portraitUrls = JSON.parse(fs.readFileSync(path.join(__dirname, 'portrait_urls.json'), 'utf8'));
const START = { painter: 5, painting: 6, brush: 5 };

function esc(s) {
  return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "''");
}
function tags(s) {
  return String(s || '').split(/[、,，]/).map(x => x.trim()).filter(Boolean).join(',');
}

// 建立画家姓名 -> 最终 hid 的映射（现有 1-4 + 新增 5-64）
const painterHid = {};
[
  { name: '王维', hid: 1 }, { name: '苏轼', hid: 2 }, { name: '黄公望', hid: 3 }, { name: '倪瓒', hid: 4 }
].forEach(p => { painterHid[p.name] = p.hid; });
data.painters.forEach((p, i) => {
  const hid = START.painter + i;
  // 表里重复出现的画家（王维/苏轼/黄公望/倪瓒）指向已有记录，不重复插入
  if (painterHid[p.name] == null) painterHid[p.name] = hid;
});

// 作品表里出现但画家表里没有的 4 位作者，补建画家条目（painter_hid 为 NOT NULL）
const EXTRA_PAINTERS = [
  { name: '梅清', dynasty: '清代', category: '黄山画派', keywords: '黄山图,写意山水', intro: '黄山画派代表画家，擅绘黄山奇松怪石云海，笔墨纵逸清脱。' },
  { name: '虚谷', dynasty: '清代', category: '海上画派', keywords: '冷峭,侧锋写意', intro: '晚清海上画派名家，笔墨苍劲冷峭，造型别致富有生趣。' },
  { name: '李鱓', dynasty: '清代', category: '扬州八怪', keywords: '泼墨写意,花鸟', intro: '扬州八怪之一，花鸟纵逸洒脱，水墨淋漓，富有天趣。' },
  { name: '罗聘', dynasty: '清代', category: '扬州八怪', keywords: '写意人物,鬼趣图', intro: '扬州八怪之一，擅画人物花鸟，造型奇崛，意趣横生。' }
];
let extraHid = START.painter + data.painters.length;
EXTRA_PAINTERS.forEach(p => {
  painterHid[p.name] = extraHid++;
});

// 建立作品名 -> 最终 pid 的映射（现有 1-5 + 新增 6-65）
// 现有作品：1富春山居图 2渔庄秋霁图 3辋川图 4枯木怪石图 5六君子图
const paintingPid = {
  '富春山居图': 1, '渔庄秋霁图': 2, '辋川图': 3, '枯木怪石图': 4, '六君子图': 5
};
data.paintings.forEach((w, i) => {
  const pid = START.painting + i;
  if (paintingPid[w.name] == null) paintingPid[w.name] = pid;
});

const lines = [];
lines.push('-- ============================================================');
lines.push('-- 追加数据：第3组数据表（60画家/60作品/60图式）');
lines.push('-- 由 scripts/generate_append_sql.js 自动生成，勿手工修改');
lines.push('-- 编号顺延：painter 5+ / painting 6+ / brush 5+');
lines.push('-- 关联：作者姓名→painter_hid，关联作品→relate_pid，标签顿号→逗号');
lines.push('-- ============================================================');
lines.push('USE wenrenhua;');
lines.push('');

// ---- painter ----
lines.push('-- 画家数据（跳过与现有重复的姓名）');
const painterRows = [];
data.painters.forEach((p, i) => {
  if ([1, 2, 3, 4].includes(painterHid[p.name]) && p.id !== 'P001') {
    // 已存在的画家不再插入（王维P001/苏轼P011/黄公望P031/倪瓒P033）
    // 但 P001 王维等本身也要跳过，统一按姓名判断
    return;
  }
  const hid = painterHid[p.name];
  // 只插入新分配编号 >= START 的
  if (hid < START.painter) return;
  painterRows.push(
    `(${hid}, '${esc(p.name)}', '${esc(p.dynasty)}', '${esc(p.category)}', '${esc(tags(p.keywords))}', '${esc(p.intro)}', NULL, '', '${esc(portraitUrls[p.name] || '')}')`
  );
});
// 补建 4 位只在作品表出现的作者
EXTRA_PAINTERS.forEach(p => {
  const hid = painterHid[p.name];
  painterRows.push(
    `(${hid}, '${esc(p.name)}', '${esc(p.dynasty)}', '${esc(p.category)}', '${esc(p.keywords)}', '${esc(p.intro)}', NULL, '第3组数据表-作品表作者补充', '${esc(portraitUrls[p.name] || '')}')`
  );
});
if (painterRows.length) {
  lines.push('INSERT INTO painter (hid, name, dynasty, category, keywords, intro, biography, reference, img_url) VALUES');
  lines.push(painterRows.join(',\n') + ';');
}
lines.push('');

// ---- painting ----
lines.push('-- 作品数据（跳过与现有重名的作品）');
const paintingRows = [];
const paintingNamesSeen = new Set(['富春山居图', '渔庄秋霁图', '辋川图', '枯木怪石图', '六君子图']);
data.paintings.forEach((w, i) => {
  if (paintingNamesSeen.has(w.name)) return;
  paintingNamesSeen.add(w.name);
  const pid = paintingPid[w.name];
  const hid = painterHid[w.author] || null;
  const theme = w.category;
  const keywords = tags(w.patterns);
  paintingRows.push(
    `(${pid}, ${hid === null ? 'NULL' : hid}, '${esc(w.name)}', '${esc(theme)}', '${esc(keywords)}', '${esc(w.intro)}', NULL, NULL, NULL, NULL, '', '')`
  );
});
if (paintingRows.length) {
  lines.push('INSERT INTO painting (pid, painter_hid, name, theme, keywords, intro, composition, inscription, art_comment, collect_info, img_url, reference) VALUES');
  lines.push(paintingRows.join(',\n') + ';');
}
lines.push('');

// ---- brush_pattern ----
lines.push('-- 笔墨图式数据（跳过与现有重名的图式）');
const brushRows = [];
const brushNamesSeen = new Set(['披麻皴', '点苔', '留白', '诗书画印一体']);
data.brushes.forEach((b, i) => {
  if (brushNamesSeen.has(b.name)) return;
  brushNamesSeen.add(b.name);
  const lid = START.brush + i;
  const relate = b.relate.replace(/[《》]/g, '').trim();
  const relatePid = paintingPid[relate] || null;
  brushRows.push(
    `(${lid}, '${esc(b.name)}', '${esc(b.category)}', '${esc(tags(b.features))}', '${esc(b.intro)}', NULL, NULL, ${relatePid === null ? 'NULL' : relatePid}, '')`
  );
});
if (brushRows.length) {
  lines.push('INSERT INTO brush_pattern (lid, name, category, keywords, intro, form_analyse, art_conception, relate_pid, reference) VALUES');
  lines.push(brushRows.join(',\n') + ';');
}
lines.push('');

lines.push('-- 校验：');
lines.push("-- SELECT 'painter' t, COUNT(*) n FROM painter UNION ALL SELECT 'painting', COUNT(*) FROM painting UNION ALL SELECT 'brush_pattern', COUNT(*) FROM brush_pattern;");

const out = path.join(__dirname, '..', 'sql', 'append_data.sql');
fs.writeFileSync(out, lines.join('\n'), 'utf8');

console.log('生成完成:', out);
console.log('画家新增:', painterRows.length);
console.log('作品新增:', paintingRows.length);
console.log('图式新增:', brushRows.length);
console.log('画家映射数:', Object.keys(painterHid).length, '作品映射数:', Object.keys(paintingPid).length);
const unmappedPaintings = data.paintings.filter(w => !painterHid[w.author]).map(w => w.author);
console.log('无对应画家的作品作者:', [...new Set(unmappedPaintings)].join(',') || '无');
const unmappedRelate = data.brushes.map(b => b.relate.replace(/[《》]/g, '').trim()).filter(n => !paintingPid[n]);
console.log('关联作品不在库中的图式数:', new Set(unmappedRelate).size);
