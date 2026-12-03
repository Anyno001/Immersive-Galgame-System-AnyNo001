/* 5 套模拟酒馆皮肤：只填 SmartTheme 变量，组件颜色全部由 tokens.css 推导。
   同一份数据也被 contrast.mjs 读取用于核算对比度，故用 UMD 方式导出。 */
(function (root) {
  const SKINS = {
    '深色默认': {
      Body: 'rgb(220, 220, 210)', Em: 'rgb(145, 145, 145)', Underline: 'rgb(188, 231, 207)',
      Quote: 'rgb(225, 138, 36)', BlurTint: 'rgb(23, 23, 23)', ChatTint: 'rgb(23, 23, 23)',
      Border: 'rgb(60, 60, 60)', Shadow: 'rgb(0, 0, 0)',
      UserMesBlurTint: 'rgb(30, 30, 30)', BotMesBlurTint: 'rgb(26, 26, 26)',
    },
    '浅色纸感': {
      Body: 'rgb(40, 40, 44)', Em: 'rgb(96, 96, 104)', Underline: 'rgb(54, 110, 92)',
      Quote: 'rgb(150, 60, 70)', BlurTint: 'rgb(244, 242, 238)', ChatTint: 'rgb(244, 242, 238)',
      Border: 'rgb(214, 210, 204)', Shadow: 'rgb(200, 196, 190)',
      UserMesBlurTint: 'rgb(236, 234, 230)', BotMesBlurTint: 'rgb(250, 249, 246)',
    },
    '粉彩': {
      Body: 'rgb(74, 56, 78)', Em: 'rgb(128, 98, 132)', Underline: 'rgb(84, 120, 150)',
      Quote: 'rgb(140, 104, 178)', BlurTint: 'rgb(252, 240, 246)', ChatTint: 'rgb(252, 240, 246)',
      Border: 'rgb(232, 206, 222)', Shadow: 'rgb(220, 190, 210)',
      UserMesBlurTint: 'rgb(244, 230, 240)', BotMesBlurTint: 'rgb(255, 246, 250)',
    },
    '纯黑金': {
      Body: 'rgb(236, 236, 236)', Em: 'rgb(170, 170, 170)', Underline: 'rgb(212, 182, 96)',
      Quote: 'rgb(230, 196, 92)', BlurTint: 'rgb(0, 0, 0)', ChatTint: 'rgb(0, 0, 0)',
      Border: 'rgb(56, 56, 56)', Shadow: 'rgb(0, 0, 0)',
      UserMesBlurTint: 'rgb(10, 10, 10)', BotMesBlurTint: 'rgb(0, 0, 0)',
    },
    '冷蓝青绿': {
      Body: 'rgb(214, 228, 232)', Em: 'rgb(140, 164, 172)', Underline: 'rgb(110, 200, 184)',
      Quote: 'rgb(120, 190, 230)', BlurTint: 'rgb(16, 26, 34)', ChatTint: 'rgb(14, 22, 30)',
      Border: 'rgb(44, 62, 74)', Shadow: 'rgb(0, 0, 0)',
      UserMesBlurTint: 'rgb(22, 34, 44)', BotMesBlurTint: 'rgb(18, 30, 40)',
    },
  };

  function applySkin(el, name) {
    const s = SKINS[name];
    for (const k in s) el.style.setProperty('--SmartTheme' + k + 'Color', s[k]);
  }

  function mountSkinSwitch(bar, scope, onChange) {
    const names = Object.keys(SKINS);
    bar.innerHTML = names.map((n, i) =>
      `<button type="button" class="sw" aria-pressed="${i === 0}" data-skin="${n}">${n}</button>`
    ).join('');
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-skin]');
      if (!b) return;
      bar.querySelectorAll('[data-skin]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      applySkin(scope, b.dataset.skin);
      onChange && onChange(b.dataset.skin);
    });
    applySkin(scope, names[0]);
  }

  const api = { SKINS, applySkin, mountSkinSwitch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.IGSSkins = api;
})(typeof window !== 'undefined' ? window : globalThis);
