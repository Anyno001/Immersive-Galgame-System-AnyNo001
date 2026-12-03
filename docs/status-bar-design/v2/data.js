/* v2 假数据：三套概念共用。prev 是上一楼的值，用来算本楼变化（+4、−9）和标出新开的那一朵。
   头像只在 avatars.local.js 存在时才有（私人立绘，不进仓库）；缺失时退回楷体首字占位。 */
(function (root) {
  const DATA = {
    chars: [
      {
        name: '沈清辞', stage: '明确喜欢',
        dims: { 好感: 62, 信任: 54, 了解: 41, 芥蒂: 8 },
        prev: { 好感: 58, 信任: 52 },
      },
      {
        name: '林晚', stage: '初步好感',
        dims: { 好感: 18, 信任: 30, 了解: 12, 芥蒂: 0 },
        prev: { 了解: 9 },
      },
      {
        name: '顾长风', stage: '厌烦排斥',
        dims: { 好感: -38, 信任: 9, 了解: 47, 芥蒂: 66 },
        prev: { 好感: -29, 芥蒂: 60 },
      },
    ],
    hero: [
      { label: '体力', value: 72, text: '72' },
      { label: '压力', value: 81, text: '81', warn: true },   /* ≥75 视为偏高 */
      { label: '金钱', value: null, text: '1,280', unit: '两' },
    ],
    secondary: ['信任', '了解', '芥蒂'],
  };

  /* 工具：本楼变化量；某维度按 unit 分格时，本楼新增的格（1 起算） */
  DATA.delta = (c, k) => (k in (c.prev || {}) ? c.dims[k] - c.prev[k] : 0);
  DATA.newUnits = (c, k, unit) => {
    const now = Math.abs(c.dims[k]);
    const d = DATA.delta(c, k);
    if (!d) return [];
    const was = Math.abs(c.prev[k]);
    const a = Math.floor(was / unit), b = Math.floor(now / unit);
    const out = [];
    for (let i = a + 1; i <= b; i++) out.push(i);
    if (!out.length && b > 0 && now > was) out.push(b);   /* 没跨格：标出最前沿那一格 */
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.IGSData = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
