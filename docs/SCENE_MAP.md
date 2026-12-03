# 近景地图（场景图）

点击阅读器「地图」按钮后**默认直接进入当前所在地的「近景地图」**；在近景地图右上角点击「大地图」可一键切换到区域/世界大地图（在大地图中也可通过右上角「近景地图」或地点详情卡「查看近景」返回）。界面采用四方世界式角标游玩信息 UI（左上天象时辰徽盘、乌木镶金所在之地铭牌、带汉字编号与姿态签的在场人物圆章名牌列，右下指北针、实时测绘比例尺、多层楼面切换与图层开关）。

## 副模型实时测绘与手绘水彩排线制图

1. **「测绘书记」副模型实时绘制（`scene-map-runtime.js`）**：
   - **自动测绘（默认）**：每轮 AI 回复落地并待数据库填表空闲后，后台静默调用副模型（同地走 `delta` 增量更新，换地或 `scene_changed` 走 `full` 完整勘绘），按剔除 `[igs-img]` / `<UpdateVariable>` / `<options>` 后的纯净正文指纹去重，每轮严格只调一次；仅在无有效区域或致命断连时单次重问纠错。
   - **按需测绘（省额度开关）**：在设置页「生图与AI → AI与连接 → 近景地图实时测绘」或近景地图顶栏一键切换为「按需测绘」，平时后台零调用，仅点开尚无存图的近景地图时即时勘绘。
   - **自动同步大地图**：开启「自动将新地点写入地点表」时，新场景自动分配不重叠黄金螺旋坐标写入数据库地点表/场景地点表（同步让「大地图」长出新地点钉），并将校验通过的 `SceneMap` JSON 持久化至「场景布局」列。
2. **多源上下文与角色识别**：聚合整楼 `[igs-scene]`、`[igs-char]`、`[igs-thought]`、MVU `/在场`、数据库「重要角色表」同所在地角色及普通对话说话人，换地初绘时附带上一轮衔接摘要以校准入口方位；若正文内含 `<SceneMap>{...}</SceneMap>` 或 `<书记>` JSON 则直接校验落盘免调模型。
3. **几何拓扑校验与克制自动补景**：`scene-map-validate.js` 校验顺时针多边形区域、自动生墙、水平误拆图层合并、门窗贴墙与在场站位修正；`dressCheckedSceneMap` 对留白过空的房间按八大世界观补入无标签背景陪衬陈设（`0.84` 透明度垫于故事物件下层），跨轮增量保持原位不乱跳且不回灌副模型提示词。
4. **四方世界级手绘水彩与铁胆排线画布（`scene-map-canvas.js`）**：FBM 分形纤维纸张与双线制图框、自然岸线/洞窟折曲、水彩沉淀浓边与钢笔地面肌理、家具剪影擦空地板线与东南 45° 交叉排线投影、外墙簇状平行短线排线、未入暗房双遍石墨铅笔线、窗光斜射光束与炉火暖池，以及 512×384 积分图（Summed-Area-Table）避障手书区域名、刮白圆点引线构件签与微倾红铅笔注记。
5. **交互棋子与多层建筑**：同室相邻角色自动微幅松弛防叠并绘出原格铁胆圆点虚线引线，支持立绘面部对焦裁剪、朝向指针、坐卧姿态签，以及上下叠合多层建筑（`1F / 2F`）楼面切换与跨层点名定位。
6. **八大世界观与离线兜底**：完整适配 `modern`、`ancient`、`fantasy`、`scifi`、`apocalypse`、`taisho`、`magic`、`horror` 八套纸张墨色与 70 余种手绘俯视构件；无副模型时自动回退至 15 类多边形建筑推演器（`scene-map-architect.js`）。

## 布局 JSON 格式

「场景布局」单元格或 `<SceneMap>` 块同时支持四方世界多边形 `SceneMap`（推荐）与旧版格网格式：

```json
{"place":{"name":"老橡树酒馆","kind":"building","cover":"indoor","grid":[14,10]},"layers":[],"areas":[{"id":"hall","name":"酒馆大堂","layer":"","floor":"wood","cover":"indoor","elev":0,"shape":[[1,1],[13,1],[13,9],[1,9]],"open_to":[],"hidden":false,"label":true}],"walls":[],"openings":[{"id":"d1","type":"double_door","between":["hall","outside"],"at":[6,9],"width":2,"state":"open"}],"features":[{"id":"bar1","type":"bar","at":[3,2],"size":[5,1],"facing":"s","against":"none","area":"hall","label":"橡木吧台","hidden":false}],"lights":[{"type":"hearth","at":[1,4],"area":"hall","lit":true}],"actors":[{"name":"雷克斯","side":"player","at":[6,6],"area":"hall","facing":"n","pose":"stand"}],"notes":[{"at":[4,3],"area":"hall","text":"麦酒刚启封"}]}
```

兼容旧版矩形格网写法（`columns`、`rows`、`ground`、`walls`、`doors`、`windows`、`props`、`landmarks`、`actors`、`notes`），读取后自动转换为统一多边形拓扑结构渲染。

## 本地预览

在 `app/` 运行 `npm run preview:records`，访问 `/?page=map`。可通过 `?worldview=ancient|scifi|taisho|magic|apocalypse|horror|fantasy|modern`、`?showcase=1`、`?time=night|dusk|day`、`?weather=rain|snow|sakura`、`?map-layout=table|invalid` 组合预览不同世界观与时段天气表现。
