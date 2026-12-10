# map-gen 模块契约

- 0.41.80（`MAP_GEN_VERSION = 4`）：全面转向纯 2D 平面化矢量制图，支持「暗夜霜金（`dark`）」与「文艺手账（`editorial`）」双款及按时间自动切换（`resolveTimePalette`）；改用「地形先定 + 语义安全吸附」输出 `resolvedPoints`，彻底杜绝陆地地点落水；补齐 `interior` 室内层平面蓝图生成（`interior.js`）。
- 0.36.90：地图纯计算及画布恢复显式声明可安全重做，沿同一种子和尺寸主动恢复，发布真实故障原因；不再等无关全局事件。换图、清缓存和销毁仍释放旧任务。

程序生成平面化地图底图与室内平面蓝图。纯计算加 Canvas 2D 矢量绘制，不访问宿主、不读写数据库、不联网、不引入位图素材。

## 入口

- `buildMapGenInput({ chatId, tableUid, parentId, salt, parentName, points, theme?, themeTexts?, palette?, time?, scale? })`：把地图指针（含 `auto` / `manual` 标记，0–1 归一化）转成生成输入。
  - `seed` 由 `MAP_GEN_VERSION + chatId + tableUid + parentId + salt` 哈希得出：同一对话、同一层、同一 `salt` 永远是同一套自然地形。
  - `palette`：`auto`（默认，06:00–17:30 自动取 `editorial` 文艺手账，其余时段取 `dark` 暗夜霜金）、`dark`（兼容旧值 `classic`）或 `editorial`（兼容旧值 `bright`）。款式只换配色与装饰质感，不参与 `seed`。
  - `scale`：`city`（城市平面矢量制图）或 `interior`（室内层建筑平面蓝图），两者均由本模块生成。
- `buildMarkerLightsInput(points, width, height)`：外部底图没有生成数据时，只在指针周围点灯。
- `createMapBasemapGenerator({ doc, budgetMs, timeoutMs, cacheSize, scale, schedule, now, createCanvas, mediaCache })`：
  - `request(input)` 返回共享的任务条目 `{ status: pending|ready|failed, result: { url, lightsUrl, width, height, palette, scale, resolvedPoints }, error, promise }`；同一 `key` 不会重复开工。
  - `resolvedPoints` 包含每个地点经过地形安全吸附后的最终归一化坐标 `{ id, x, y, wx, wy, snapped, category, role }`，面板 DOM 标记直接据此落针，确保地标环与可点击标记像素级重合。
- `generateCityScene(input)` / `generateCitySteps(input)`：城市几何生成，输出纯数据 `MapScene`（含 `resolvedPoints`）。
- `generateInteriorSteps(input)` / `renderInteriorSteps(ctx, scene, options)`：室内层房间框、正交走廊、门洞弧线与蓝图网格生成与渲染。
- `renderCitySteps(ctx, scene, options)` / `renderLightSteps(ctx, lights, w, h, options)`：纯 2D 矢量分步绘制（底面、有机绿地、Marching Squares 等高线、经纬十字网格、双重等深水岸线、分级路网、虚线铁道、纯平建筑图底块、同心圆地标图标、制图刻度框与几何指南针）。
- `resolveMapLighting({ time, weather, defaultHour })` 与 `resolveTimePalette(time, preference)`：时段解析、天气氛围与昼夜款式切换。

## 保证

- 确定性：禁止 `Math.random`；水系与基础城区场只由种子与水域地点宏观方位决定，新增普通陆地地点不会导致河流或海岸线跳变。
- 永不落水：非水域地点（含“河畔公寓”“海边小屋”等建筑后缀地名）在地形栅格成型后经 `snapAnchorsToTerrain` 强制吸附到干地安全边距内；码头/沙滩吸附岸线干地；桥梁地点对齐跨河桥面；地点之间保持防重叠最小间距。
- 室内连贯：楼层与房间不再回退黑底，改由 `interior.js` 输出同色系建筑平面蓝图并防房间叠压。
- 升级算法或画风时必须加 `MAP_GEN_VERSION`，让旧种子与缓存失效。
- 随探索生长大地图子系统（`world-atlas-field.js`、`world-atlas-canvas.js`、`world-atlas-modern-scifi.js`，入口 `buildAtlasGenInput`）：与 `city.js` / `interior.js` 2D 平面矢量制图并存切换。支持八大世界观专属制图（现代都市水彩手账导览图 + 科幻深空全息战术蓝图 + 奇幻/古风/大正/魔法/废土/怪谈双态显影水彩舆图）、四层空间远近锚定与 100% 防落水物理吸附、地形/天气感知多交通路途测算与零 Token 离线传闻嗅探；全链路纯确定性随机数（`seed-random.js`）、零外部网络依赖、零模型请求。
