# 中国文人画数字赏析平台 · 后端接口文档

## 1. 基本信息

| 项目 | 说明 |
| --- | --- |
| 服务地址 | `http://localhost:3001`（端口可在 `.env` 的 `PORT` 修改） |
| 请求方式 | 全部为 `GET`（只读查询） |
| 返回格式 | JSON，统一结构 `{ "code": 200, "msg": "success", "data": ... }` |
| 编码 | UTF-8 |
| 跨域 | 已开启 CORS，允许前端任意来源访问 |

## 2. 统一返回码

| code | msg | 说明 | HTTP 状态 |
| --- | --- | --- | --- |
| 200 | success | 查询成功 | 200 |
| 404 | 数据不存在 | 编号对应的记录不存在，`data` 为 `null` | 200 |
| 400 | 参数错误：xxx 必须为正整数 | 编号参数非数字或 ≤0，不执行数据库查询 | 200 |
| 500 | 服务器内部错误 | 后端异常 | 500 |

> 说明：业务错误码通过响应体的 `code` 字段返回。前端 axios 应同时判断 `code`。

## 3. 接口列表

### 3.1 获取全部画家

- **地址**：`GET /api/painter/list`
- **入参**：无
- **返回示例**：

```json
{
  "code": 200,
  "msg": "success",
  "data": [
    { "hid": 1, "name": "王维", "dynasty": "唐", "category": "文人画之祖", "keywords": "山水,诗画合一,水墨", "intro": "诗中有画，画中有诗……", "biography": "……", "reference": "《历代名画记》……" },
    { "hid": 2, "name": "苏轼", "dynasty": "北宋", "category": "文人画理论奠基者", "keywords": "枯木怪石,写意,士人画", "intro": "以书法入画……", "biography": "……", "reference": "……" }
  ]
}
```

### 3.2 根据 hid 获取单个画家

- **地址**：`GET /api/painter/{hid}`
- **入参**：路径参数 `hid`（正整数）
- **成功示例**：`GET /api/painter/3`

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "hid": 3,
    "name": "黄公望",
    "dynasty": "元",
    "category": "元四家之首",
    "keywords": "披麻皴,浅绛山水,富春山居",
    "intro": "元四家之首，以《富春山居图》写尽江南山水气韵。",
    "biography": "黄公望（1269—1354），字子久……",
    "reference": "《图绘宝鉴》；台北故宫博物院、浙江省博物馆公开资料"
  }
}
```

- **不存在**：`GET /api/painter/999` → `{ "code": 404, "msg": "数据不存在", "data": null }`
- **参数错误**：`GET /api/painter/abc` → `{ "code": 400, "msg": "参数错误：hid 必须为正整数", "data": null }`

### 3.3 获取全部作品

- **地址**：`GET /api/painting/list`
- **入参**：无
- **返回示例**（字段完整，含构图、题跋、评析、收藏）：

```json
{
  "code": 200,
  "msg": "success",
  "data": [
    {
      "pid": 1,
      "painter_hid": 3,
      "name": "富春山居图",
      "theme": "浅绛山水",
      "keywords": "披麻皴,长卷,江南山水",
      "intro": "元黄公望晚年力作，被誉为\"画中之兰亭\"。",
      "composition": "手卷形式，取富春江两岸连绵山势……",
      "inscription": "卷末自题……",
      "art_comment": "以书入画，笔意松秀而不散漫……",
      "collect_info": "因火殉分为《剩山图》与《无用师卷》两段。",
      "img_url": "",
      "reference": "浙江省博物馆、台北故宫博物院公开资料"
    }
  ]
}
```

### 3.4 根据 pid 获取作品详情

- **地址**：`GET /api/painting/{pid}`
- **入参**：路径参数 `pid`（正整数）
- **成功示例**：`GET /api/painting/2` → 同 3.3 的单条对象结构
- **不存在**：`GET /api/painting/999` → `{ "code": 404, "msg": "数据不存在", "data": null }`

### 3.5 获取全部笔墨图式

- **地址**：`GET /api/brush/list`
- **入参**：无
- **返回示例**：

```json
{
  "code": 200,
  "msg": "success",
  "data": [
    {
      "lid": 1,
      "name": "披麻皴",
      "category": "笔墨技法",
      "keywords": "皴法,长披麻,江南土山",
      "intro": "表现山石结构与纹理的用笔方式……",
      "form_analyse": "线条自坡顶向下自然延伸……",
      "art_conception": "披麻皴最宜表现江南土山温润松软的气质……",
      "relate_pid": 1,
      "reference": "《芥子园画传》；美术史教材"
    }
  ]
}
```

### 3.6 根据 lid 获取图式详情

- **地址**：`GET /api/brush/{lid}`
- **入参**：路径参数 `lid`（正整数）
- **成功示例**：`GET /api/brush/3` → 同 3.5 的单条对象结构
- **不存在**：`GET /api/brush/999` → `{ "code": 404, "msg": "数据不存在", "data": null }`

## 4. 编号关联约定

| 编号 | 含义 | 关联方式 |
| --- | --- | --- |
| `hid` | 画家编号 | `painting.painter_hid` 指向画家 |
| `pid` | 作品编号 | `brush_pattern.relate_pid` 指向关联作品 |
| `lid` | 笔墨图式编号 | 前端据此请求图式详情 |

- 前端从图式详情的 `relate_pid` 读取作品编号，调用 `/api/painting/{pid}` 展示"查看关联作品"。
- `relate_pid` 为 `null` 时前端应隐藏跳转入口。

## 5. 辅助接口

| 地址 | 说明 |
| --- | --- |
| `GET /` | 服务信息与可用接口列表 |
| `GET /api/health` | 健康检查，返回 `{ status: "ok", dataSource: "..." }` |

## 6. 前端对接示例（axios）

```js
import axios from 'axios'

const request = axios.create({
  baseURL: 'http://localhost:3001',
  timeout: 5000
})

// 统一处理业务返回码
request.interceptors.response.use(res => {
  const { code, msg, data } = res.data
  if (code === 200) return data
  return Promise.reject(new Error(msg || '请求失败'))
}, err => Promise.reject(err))

export const getPainters = () => request.get('/api/painter/list')
export const getPainter = hid => request.get(`/api/painter/${hid}`)
export const getPaintings = () => request.get('/api/painting/list')
export const getPainting = pid => request.get(`/api/painting/${pid}`)
export const getBrushes = () => request.get('/api/brush/list')
export const getBrush = lid => request.get(`/api/brush/${lid}`)
```
