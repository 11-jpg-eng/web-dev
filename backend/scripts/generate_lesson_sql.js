/**
 * 由 lessonData.js 生成交互式作画教学的建表 SQL
 * 运行：node scripts/generate_lesson_sql.js
 * 产出：sql/lesson.sql（lesson 表 + target_map 表 + 5 关卡 + 540 格子）
 */
const fs = require('fs');
const path = require('path');
const { LESSONS, LESSONS_META, TARGET_MAP } = require('../src/data/lessonData');

const esc = s => String(s == null ? '' : s).replace(/'/g, "''");

const lines = [];
lines.push('-- ============================================================');
lines.push('-- 交互式作画教学模块（拼豆式笔墨图式练习）');
lines.push('-- 由 scripts/generate_lesson_sql.js 自动生成，请勿手工编辑');
lines.push('-- 两张表：lesson（关卡）/ target_map（目标图格子）');
lines.push('-- 数据：5 个关卡、每关 9x12=108 格，共 540 格');
lines.push('-- 执行顺序：init.sql -> append_data.sql -> update_images.sql -> lesson.sql');
lines.push('-- ============================================================');
lines.push('');
lines.push('USE wenrenhua;');
lines.push('');

lines.push('-- 1. 教学关卡表 lesson');
lines.push('DROP TABLE IF EXISTS target_map;');
lines.push('DROP TABLE IF EXISTS lesson;');
lines.push('CREATE TABLE lesson (');
lines.push('  lid          INT          NOT NULL COMMENT \'关卡编号\'');
lines.push('  ,title       VARCHAR(80)  NOT NULL COMMENT \'关卡标题\'');
lines.push('  ,painter     VARCHAR(50)  DEFAULT \'\' COMMENT \'画家\'');
lines.push('  ,dynasty     VARCHAR(20)  DEFAULT \'\' COMMENT \'朝代\'');
lines.push('  ,intro       TEXT         COMMENT \'教学引导语\'');
lines.push('  ,relate_pid  INT          DEFAULT NULL COMMENT \'关联传世作品 pid\'');
lines.push('  ,img_url     VARCHAR(200) DEFAULT \'\' COMMENT \'目标作品图片地址\'');
lines.push('  ,grid_rows   INT          DEFAULT 9 COMMENT \'网格行数\'');
lines.push('  ,grid_cols   INT          DEFAULT 12 COMMENT \'网格列数\'');
lines.push('  ,difficulty  TINYINT      DEFAULT 1 COMMENT \'难度 1-3\'');
lines.push('  ,fillable_count INT       DEFAULT 0 COMMENT \'需填格数（非留白）\'');
lines.push('  ,PRIMARY KEY (lid)');
lines.push(') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT=\'作画教学关卡表\';');
lines.push('');

lines.push('-- 2. 目标图格子表 target_map');
lines.push('CREATE TABLE target_map (');
lines.push('  id           INT          NOT NULL COMMENT \'格子主键\'');
lines.push('  ,lesson_lid  INT          NOT NULL COMMENT \'所属关卡 lid\'');
lines.push('  ,row_idx     INT          NOT NULL COMMENT \'行号（0 起）\'');
lines.push('  ,col_idx     INT          NOT NULL COMMENT \'列号（0 起）\'');
lines.push('  ,pattern_code VARCHAR(10) NOT NULL COMMENT \'图式代码 L/Z/C/N/D/R/M/G\'');
lines.push('  ,pattern_name VARCHAR(30) DEFAULT \'\' COMMENT \'图式名称\'');
lines.push('  ,color       VARCHAR(20)  DEFAULT \'\' COMMENT \'前端渲染色值\'');
lines.push('  ,PRIMARY KEY (id)');
lines.push('  ,KEY idx_target_lesson (lesson_lid)');
lines.push(') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT=\'教学目标图格子表\';');
lines.push('');

lines.push('-- 3. 教学关卡（5 条）');
lines.push('INSERT INTO lesson (lid, title, painter, dynasty, intro, relate_pid, img_url, grid_rows, grid_cols, difficulty, fillable_count) VALUES');
const lessonRows = LESSONS_META.map(l =>
  `(${l.lid}, '${esc(l.title)}', '${esc(l.painter)}', '${esc(l.dynasty)}', '${esc(l.intro)}', ${l.relate_pid}, '${esc(l.img_url)}', ${l.grid_rows}, ${l.grid_cols}, ${l.difficulty}, ${l.fillable_count})`
);
lines.push(lessonRows.join(',\n') + ';');
lines.push('');

lines.push('-- 4. 目标图格子（540 条，按关卡批量插入）');
LESSONS.forEach(lesson => {
  const cells = TARGET_MAP.filter(c => c.lesson_lid === lesson.lid);
  lines.push(`-- 关卡 ${lesson.lid} ${lesson.title}：${cells.length} 格`);
  lines.push('INSERT INTO target_map (id, lesson_lid, row_idx, col_idx, pattern_code, pattern_name, color) VALUES');
  const rows = cells.map(c =>
    `(${c.id}, ${c.lesson_lid}, ${c.row_idx}, ${c.col_idx}, '${c.pattern_code}', '${c.pattern_name}', '${c.color}')`
  );
  lines.push(rows.join(',\n') + ';');
  lines.push('');
});

lines.push('-- 校验：lesson=5  target_map=540');
lines.push("-- SELECT 'lesson' AS t, COUNT(*) AS n FROM lesson UNION ALL SELECT 'target_map', COUNT(*) FROM target_map;");
lines.push('');

const outPath = path.resolve(__dirname, '../sql/lesson.sql');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log('已生成:', outPath);
console.log('关卡:', LESSONS.length, '格子:', TARGET_MAP.length);
