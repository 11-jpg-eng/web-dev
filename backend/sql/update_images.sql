-- ============================================================
-- 作品图片地址补全脚本
-- 在 init.sql + append_data.sql 之后执行
-- 60 幅作品图片位于 frontend/public/images/p{pid}.png
-- ============================================================
USE wenrenhua;

UPDATE painting
SET img_url = CONCAT('/images/p', pid, '.png')
WHERE pid > 0;

SELECT COUNT(*) AS total,
       SUM(img_url LIKE '/images/p%.png') AS with_image
FROM painting;
