import { SCENE_WORLDVIEW_SHOWCASES } from '../map-gen/scene-map-architect.js';

const prop = (type, x, y, w, h, extra = {}) => ({ type, x, y, w, h, ...extra });
const area = (ground, x, y, w, h, name = '', cover = 'indoor') => ({ ground, x, y, w, h, name, cover });
const mark = (name, x, y) => ({ name, x, y });

export { SCENE_WORLDVIEW_SHOWCASES };

// 兼容「场景布局」列的原创示例数据（供测试与 preview.html ?map-layout=table 校验）。
export const SCENE_MAP_EXAMPLES = Object.freeze({
    hall: {
        name: '杉铃公会',
        worldview: 'fantasy',
        description: '公会的南门通向街道。踏过铜铃，穿过长厅，便能在北侧柜台领取委托。',
        layout: {
            columns: 20, rows: 13, ground: 'cobble', cover: 'indoor', worldview: 'fantasy',
            areas: [area('wood', 1, 1, 18, 11, '公会委托长厅', 'indoor'), area('wood', 14, 1, 5, 5, '档案室', 'indoor')],
            walls: [[1, 1, 19, 1], [1, 1, 1, 12], [19, 1, 19, 12], [1, 12, 19, 12], [14, 1, 14, 6], [14, 6, 19, 6]],
            doors: [{ x: 9, y: 12, axis: 'h', length: 2, swing: 'negative', double: true }, { x: 16, y: 6, axis: 'h', length: 1.5, swing: 'negative' }],
            windows: [{ x: 1, y: 4.1, axis: 'v', length: 1.55 }, { x: 19, y: 7.1, axis: 'v', length: 2.2 }, { x: 11.3, y: 1, axis: 'h', length: 1.6 }],
            props: [
                prop('rug', 7.8, 6.2, 4.4, 4.8),
                prop('counter', 5, 3.7, 7, 0.95, { facing: 's' }),
                prop('bookshelf', 3.3, 1.3, 4.2, 0.75, { facing: 's', against: 'n' }),
                prop('bookshelf', 15, 1.3, 3.6, 0.75, { facing: 's', against: 'n' }),
                prop('shelf', 18.05, 2.2, 0.72, 2.6, { facing: 'w', against: 'e' }),
                prop('desk', 15.3, 2.8, 1.9, 1.2, { facing: 's' }),
                prop('table_round', 2.7, 6.2, 2.1, 2.1),
                prop('table_round', 3.5, 8.9, 1.9, 1.9),
                prop('table_round', 15, 8.1, 2.1, 2.1),
                prop('bench', 1.4, 7, 0.68, 2.4, { facing: 'e' }),
                prop('bench', 17.85, 8.2, 0.68, 2.6, { facing: 'w' }),
                prop('hearth', 8.6, 1.25, 2.2, 0.95, { facing: 's' }),
                prop('notice_board', 12.1, 3.8, 1.5, 0.55, { facing: 's' }),
                prop('barrel', 1.5, 2.2, 0.76, 0.76),
                prop('barrel', 2.35, 2.2, 0.76, 0.76),
                prop('crate', 16.3, 10.6, 0.86, 0.86),
                prop('crate', 17.25, 10.6, 0.86, 0.86),
            ],
            landmarks: [mark('委托柜台', 8.5, 5.1), mark('松木壁炉', 9.7, 2.55), mark('正门', 10, 11.4)],
            actors: [{ ...mark('巡旅者', 10.0, 8.3), hero: true }, mark('珀莉', 10.9, 2.9), mark('岚', 14.3, 8.2)],
            notes: [{ text: '暮钟前领取委托', x: 7.2, y: 7.2 }],
        },
    },
    meadow: {
        name: '渡鹿坡营地',
        worldview: 'fantasy',
        description: '东侧有浅溪。草坡上的帐篷面向营火，石径从西侧入口穿过营地。',
        layout: {
            columns: 20, rows: 13, ground: 'grass', cover: 'outdoor', worldview: 'fantasy',
            areas: [
                area('water', 17, 0, 3, 13, '浅溪', 'outdoor'),
                area('earth', 0, 5.5, 11.9, 1.85, '西侧石径', 'outdoor'),
                area('earth', 7.8, 4.65, 6.6, 5.55, '营地空场', 'outdoor'),
            ],
            props: [
                prop('bridge', 16.6, 6.4, 3.4, 1.8),
                prop('tent', 8.45, 1.7, 2.7, 2.5),
                prop('tent', 12.0, 2.05, 2.7, 2.5),
                prop('campfire', 10.2, 6.15, 1.7, 1.7),
                prop('bench', 9.5, 8.45, 3.0, 0.65, { facing: 'n' }),
                prop('crate', 12.2, 4.9, 0.85, 0.85),
                prop('tree', 0.7, 0.65, 2.1, 2.1),
                prop('tree', 2.8, 1.35, 2.6, 2.6),
                prop('tree', 5.4, 0.35, 2.2, 2.2),
                prop('tree', 1.6, 9.1, 2.9, 2.9),
                prop('tree', 4.75, 10.0, 2.4, 2.4),
                prop('tree', 14.1, 9.8, 2.3, 2.3),
                prop('shrub', 15.1, 0.7, 1.3, 1.0),
                prop('shrub', 12.9, 10.5, 1.4, 1.1),
                prop('rock', 15.4, 3.75, 1.0, 0.75),
                prop('rock', 4.9, 8.1, 1.1, 0.8),
                prop('fence', 1.3, 4.35, 4.9, 0.45),
            ],
            landmarks: [mark('浅溪木桥', 18.2, 5.8), mark('营帐', 11.6, 1.25)],
            actors: [{ ...mark('巡旅者', 7.4, 6.3), hero: true }, mark('栖鹿', 13.0, 7.2), mark('曲叶', 15.2, 7.5)],
            notes: [{ text: '往北是旧巡道', x: 7.2, y: 10.2 }],
        },
    },
});
