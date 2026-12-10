# 手绘水彩近景地图（Scene Map）

## 开源致谢与授权说明

本模块中的近景地图（`SceneMap` 多边形拓扑校验、`SceneDelta` 增量测绘、手绘水彩排线渲染、积分图避障排字与自动陈设补景）参考移植自类脑 `@Elainades` 佬的开源项目「**四方世界**」，**已获原作者 `@Elainades` 明确授权允许移植并合入 IGS**。

## 视图入口与并存设计

1. **默认主入口保持为既有「大地图」**：点击阅读器「地图」按钮默认进入既有大地图（完整保留 `v0.41.80+` 2D 矢量大地图、室内蓝图与自定义底图，不改变既有用户习惯）；也可在「设置 → 生图与AI → AI与连接 → 近景地图实时测绘」中按个人偏好改为默认进入近景地图。
2. **显式进入「近景地图」**：在大地图右上角点击「近景地图」按钮，或在任意地点详情卡点击「查看近景」，即可查看该场所的手绘水彩平面图；在近景地图右上角点击「大地图」一键返回。

## 副模型测绘与数据存储策略（零后台消耗 · 零写表污染）

1. **默认关闭副模型测绘（`mode: 'off'`）**：
   - 默认不发起任何后台副模型或酒馆主连接请求，零额外 Token 消耗；点开近景地图时即时使用离线 15 类多边形建筑推演器生成手绘平面。
   - 玩家可在设置页或近景地图顶栏一键切换为 **「按需测绘（`on-demand`）」**（平时后台零调用，仅点开尚无存图的近景图时勘绘一次）或 **「自动测绘（`auto`）」**（每轮回复后后台静默增量/全量测绘）。
2. **独立本地存储，不污染数据库与世界书上下文**：
   - 所有 `SceneMap` 平面布局均独立保存在浏览器本地存储（`igs:scene-maps:v2:<chatId>`），**绝不向用户数据库的「场景布局」列写入大段 JSON**，避免世界书注入导致主模型上下文膨胀。
   - `autoAddPlace` 默认关闭（`false`），默认不主动改写用户的数据库表；仅当玩家主动勾选该开关时，才会将新抵达地点的基础短字段（名称、防重叠坐标、简述）插入数据库地点表。

## 布局 JSON 格式

内联 `<SceneMap>` 块及只读兼容的可选「场景布局」列同时支持四方世界多边形 `SceneMap` 与旧版矩形格网格式：

```json
{"place":{"name":"老橡树酒馆","kind":"building","cover":"indoor","grid":[14,10]},"layers":[],"areas":[{"id":"hall","name":"酒馆大堂","layer":"","floor":"wood","cover":"indoor","elev":0,"shape":[[1,1],[13,1],[13,9],[1,9]],"open_to":[],"hidden":false,"label":true}],"walls":[],"openings":[{"id":"d1","type":"double_door","between":["hall","outside"],"at":[6,9],"width":2,"state":"open"}],"features":[{"id":"bar1","type":"bar","at":[3,2],"size":[5,1],"facing":"s","against":"none","area":"hall","label":"橡木吧台","hidden":false}],"lights":[{"type":"hearth","at":[1,4],"area":"hall","lit":true}],"actors":[{"name":"雷克斯","side":"player","at":[6,6],"area":"hall","facing":"n","pose":"stand"}],"notes":[{"at":[4,3],"area":"hall","text":"麦酒刚启封"}]}
```

## 本地预览

在 `app/` 运行 `npm run preview:records`，访问 `/?page=map` 默认预览大地图；附加 `?view=scene` 或 `?showcase=1&worldview=ancient|scifi|taisho|magic|apocalypse|horror|fantasy|modern` 可直接预览各世界观近景地图。
