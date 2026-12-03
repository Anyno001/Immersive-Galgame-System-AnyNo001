# map-gen 模块契约

- 0.36.90：地图纯计算及画布恢复显式声明可安全重做，沿同一种子和尺寸主动恢复，发布真实故障原因；不再等无关全局事件。换图、清缓存和销毁仍释放旧任务。

## 生成恢复（0.36.88 本地草稿）

有进展的分片生成持续推进，不因总耗时超过八秒而丢弃；每片仍遵守时间预算并交还事件循环。画布暂时不可用后按同一种子、地点和尺寸恢复，换图、清缓存及 dispose 撤销旧任务。


程序生成地图底图。纯计算加 Canvas 绘制，不访问宿主、不读写数据库、不联网、不引入位图素材。

## 入口

- `buildMapGenInput({ chatId, tableUid, parentId, salt, parentName, points, theme?, themeTexts? })`：把地图面板已排好位置的指针（含自动排位点，0–1 归一化）转成生成输入。
  - `seed` 由 `MAP_GEN_VERSION + chatId + tableUid + parentId + salt` 哈希得出：同一对话、同一层、同一 `salt` 永远是同一张图；换对话即换城市。
  - `key` 额外覆盖地点签名（id、名称、类别、坐标）、世界观、尺度和尺寸，用作缓存键。
  - `palette` 为配色款式：`bright`（默认，明亮插画风）或 `classic`（原暮色版），见 `themes.js` 的 `MAP_THEME_VARIANTS`。款式只换颜色与收尾层（`finish`、`shadowAlpha`），不参与 `seed`，同一对话换款式城市布局不变；它参与 `key`，切换后不会命中另一款的缓存。
  - `scale` 为 `city` 或 `interior`；面板只为 `city` 生成底图，`interior`（楼层、房间）保持中性坐标平面。
- `buildMarkerLightsInput(points, width, height)`：外部底图没有生成数据时，只在指针周围点灯。
- `createMapBasemapGenerator({ doc, budgetMs, timeoutMs, cacheSize, scale, schedule, now, createCanvas, mediaCache })`：
  - `request(input)` 返回共享的任务条目 `{ status: pending|ready|failed, result: { url, lightsUrl, width, height }, error, promise }`；同一 `key` 不会重复开工。
  - 工作按 `budgetMs`（默认 10ms）切片、通过 `schedule` 交还宿主事件循环；超过 `timeoutMs`（默认 8s）判失败。不依赖 Worker，酒馆 CSP 下也能运行。
  - 任务元数据 LRU 保留最近 `cacheSize`（默认 4）项；底图/灯光像素和对象 URL 交给注入的中央 `mediaCache`，不另存字节。当前底图与灯光分别持租约，换图、关闭与 `dispose()` 释放；清缓存世代失效后按输入重建。
  - v0.36.41：任务索引通过中央 `auxiliary` 管理容量、清理、统计和销毁，失败结果 30 秒过期；淘汰仍取消旧任务并释放对应资源。`dispose()` 解除所有者登记。
- `generateCityScene(input)` / `generateCitySteps(input)`：几何生成，输出纯数据 `MapScene`，可 `JSON.stringify`：
  - 水系 `sea / rivers / lakes / ponds`；道路 `mainRoads`（`kind: arterial | link`）、`streets`、`lanes`（田间小路）、`paths`（园路）、`rails`、`bridges`；
  - 用地 `ground { cols, rows, zone[], urban[] }`（8px 一格：水、沙滩、公园、神社林、野林、城区、郊区、村落、田野），以及 `fields / parking / courts`；
  - `buildings`（`kind: house | flat`，`level` 为楼层数）、`trees`（`tone` 4 为点缀色）、`landmarks`、`cars`、`boats`、`lights`。
- 生成分层（`city.js` 只做编排）：`city-grid.js` 两级栅格（8px 标记 + 2px 占位）；`city-roads.js` 张量场与流线追踪；`city-lots.js` 沿街地块、车与船；`city-green.js` 公园、树林与行道树。
- 渲染分层：`render-canvas.js` 地面、水、道路、投影、建筑、树冠与收尾；`render-landmarks.js` 地标、球场、停车场、车船小件。
- `renderCitySteps(ctx, scene, options)` / `renderLightSteps(ctx, lights, w, h, options)`：分阶段绘制底图与夜间灯光图（黑底光斑，以 `screen` 叠加）。
- `resolveMapLighting({ time, weather, defaultHour })`：时段关键帧线性插值；支持 `HH:MM`、`下午3点` 与五档时段词；天气沿用 `weather-fx-runtime` 的类型规则。

## 保证

- 确定性：禁止 `Math.random`；每个子系统、每条道路、每个街区各用独立的 `fork(label)` 子流，新增地点只影响其附近。
- 地点优先：非水域指针不落水、连入主路网、周围留净空；水域指针（海、湖、河）塑造地形；沙滩、码头类地点落在岸上。
- 路网：主干道与街道都是同一张张量场的流线（场只由种子与水系决定），全城朝向连续、交叉近似直角；主干道可架桥跨河，但不横穿湖海；街道在河堤处停下，不伸进水面；断头路就近接成 T 字路口。
- 建筑与植被：建筑只沿街排布，精确占位（不叠压、不落水、不压堤）；城区强度决定建筑密度，郊区/村落稀疏并配院树，公园、神社林、野林与田野保证大面积绿色。公园园路从街道断点出发、按最小生成树连成弯曲小径，不画环形步道。
- 配色款式：`themes.js` 的 `MAP_THEME_VARIANTS` 提供 `bright`（默认，明亮插画风：高饱和草木、浅青水面、浅蓝白屋顶、极淡收尾层）与 `classic`（原冷灰暮色）；科幻主题在明亮款下保持原暗色。`buildMapGenInput` 的 `palette` 选项进入缓存键，`getMapTheme(name, palette)` 未传款式时取 `MAP_DEFAULT_VARIANT`。
- 升级算法或画风时必须加 `MAP_GEN_VERSION`，让旧种子与缓存失效。

## 不做

- 城市底图生成器（`city.js`）不画室内平面；场所与室内近景平面图由独立的 `scene-map-*.js` 子系统负责（八大世界观 FBM 纸张水彩排线渲染 `scene-map-canvas.js`、70+ 手绘俯视构件 `scene-map-objects.js`、多边形自动陈设补景 `scene-map-dresser.js` 与离线建筑推演 `scene-map-architect.js`，同样遵守纯确定性随机数与零外部网络依赖）。
- 城市底图不持久化生成像素；每次打开首次生成约 0.2–1.2 秒，之后命中内存缓存。
