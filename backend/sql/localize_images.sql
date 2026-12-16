-- ============================================================
-- 图片本地化脚本（最后一步执行，幂等，可重复执行）
--
-- 问题：painter.img_url 多为 Wikimedia 外链（国内加载慢/易失败），
--       painting.img_url 大量为空；前端虽有本地兜底，但接口直取、
--       旧构建或其他客户端仍会显示失败。
-- 作用：把数据库图片地址统一改成本地真迹图（public/portraits、
--       public/paintings），无本地图的清空走前端占位，做到零外链。
-- 执行：在 init.sql + append_data.sql + lesson.sql 之后执行
--   mysql -u root -p < sql/localize_images.sql
-- 本地图清单见 frontend/src/data/painterImages.js / paintingImages.js
-- ============================================================

USE wenrenhua;

-- 1. 画家肖像：26 位有本地真迹肖像 → 本地路径（p58/p64 扩展名为 png）
UPDATE painter SET img_url='/portraits/p1.jpg'  WHERE hid=1;
UPDATE painter SET img_url='/portraits/p2.jpg'  WHERE hid=2;
UPDATE painter SET img_url='/portraits/p3.jpg'  WHERE hid=3;
UPDATE painter SET img_url='/portraits/p4.jpg'  WHERE hid=4;
UPDATE painter SET img_url='/portraits/p17.jpg' WHERE hid=17;
UPDATE painter SET img_url='/portraits/p18.jpg' WHERE hid=18;
UPDATE painter SET img_url='/portraits/p22.jpg' WHERE hid=22;
UPDATE painter SET img_url='/portraits/p32.jpg' WHERE hid=32;
UPDATE painter SET img_url='/portraits/p34.jpg' WHERE hid=34;
UPDATE painter SET img_url='/portraits/p44.jpg' WHERE hid=44;
UPDATE painter SET img_url='/portraits/p45.jpg' WHERE hid=45;
UPDATE painter SET img_url='/portraits/p46.jpg' WHERE hid=46;
UPDATE painter SET img_url='/portraits/p47.jpg' WHERE hid=47;
UPDATE painter SET img_url='/portraits/p48.jpg' WHERE hid=48;
UPDATE painter SET img_url='/portraits/p50.jpg' WHERE hid=50;
UPDATE painter SET img_url='/portraits/p51.jpg' WHERE hid=51;
UPDATE painter SET img_url='/portraits/p52.jpg' WHERE hid=52;
UPDATE painter SET img_url='/portraits/p53.jpg' WHERE hid=53;
UPDATE painter SET img_url='/portraits/p55.jpg' WHERE hid=55;
UPDATE painter SET img_url='/portraits/p56.jpg' WHERE hid=56;
UPDATE painter SET img_url='/portraits/p58.png' WHERE hid=58;
UPDATE painter SET img_url='/portraits/p60.jpg' WHERE hid=60;
UPDATE painter SET img_url='/portraits/p61.jpg' WHERE hid=61;
UPDATE painter SET img_url='/portraits/p62.jpg' WHERE hid=62;
UPDATE painter SET img_url='/portraits/p64.png' WHERE hid=64;
UPDATE painter SET img_url='/portraits/p68.jpg' WHERE hid=68;

-- 2. 其余画家无本地肖像：清空失效外链，前端走"暂无画像"占位
UPDATE painter SET img_url='' WHERE img_url LIKE 'http%';

-- 3. 作品真迹：21 幅有本地图 → 本地路径
UPDATE painting SET img_url='/paintings/1.jpg'  WHERE pid=1;
UPDATE painting SET img_url='/paintings/2.jpg'  WHERE pid=2;
UPDATE painting SET img_url='/paintings/6.jpg'  WHERE pid=6;
UPDATE painting SET img_url='/paintings/7.jpg'  WHERE pid=7;
UPDATE painting SET img_url='/paintings/8.png'  WHERE pid=8;
UPDATE painting SET img_url='/paintings/9.jpg'  WHERE pid=9;
UPDATE painting SET img_url='/paintings/12.png' WHERE pid=12;
UPDATE painting SET img_url='/paintings/13.jpg' WHERE pid=13;
UPDATE painting SET img_url='/paintings/16.png' WHERE pid=16;
UPDATE painting SET img_url='/paintings/20.png' WHERE pid=20;
UPDATE painting SET img_url='/paintings/21.jpg' WHERE pid=21;
UPDATE painting SET img_url='/paintings/22.jpg' WHERE pid=22;
UPDATE painting SET img_url='/paintings/23.jpg' WHERE pid=23;
UPDATE painting SET img_url='/paintings/27.jpg' WHERE pid=27;
UPDATE painting SET img_url='/paintings/33.jpg' WHERE pid=33;
UPDATE painting SET img_url='/paintings/42.jpg' WHERE pid=42;
UPDATE painting SET img_url='/paintings/46.jpg' WHERE pid=46;
UPDATE painting SET img_url='/paintings/54.png' WHERE pid=54;
UPDATE painting SET img_url='/paintings/58.jpg' WHERE pid=58;
UPDATE painting SET img_url='/paintings/60.jpg' WHERE pid=60;
UPDATE painting SET img_url='/paintings/61.jpg' WHERE pid=61;

-- 4. 作品无本地真迹的：清空失效外链，前端走"图片暂缺"占位
UPDATE painting SET img_url='' WHERE img_url LIKE 'http%';

-- 校验：画家=本地26/空38/外链0，作品=本地21/空39/外链0
SELECT 'painter' AS 表,
       SUM(img_url LIKE '/portraits/%') AS 本地,
       SUM(img_url='') AS 空占位,
       SUM(img_url LIKE 'http%') AS 外链,
       COUNT(*) AS 总数
FROM painter
UNION ALL
SELECT 'painting',
       SUM(img_url LIKE '/paintings/%'),
       SUM(img_url=''),
       SUM(img_url LIKE 'http%'),
       COUNT(*)
FROM painting;
