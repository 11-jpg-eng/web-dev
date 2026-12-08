/**
 * 数据访问层：统一屏蔽 mysql / memory 两种数据源差异
 * 对外只暴露三个实体的 findAll / findById，路由层无需关心底层
 */
const config = require('../config');
const seed = require('./seed');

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
  brush: { table: 'brush_pattern', key: 'lid', seed: seed.brushPatterns }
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

module.exports = { findAll, findById, mode: config.dataSource };
