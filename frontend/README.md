# 中国文人画数字赏析平台 — 前端业务模块

负责人：程淑娴　分支：`dev-chengshuxian`　技术栈：Vue 3 + Vue Router 4 + Axios + Vite

本目录包含画家列表 / 详情、传世作品列表 / 弹窗、笔墨图式交互赏析三组业务页面，消费后端全部六个查询接口，复用公共组件 LoadingMask、EmptyTip、PaintingInfo 与全局样式变量，并在所有页面引入 CopyFooter。

## 一、安装依赖

环境要求：Node.js 18+，npm 9+。

```bash
cd frontend
npm install
```

## 二、启动与构建

```bash
# 开发启动（默认 http://localhost:5173）
npm run dev

# 生产构建
npm run build

# 预览构建产物
npm run preview
```

后端地址默认代理到 `http://localhost:8080`。如后端不在该地址，复制 `.env.example` 为 `.env.local` 并修改：

```env
VITE_API_TARGET=http://你的后端地址:端口
```

开发服务器会把 `/api` 开头的请求转发到该地址，浏览器中始终使用相对路径 `/api/...`，避免跨域问题。

## 三、目录说明

```
frontend/
├── index.html                 # 页面入口
├── vite.config.js             # 端口、@ 别名、/api 代理
├── src/
│   ├── main.js                # 应用入口，注册路由与图片懒加载指令
│   ├── App.vue                # 页面骨架：顶部导航 + router-view + CopyFooter
│   ├── router/index.js        # /painters、/painters/:hid、/paintings、/brush
│   ├── api/
│   │   ├── request.js         # Axios 实例：code===200 取 data，异常统一抛错
│   │   └── business.js        # 六个业务接口封装
│   ├── composables/
│   │   └── useRequestState.js # 加载/成功/空/失败四态，LoadingMask 延迟 1 秒
│   ├── directives/
│   │   └── lazyload.js        # v-lazy 图片懒加载，失败降级占位纹理
│   ├── utils/
│   │   ├── cache.js           # sessionStorage 会话缓存，按编号缓存
│   │   └── throttle.js        # 节流工具，间隔不小于 100ms
│   ├── components/
│   │   ├── LoadingMask.vue    # 加载遮罩
│   │   ├── EmptyTip.vue       # 空数据 / 失败提示，支持重试
│   │   ├── CopyFooter.vue     # 版权 + 课程免责声明（所有页面）
│   │   ├── PaintingInfo.vue   # 作品详情弹窗，手机端近全屏、遮罩点击关闭
│   │   └── BrushSketch.vue    # CSS 绘制笔墨示意图（线条/点簇/留白）
│   ├── views/
│   │   ├── PainterList.vue    # 画家列表页
│   │   ├── PainterBio.vue     # 画家详情页，含关联作品入口
│   │   ├── PaintingList.vue   # 作品列表页
│   │   ├── BrushAppreciation.vue # 笔墨图式交互赏析页
│   │   └── NotFound.vue       # 兜底页
│   └── styles/
│       ├── variables.css      # 颜色、圆角、字体等公共变量
│       └── base.css           # 全局样式、懒加载占位、过渡动画
└── README.md
```

## 四、模块说明

### 4.1 画家模块

- `PainterList`：调用 `/api/painter/list`，卡片流展示姓名、朝代、类别、简介与最多三个关键词；桌面三列、平板两列、手机单列；点击卡片跳转 `/painters/:hid`。
- `PainterBio`：按路由 `hid` 调用 `/api/painter/{hid}`，展示姓名、朝代、类别、生平与绘画思想、代表作品、参考来源；长文本按空行切段；hid 无效或数据为空时用 EmptyTip 展示并返回列表。
- 代表作品区调用 `/api/painting/list`，按编号或作者关联，点击缩略图直接打开作品弹窗。

### 4.2 作品模块

- `PaintingList`：调用 `/api/painting/list`，画框网格展示名称、作者与题材；同一时间仅允许一个弹窗存在。
- `PaintingInfo`：调用 `/api/painting/{pid}`，展示图片、构图、题跋、评析、收藏、来源；评析超过 200 字折叠；手机端近全屏纵向滚动，关闭按钮固定右上角，点击遮罩或按 Esc 关闭。该组件可被笔墨图式赏析模块直接调用，只需传入 `pid` 并监听 `close` 事件。

### 4.3 笔墨图式交互赏析模块

- `BrushAppreciation`：调用 `/api/brush/list` 渲染可切换的图式条目，桌面端左侧条目选择区、手机端顶部横向滑动标签；点击条目调用 `/api/brush/{lid}` 展示简介、形式分析与意境解读。
- `BrushSketch`：纯 CSS 绘制的简易笔墨示意图，按 `line_density`、`dot_density`、`whitespace_ratio` 表现线条疏密、点簇分布与留白比例，不依赖外部图片，位置由编号确定，切换不闪烁。
- 切换条目时旧内容保留至新内容就绪，淡入加轻微位移动画；`relate_pid` 非空时显示"查看关联作品"按钮，点击复用 `PaintingInfo` 弹窗，为空则隐藏按钮。

### 4.4 状态与容错

- 每个页面维护加载中 / 成功 / 空数据 / 失败四种状态，异常统一由拦截器抛出后降级展示，不冒泡到全局。
- LoadingMask 延迟 1 秒出现，避免快速请求闪烁。
- 图片使用 `v-lazy` 懒加载，加载前保留 4:3 占位区域；失效时降级为占位纹理。
- 列表与详情在 sessionStorage 内按编号缓存，重复打开不重复请求。

## 五、自测清单

- [ ] 桌面（≥1024px）、平板（768–1024px）、手机（<640px）三端逐页检查布局与长文本溢出；
- [ ] 画家列表 → 详情 → 关联作品弹窗跳转可达；
- [ ] 作品列表弹窗：图片、构图、题跋、评析、收藏、来源完整显示；
- [ ] 图式条目切换流畅、旧内容保留不闪烁；`relate_pid` 为空时按钮隐藏、非空时关联作品弹窗可达；
- [ ] 异常场景：不存在的 hid/pid/lid、接口超时、图片 404，页面不白屏且有提示；
- [ ] 空数据场景：列表为空、单条查询为空，EmptyTip 正常显示；
- [ ] 所有页面底部 CopyFooter 存在且文案完整。

## 六、提交

```bash
git add frontend/
git commit -m "feat:完成画家、作品、笔墨图式业务模块，作品弹窗、footer、readme"
git push origin dev-chengshuxian
```

提交后通知薛佳玉：作品弹窗组件（PaintingInfo）已开发完毕，可通过 `:pid` 传入作品编号调用，监听 `@close` 关闭。
