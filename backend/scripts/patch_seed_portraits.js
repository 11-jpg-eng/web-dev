/**
 * 同步 seed.js 中画家的 img_url：把所有画家都指向本地肖像 /portraits/pHID.<ext>。
 * 只改 painters 段（有 hid 字段的对象），作品段（pid）不动。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const SEED = path.join(ROOT, 'backend/src/db/seed.js');
const PORTRAIT_DIR = path.join(ROOT, 'frontend/public/portraits');

// 读取实际存在的文件，建立 hid -> 文件名
const files = fs.readdirSync(PORTRAIT_DIR);
const byHid = {};
files.forEach((f) => {
  const m = f.match(/^p(\d+)\.(jpg|png|jpeg)$/);
  if (m) byHid[m[1]] = f;
});

let src = fs.readFileSync(SEED, 'utf8');

// 逐个画家对象处理：定位 "hid": N ... "img_url": "..."（同一对象内）
let patched = 0;
const hidRe = /"hid":\s*(\d+)[\s\S]*?"img_url":\s*"([^"]*)"/g;
src = src.replace(hidRe, (whole, hid, oldUrl) => {
  const file = byHid[hid];
  if (!file) return whole;
  const newUrl = `/portraits/${file}`;
  if (oldUrl === newUrl) return whole;
  patched++;
  return whole.replace(`"img_url": "${oldUrl}"`, `"img_url": "${newUrl}"`);
});

fs.writeFileSync(SEED, src, 'utf8');
console.log(`seed.js 画家 img_url 已更新 ${patched} 处`);
