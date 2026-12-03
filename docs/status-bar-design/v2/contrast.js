/* 对比度核算：在页面里读取 color-mix 的真实计算结果，按 WCAG 2 公式算对比度。
   由截图脚本注入执行：IGSContrastRun(['深色默认', …]) 返回 Markdown 表格。 */
function IGSContrastRun(skins) {
  const root = document.querySelector('.igs-sb');
  const probe = document.createElement('i');
  root.appendChild(probe);
  const read = (v) => {
    probe.style.color = `var(${v}, rgb(1, 2, 3))`;   /* 本页未定义的概念专属变量 → 记为「—」 */
    const s = getComputedStyle(probe).color;
    if (/^rgb\(1, 2, 3\)$/.test(s)) return [NaN, NaN, NaN];
    const m = s.match(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/);
    return m ? [m[1], m[2], m[3]].map((x) => +x * 255) : s.match(/[\d.]+/g).slice(0, 3).map(Number);
  };
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const oklab = (c) => {
    const [r, g, b] = c.map(lin);
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.6300 * b);
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  };
  const dE = (a, b) => { const x = oklab(a), y = oklab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

  /* [说明, 前景变量, 背景变量, 要求, 算法] */
  const P = [
    ['文字·正文 fg（角色名）', '--sb-fg', '--sb-bg', 4.5],
    ['文字·次级 fg-2（阶段、数字、−3）', '--sb-fg-2', '--sb-bg', 4.5],
    ['文字·注释 fg-3（维度名、主角项名）', '--sb-fg-3', '--sb-bg', 4.5],
    ['文字·+2 与压力偏高 up', '--sb-up', '--sb-bg', 4.5],
    ['文字·负好感数字 neg', '--sb-neg', '--sb-bg', 4.5],
    ['占位首字 ph-fg 对 ph-bg（≥24px 大字）', '--sb-ph-fg', '--sb-ph-bg', 3],
    ['图形·已开 pos 对底', '--sb-pos', '--sb-bg', 3],
    ['图形·已开 pos 对空位', '--sb-pos', '--sb-empty', 3],
    ['图形·新增 new 对底', '--sb-new', '--sb-bg', 3],
    ['图形·褪墨 neg 对空位', '--sb-neg', '--sb-empty', 3],
    ['图形·新增负向 neg-new 对底', '--sb-neg-new', '--sb-bg', 3],
    ['图形·次级 ink 对空位', '--sb-ink', '--sb-empty', 3],
    ['图形·小光 glint 对底', '--sb-glint', '--sb-bg', 3],
    ['图形·负向小光 neg-glint 对底', '--sb-neg-glint', '--sb-bg', 3],
    ['空位 empty 对底', '--sb-empty', '--sb-bg', 1.3],
    ['枝干/丝线 line 对底', '--sb-line', '--sb-bg', 1.3],
    ['A 花苞 a-bud 对底', '--a-bud', '--sb-bg', 1.3],
    ['A 花心 a-core 对已开花瓣 pos', '--a-core', '--sb-pos', 1.3],
    ['C 线 c-thread 对底', '--c-thread', '--sb-bg', 3],
    ['头像衬底 tint 对底（仅透明立绘处）', '--sb-tint', '--sb-bg', 1.05],
    ['新增 new 与已开 pos 的区分（对比度）', '--sb-new', '--sb-pos', 0, 'info'],
    ['新增负向 neg-new 与褪墨 neg 的区分（对比度）', '--sb-neg-new', '--sb-neg', 1.5],
    ['正负两色 pos / neg 的 OKLab 色差', '--sb-pos', '--sb-neg', 0.08, 'dE'],
  ];
  const rows = P.map(() => []);
  let fail = 0, n = 0;
  for (const s of skins) {
    IGSSkins.applySkin(document.documentElement, s);
    P.forEach(([, a, b, min, kind], i) => {
      const A = read(a), B = read(b);
      if (A.some(isNaN) || B.some(isNaN)) { rows[i].push('—'); return; }
      const v = kind === 'dE' ? dE(A, B) : cr(A, B);
      const ok = kind === 'info' || v >= min;
      if (kind !== 'info') { n++; if (!ok) fail++; }
      rows[i].push((ok ? '' : '**') + v.toFixed(2) + (ok ? '' : '**'));
    });
  }
  probe.remove();
  IGSSkins.applySkin(document.documentElement, skins[0]);
  let out = '| 项目 | ' + skins.join(' | ') + ' | 要求 |\n|---' + '|---'.repeat(skins.length + 1) + '|\n';
  P.forEach(([t, , , min, kind], i) => { out += `| ${t} | ${rows[i].join(' | ')} | ${kind === 'info' ? '仅记录' : '≥' + min} |\n`; });
  return out + `\n共 ${n} 项，不足 ${fail} 项`;
}
