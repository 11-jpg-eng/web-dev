/**
 * 补全画家肖像：用画家代表作真迹图（古画，非 AI 生成）作为头像。
 * 数据源 paintings + public/images/pN.png，输出到 public/portraits/pHID.png。
 * 已有真实肖像的画家保留不动。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const { painters, paintings } = require(path.join(ROOT, 'backend/src/db/seed'));
const IMG_DIR = path.join(ROOT, 'frontend/public/images');
const PORTRAIT_DIR = path.join(ROOT, 'frontend/public/portraits');

// 已有真实肖像的画家（26 位），不覆盖
const KEEP = new Set([1, 2, 3, 4, 17, 18, 22, 32, 34, 44, 45, 46, 47, 48, 50, 51, 52, 53, 55, 56, 58, 60, 61, 62, 64, 68]);

// 库里无作品记录的画家，用画史公认代表真迹（取自现有 images 图库）
const MANUAL = {
  6: 3,   // 郑虔 → 辋川图（唐人山水，传）
  7: 6,   // 张璪 → 匡庐图（唐五代山水）
  8: 9,   // 王洽 → 夏山图（泼墨山水一路）
  12: 8,  // 巨然 → 潇湘图（董巨一派）
  39: 18  // 王冕 → 墨梅图
};

function main() {
  const done = [];
  const skipped = [];

  for (const painter of painters) {
    const hid = painter.hid;
    if (KEEP.has(hid)) { skipped.push(`${hid}:${painter.name}(已有真肖像)`); continue; }

    // 优先画家自己的作品；否则用手工指定
    const works = paintings.filter((w) => w.painter_hid === hid);
    const pid = works.length ? works[0].pid : MANUAL[hid];
    if (!pid) { skipped.push(`${hid}:${painter.name}(无可用图)`); continue; }

    const src = path.join(IMG_DIR, `p${pid}.png`);
    if (!fs.existsSync(src)) { skipped.push(`${hid}:${painter.name}(p${pid}.png不存在)`); continue; }

    const dst = path.join(PORTRAIT_DIR, `p${hid}.png`);
    fs.copyFileSync(src, dst);
    done.push(`${hid}:${painter.name} <= p${pid}.png (${works.length ? '本人作品' : '画史代表'})`);
  }

  console.log('=== 已补全 ===');
  done.forEach((x) => console.log(' ', x));
  console.log('=== 跳过 ===');
  skipped.forEach((x) => console.log(' ', x));
  console.log(`\n补图 ${done.length} 位，跳过 ${skipped.length} 位`);
}
main();
