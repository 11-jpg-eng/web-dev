# 中国文人画数字赏析平台 · 后端

课程小组作业「方案 B：前后端分离」的后端部分（负责人：王思怡）。
技术栈：**Node.js + Express + MySQL（mysql2）**，仅提供只读 REST 查询接口，不写页面。

## 1. 目录结构

```
backend/
├── sql/
│   ├── init.sql              # MySQL 建表 + 基础测试数据（4画家/5作品/4图式）
│   ├── append_data.sql       # 补充数据：第3组数据表 60画家/60作品/60图式（含关联转换）
│   ├── update_images.sql     # 补全 60 幅作品图片地址
│   ├── fix_painter_images.sql # 补画家 img_url 字段 + 用本地作品图填充（幂等）
│   ├── lesson.sql            # 交互式作画教学：lesson 关卡 + target_map 目标格子（5关/540格）
│   └── localize_images.sql   # 图片本地化：肖像/真迹改本地路径，清外链（最后执行，幂等）
├── scripts/
│   ├── source_data.json      # 第3组数据表原始数据（转换脚本的输入）
│   ├── generate_append_sql.js # 生成 append_data.sql
│   ├── generate_lesson_sql.js # 生成 lesson.sql
│   └── export_seed.js        # 从 MySQL 导出数据生成 seed.js

├── src/
│   ├── app.js                # Express 应用：CORS、路由、404、异常处理
│   ├── server.js             # 启动入口
│   ├── config/index.js       # 环境配置
│   ├── db/
│   │   ├── index.js          # 数据访问层（mysql / memory 双模式）
│   │   └── seed.js           # 种子数据（与 init.sql 一致，仅 memory 模式用）
│   ├── data/
│   │   └── lessonData.js     # 教学关卡+图式调色板+目标图（JS/SQL 单一数据源）
│   ├── routes/               # painter / painting / brush / lesson 四组路由
│   └── middleware/           # 响应、参数校验、异步异常包装
├── doc/
│   └── api.md                # 接口地址、入参、返回示例、错误码
├── tests/smoke.test.js       # 接口冒烟自测脚本
├── tests/postman_collection.json  # Postman 接口测试集合（可一键导入）
├── .env.example              # 环境变量示例
└── package.json
```

## 2. 快速启动

### 方式 A：本地零配置演示（无需 MySQL，推荐先跑这个看效果）

```bash
cd D:\wenrenhua-backend
npm install
set DATA_SOURCE=memory      # Windows CMD；PowerShell 用 $env:DATA_SOURCE="memory"
npm start
```

浏览器打开 `http://localhost:3001`，看到服务信息即启动成功。

### 方式 B：连接真实 MySQL（交作业 / 前后端联调）

1. 安装 MySQL 5.7+ 或 8.0，启动服务。
2. 执行初始化脚本（会重建 `wenrenhua` 库）：

```bash
mysql -u root -p < sql/init.sql
```

如需加载第3组的完整数据（60 画家 / 60 作品 / 60 图式），再执行补充脚本：

```bash
mysql -u root -p < sql/append_data.sql
```

> 补充脚本会跳过与基础数据重名的记录，并把作品「对应作者」姓名转成 `painter_hid`、图式「关联代表作品」书名转成 `relate_pid`。全部加载后数量为：画家 64 / 作品 60 / 图式 60。数据来源见 `scripts/source_data.json`，可用 `node scripts/generate_append_sql.js` 重新生成。

补全作品图与画家肖像（用本地 `/images/p*.png`，无外链，可重复执行）：

```bash
mysql -u root -p < sql/update_images.sql
mysql -u root -p < sql/fix_painter_images.sql
```

> `fix_painter_images.sql` 给 painter 表补 `img_url` 字段，并用画家代表作图片填充；没有作品的画家统一用墨竹图占位。这样画家列表页的肖像就能正常显示。

如需加载交互式作画教学数据（5 关卡 / 540 目标格子），再执行：

```bash
mysql -u root -p < sql/lesson.sql
```

该脚本由 `node scripts/generate_lesson_sql.js` 从 `src/data/lessonData.js` 生成，建 `lesson` 与 `target_map` 两张表。

**最后执行图片本地化**（把肖像/作品图片地址统一改成本地真迹，清掉国内加载不了的 Wikimedia 外链；无本地图的留空走前端占位）：

```bash
mysql -u root -p < sql/localize_images.sql
```

> `localize_images.sql` 幂等可重复执行。它把 26 张本地肖像（`/portraits/`）与 21 幅本地真迹（`/paintings/`）写进数据库，其余清空。这样画家页/作品页、接口直取、任何客户端都能显示本地图，不再依赖外网。

3. 复制配置并填写数据库账号密码：

```bash
copy .env.example .env
```

编辑 `.env`（把 `DATA_SOURCE=mysql`，填好 DB_PASSWORD）：

```ini
PORT=3001
DATA_SOURCE=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=wenrenhua
```

4. 启动：

```bash
npm start
```

> 交叉验证：`npm run dev` 可用 nodemon 热重载（改代码自动重启）。

## 3. 接口一览

| 地址 | 说明 |
| --- | --- |
| `GET /api/painter/list` | 全部画家 |
| `GET /api/painter/{hid}` | 单个画家 |
| `GET /api/painting/list` | 全部作品 |
| `GET /api/painting/{pid}` | 单幅作品详情 |
| `GET /api/brush/list` | 全部笔墨图式 |
| `GET /api/brush/{lid}` | 单条图式详情 |
| `GET /api/lesson/list` | 全部教学关卡 + 图式调色板 |
| `GET /api/lesson/{lid}` | 关卡详情 + 目标图格子 |

统一返回 `{ code, msg, data }`。编号不存在返回 `code:404`；非数字编号返回 `code:400`。
详细入参、返回示例、错误码见 [`doc/api.md`](doc/api.md)。

## 4. 自测

```bash
npm test
```

脚本会依次检查 6 个接口的成功返回、404、400 与 CORS 响应头。默认连接 `http://localhost:3001`，可先启动服务再执行。

### 用 Postman 手动测试

1. 打开 Postman → Import → 选择 `tests/postman_collection.json`。
2. 确认服务已启动，集合变量 `baseUrl` 默认 `http://localhost:3001`，如改过端口则修改该变量。
3. 逐个点 Send：正常场景应返回 `code:200`；不存在编号返回 `code:404`；非数字编号返回 `code:400`。

集合已覆盖 6 个接口的成功用例，以及 404 / 400 异常场景，共 10 个请求。

## 5. 与本组其他成员的约定

- 编号：`hid`（画家）、`pid`（作品）、`lid`（图式），前后端一致，用于关联跳转。
- `painting.painter_hid` 关联画家；`brush_pattern.relate_pid` 关联作品。
- 前端只需把 `baseURL` 指向本服务，`axios` 封装按 `code === 200` 判断成功；详细封装示例见接口文档第 6 节。
- 后端只提供接口，不写页面；数据全部来自数据库（memory 模式仅本地演示用，交作业请用 mysql 模式）。

## 6. 提交说明

按小组约定在独立分支开发，例如 `feat/backend`，不要直接提交到 `main`。提交前 `git status` 自查，仅包含本人负责的后端文件。
