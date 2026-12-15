-- ============================================================
-- 画家肖像图修复脚本
-- 问题：早期 painter 表缺 img_url 字段，前端 <img> 拿到空值显示占位图
-- 作用：补字段 + 用本地作品图填充（零外链，国内可访问）
-- 执行：在 init.sql / append_data.sql / update_images.sql 之后执行
-- 幂等：可重复执行
-- ============================================================

USE wenrenhua;

-- 1. 兼容已有表：缺列才加（MySQL 不支持 ADD COLUMN IF NOT EXISTS，用动态 SQL 判断）
SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'painter' AND COLUMN_NAME = 'img_url'
);
SET @sql = IF(@col_exists = 0,
  'ALTER TABLE painter ADD COLUMN img_url VARCHAR(200) DEFAULT '''' COMMENT ''画家肖像/代表作图片地址'' AFTER reference',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. 用该画家代表作图片填充（取编号最小的一幅）
UPDATE painter p
JOIN (SELECT painter_hid, MIN(pid) AS pid FROM painting WHERE painter_hid IS NOT NULL GROUP BY painter_hid) x
  ON x.painter_hid = p.hid
SET p.img_url = CONCAT('/images/p', x.pid, '.png');

-- 3. 无作品的画家统一用墨竹图占位，避免空图
UPDATE painter SET img_url = '/images/p15.png' WHERE img_url = '' OR img_url IS NULL;

-- 校验：应为 总画家=64  有图=64  外链=0
-- SELECT COUNT(*) AS 总画家, SUM(IF(img_url<>'',1,0)) AS 有图, SUM(IF(img_url LIKE 'http%',1,0)) AS 外链 FROM painter;
