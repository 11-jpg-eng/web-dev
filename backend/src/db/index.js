/**
 * 数据访问层：统一屏蔽 mysql / memory 两种数据源差异
 * 对外暴露各实体的 findAll / findById，以及教学模块的 findCellsByLesson
 * 路由层无需关心底层是 MySQL 还是内存种子数据
 */
const config = require('../config');
const seed = require('./seed');
const lessonData = require('../data/lessonData');

let pool = null;

async function getPool() {
  if (!pool) {
    const mysql = require('mysql2/promise');
    pool = mysql.createPool(config.mysql);
  }
  return pool;
}

const TABLES = {
  painter: { table: 'painter', key: 'hid', seed: seed.painters },
  painting: { table: 'painting', key: 'pid', seed: seed.paintings },
  brush: { table: 'brush_pattern', key: 'lid', seed: seed.brushPatterns },
  lesson: { table: 'lesson', key: 'lid', seed: lessonData.LESSONS_META },
  targetMap: { table: 'target_map', key: 'id', seed: lessonData.TARGET_MAP }
};

async function findAll(entity) {
  const meta = TABLES[entity];
  if (config.dataSource === 'mysql') {
    const db = await getPool();
    const [rows] = await db.query(`SELECT * FROM ${meta.table} ORDER BY ${meta.key} ASC`);
    return rows;
  }
  return meta.seed.slice();
}

async function findById(entity, id) {
  const meta = TABLES[entity];
  if (config.dataSource === 'mysql') {
    const db = await getPool();
    const [rows] = await db.query(`SELECT * FROM ${meta.table} WHERE ${meta.key} = ? LIMIT 1`, [id]);
    return rows.length ? rows[0] : null;
  }
  return meta.seed.find(item => String(item[meta.key]) === String(id)) || null;
}

/**
 * 按关卡取目标图全部格子（教学拼豆用），按行、列排序
 * @param {number|string} lid 关卡编号
 */
async function findCellsByLesson(lid) {
  if (config.dataSource === 'mysql') {
    const db = await getPool();
    const [rows] = await db.query(
      'SELECT id, lesson_lid, row_idx, col_idx, pattern_code, pattern_name, color FROM target_map WHERE lesson_lid = ? ORDER BY row_idx ASC, col_idx ASC',
      [lid]
    );
    return rows;
  }
  return lessonData.TARGET_MAP
    .filter(c => String(c.lesson_lid) === String(lid))
    .slice()
    .sort((a, b) => a.row_idx - b.row_idx || a.col_idx - b.col_idx);
}

module.exports = { findAll, findById, findCellsByLesson, mode: config.dataSource };
