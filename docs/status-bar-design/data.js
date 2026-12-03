/* 假数据：结构对齐 IGS 公开接口。头像用内联 SVG 生成的实色剪影占位，避免外链。 */
(function (root) {
  const ava = (bg, fg) => 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/>` +
    `<circle cx="32" cy="26" r="11" fill="${fg}"/><path d="M12 64c2-14 10-20 20-20s18 6 20 20z" fill="${fg}"/></svg>`
  );

  const DATA = {
    chars: [
      {
        name: '沈清辞', avatar: '',   /* 本地预览图见 avatars.local.js；缺失时退回首字占位 */
        stage: '明确喜欢', romance: true,
        dims: { 好感: 62, 信任: 54, 了解: 41, 芥蒂: 8, 欲望: 23 },
      },
      {
        name: '林晚', avatar: '',
        stage: '初步好感', romance: false,
        dims: { 好感: 18, 信任: 30, 了解: 12, 芥蒂: 0 },
      },
      {
        name: '顾长风', avatar: ava('#6e6e74', '#d8d8dc'),
        stage: '厌烦排斥', romance: false,
        dims: { 好感: -38, 信任: 9, 了解: 47, 芥蒂: 66 },
      },
    ],
    hero: [
      { label: '体力', percent: 72, display: '72/100' },
      { label: '压力', percent: 81, display: '81' },
      { label: '金钱', percent: 35, display: '1,280两' },
    ],
    /* 本楼变化：k 维度 who 角色 v up|down s 小|中|大 */
    changes: [
      { who: '沈清辞', k: '好感', v: 'up', s: '中' },
      { who: '沈清辞', k: '信任', v: 'up', s: '小' },
      { who: '林晚', k: '了解', v: 'up', s: '小' },
      { who: '顾长风', k: '好感', v: 'down', s: '大' },
      { who: '顾长风', k: '芥蒂', v: 'up', s: '中' },
    ],
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.IGSData = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
