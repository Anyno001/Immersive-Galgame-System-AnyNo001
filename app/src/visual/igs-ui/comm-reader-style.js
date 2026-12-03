import { COMM_SKINS, COMM_SKIN_HOOKS } from './comm-reader-skins/index.js';
import { resolveSkinAssetUrls } from './dialog-skin-style.js';

const R = '#igs-comm-reader';
const ON = '#igs-overlay[data-igs-comm-reader="on"]';
const PANEL_OPEN = '#igs-overlay:is(.igs-record-screen-open,.igs-turn-index-open)';

// 通讯模式：一对一即时通讯的消息流。DOM 与 class 照搬效果图（.stage/.app/.scroll/.list/.card/.time/.noise/.cast/.hes/.choices/.opt 等），
// 皮肤 css 的选择器以 #igs-comm-reader[data-skin="名"] 开头，变量定义在 #igs-comm-reader 上。
// 背景是页面自己的场景图：压暗并降饱和，不做模糊，顶部不加渐变。立绘隐藏、对话框收起、输入框换皮复用纵向的 data-igs-log-reader 规则。
export const COMM_READER_STYLE_TEXT = `
${R}{display:none;}
${ON} #igs-log{display:none!important;}
${ON} ${R}{display:block;position:absolute;inset:0;z-index:1;pointer-events:none;transition:opacity .35s;
  --dim:rgba(22,23,29,.74);
  --bar:#151821;--bar-line:#262b3a;--ink:#eef0f6;--sub:#9aa1b5;
  --card:#262b3a;--card-ink:#e9ecf4;--card-dim:#1f2330;--card-dim-ink:#9aa4ba;
  --narr-ink:#b0b6c8;--noise-ink:#a4abbe;--muted:#aeb4c6;
  --btn:#232836;--btn-ink:#eef0f6;--btn-line:#3a4154;--btn-hover:#2e3446;
  --btn-on:#dfe6f7;--btn-on-ink:#1b2433;
  --btn-off:#1f2330;--btn-off-ink:#6b7285;--btn-off-line:#2a2f3e;
  --radius:10px;--radius-pill:999px;
  --fs:15px;--fs-s:13px;--fs-xs:11px;--fs-sys:11px;--lh:1.6;--ls:0;
  --gap:11px;--gap-block:25px;--edge:16px;--col-w:600px;
  --cast-line:rgba(170,176,194,.28);--cast-ink:#d3d7e4;
  --card-pad:10px 14px;--card-bd:0px;--time-gap:9px;
  --opt-radius:999px;--opt-h:40px;--opt-gap:10px;--opt-pad:8px 18px;--opt-clip:none;
  font-family:var(--font,system-ui,-apple-system,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif);color:var(--ink);}
${R}[data-hidden]{opacity:0;}
${R}[data-hidden] .scroll{pointer-events:none;}
${ON} #igs-option-bubbles{display:none!important;}
${PANEL_OPEN} ${R}{visibility:hidden;}
${R} *{box-sizing:border-box;}
${R} button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;margin:0;padding:0;}
${R} .stage{position:absolute;inset:0;pointer-events:none;opacity:var(--veil,1);}
${R}[data-fill="skin"]::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,var(--bg-a,#14161d),var(--bg-b,#14161d));}
${R} .stage::after{content:"";position:absolute;inset:0;background:var(--dim);}
${R} .app{position:relative;z-index:1;height:100%;width:min(100%,var(--col-w));margin:0 auto;display:flex;flex-direction:column;padding-bottom:var(--igs-log-foot,64px);}
${R} .scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 var(--edge);display:flex;flex-direction:column;pointer-events:auto;cursor:pointer;}
${R} .scroll::-webkit-scrollbar{display:none;}
${R} .list{margin-top:auto;display:flex;flex-direction:column;gap:var(--gap);padding:56px 0 36px;}
${R} .card{position:relative;padding:var(--card-pad);border:var(--card-bd) solid transparent;border-radius:var(--radius);background:var(--card);color:var(--card-ink);font-size:var(--fs);line-height:var(--lh);letter-spacing:var(--ls);text-align:left;word-break:break-word;overflow-wrap:anywhere;cursor:default;}
${R} .card .hide{visibility:hidden;}
${R} .mgap{height:8px;flex:none;}
${R} .who{margin:2px 4px -3px;font-size:var(--fs-xs);letter-spacing:.08em;color:var(--muted);font-family:var(--font-sys,inherit);}
${R} .card.me{background:var(--me-card,var(--card));color:var(--me-ink,var(--card-ink));}
${R} .noise.opts .raw .choices{margin:6px 0 2px;justify-content:flex-start;}
${R} .card.photo,${R}[data-skin] .card.photo{padding:6px;}
${R} .pic{position:relative;width:100%;aspect-ratio:16/9;border-radius:6px;background:var(--card-dim);overflow:hidden;}
${R} .pic img{display:block;width:100%;height:100%;object-fit:cover;cursor:zoom-in;}
${R} .cap{padding:8px 8px 4px;font-size:var(--fs);line-height:1.5;}
${R} .card.busy{align-self:center;background:var(--card-dim);color:var(--card-dim-ink);font-size:var(--fs-sys);padding:7px 16px;}
${R} .dots{display:flex;gap:5px;padding:7px 0;}
${R} .dots i{width:6px;height:6px;border-radius:50%;background:var(--card-ink);opacity:.35;animation:igs-cm-dot 1s ease-in-out infinite;}
${R} .dots i:nth-child(2){animation-delay:.16s;}
${R} .dots i:nth-child(3){animation-delay:.32s;}
@keyframes igs-cm-dot{0%,80%,100%{opacity:.3;transform:none;}40%{opacity:.85;transform:translateY(-3px);}}
${R} .pop{animation:igs-cm-pop .24s ease-out both;}
@keyframes igs-cm-pop{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}
${R} .fade{animation:igs-cm-fade .4s ease both;}
@keyframes igs-cm-fade{from{opacity:0;}to{opacity:1;}}
${R} .igs-cm-fl{opacity:0;animation:igs-cm-fade .26s ease-out forwards;}
${R} .time{display:flex;align-items:center;gap:12px;margin:var(--time-gap) 0;color:var(--muted);font-size:var(--fs-sys);}
${R} .time::before,${R} .time::after{content:"";flex:1;height:1px;background:currentColor;opacity:.3;}
${R} .recall{text-align:center;font-size:var(--fs-sys);color:var(--muted);margin:calc(var(--time-gap) / 3) 0;}
${R} .narr,${R} .noise,${R} .hes{margin:calc(var(--gap) * .4) 0;}
${R} .narr{padding:2px 4px;font-size:var(--fs-s);line-height:calc(var(--lh) + .2);letter-spacing:var(--ls);color:var(--narr-ink);}
${R} .noise{padding:0 4px;}
${R} .noise button{display:flex;align-items:center;gap:6px;min-height:28px;font-size:var(--fs-sys);letter-spacing:.06em;color:var(--noise-ink);}
${R} .noise svg{width:12px;height:12px;flex:none;transition:transform .2s;}
${R} .noise.open svg{transform:rotate(180deg);}
${R} .noise .raw{display:none;padding:0 0 4px;font-size:var(--fs-s);line-height:calc(var(--lh) + .2);letter-spacing:var(--ls);color:var(--narr-ink);}
${R} .noise.open .raw{display:block;}
${R} .cast{align-self:stretch;margin:calc(var(--time-gap) + 4px) 0;padding:12px 6px 14px;border-top:1px solid var(--cast-line);border-bottom:1px solid var(--cast-line);}
${R} .cast b{display:block;margin-bottom:8px;text-align:center;font-weight:400;font-family:var(--font-sys,inherit);font-size:var(--fs-sys);letter-spacing:.2em;color:var(--muted);}
${R} .cast p{margin:0;font-size:var(--fs);line-height:calc(var(--lh) + .2);letter-spacing:var(--ls);color:var(--cast-ink);text-align:left;}
${R} .hes{align-self:center;max-width:92%;text-align:center;}
${R} .hes button{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 10px;border-radius:var(--radius-pill);font-size:var(--fs-s);letter-spacing:var(--ls);color:var(--muted);transition:background .2s;}
${R} .hes button:hover{background:var(--btn);}
${R} .hes button i{display:inline-flex;gap:3px;}
${R} .hes button i b{width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.7;}
${R} .hes .raw{display:none;margin-top:2px;padding:2px 10px 4px;font-size:var(--fs-s);line-height:calc(var(--lh) + .1);letter-spacing:var(--ls);color:var(--narr-ink);opacity:.85;text-decoration:line-through;text-decoration-thickness:1px;}
${R} .hes.open .raw{display:block;}
${R} .choices{display:flex;flex-wrap:wrap;justify-content:center;gap:var(--opt-gap);margin:var(--gap-block) 0 calc(var(--gap-block) - var(--gap));}
${R} .opt{min-height:var(--opt-h);padding:var(--opt-pad);border-radius:var(--opt-radius);clip-path:var(--opt-clip);letter-spacing:var(--ls);background:var(--btn);color:var(--btn-ink);border:1px solid var(--btn-line);font-size:14px;line-height:1.3;transition:background .2s,color .2s;}
${R} .choices.live .opt:hover{background:var(--btn-hover);}
${R} .choices.done .opt{cursor:default;}
${R} .opt.on{background:var(--btn-on);color:var(--btn-on-ink);border-color:var(--btn-on);}
${R} .choices.done .opt:not(.on){background:var(--btn-off);color:var(--btn-off-ink);border-color:var(--btn-off-line);}
${R} .time,${R} .recall,${R} .busy,${R} .noise button{font-family:var(--font-sys,inherit);}
${R} .time.mk::before,${R} .time.mk::after{display:var(--time-line,block);}
${R} .igs-cm-viewer{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:rgba(0,0,0,.86);pointer-events:auto;cursor:zoom-out;}
${R} .igs-cm-viewer img{max-width:100%;max-height:100%;object-fit:contain;}
@media (prefers-reduced-motion:reduce){${R} .dots i,${R} .pop,${R} .fade,${R} .igs-cm-fl{animation:none!important;}${R} .igs-cm-fl{opacity:1;}}
`.trim();

// 皮肤 css：按设置的皮肤名取，由 comm-reader-skins/index.js 导出 COMM_SKINS = { 名: css }；素材占位符在这里解析。取不到返回空串。
export function commSkinCss(name) {
    const skins = COMM_SKINS && typeof COMM_SKINS === 'object' ? COMM_SKINS : {};
    if (typeof skins[name] !== 'string' || !skins[name]) return '';
    // 皮肤原样取自效果图，选择器以 :root[data-skin="名"] 开头；这里换成图层根节点，并带上总开关前缀，让皮肤变量压过基底变量。
    const css = resolveSkinAssetUrls(skins[name]).replace(/:root\[data-skin="([a-z]+)"\]/g, `${ON} ${R}[data-skin="$1"]`);
    return `${css}
${COMM_SKIN_STAGE_FIX[name] || ''}
${commSkinVeil(name)}
${commSkinInput(name)}
${COMM_SKIN_ME[name] || ''}
${ON} ${R}[data-skin] .list{padding-bottom:44px}`.trim();
}

// 背景蒙层：皮肤各自的 --dim 太淡，统一盖一层皮肤底色（按 --bg-b 取色，浅色皮肤自然是浅蒙层），背景退成氛围。
const commSkinVeil = (name) => `${ON} ${R}[data-skin="${name}"] .stage::after{content:"";display:block;position:absolute;inset:0;background:color-mix(in srgb,var(--bg-b) 74%,transparent);}
${ON} #igs-bg{--igs-bg-brightness:${name === 'kawaii' || name === 'cafe' ? '.62' : '.38'}!important;}`;

// 内嵌输入框与发送键：取效果图里 .input / .send 的实色（输入底、输入字、发送底、发送字、圆角）。没列到的皮肤沿用 syncInputSkin 的变量。
const COMM_SKIN_INPUT = Object.freeze({
    magic: ['#14131c', '#ece9f5', '#d4b98a', '#14121b', '0'],
    wuxia: ['#1c1c1c', '#e6e7e4', '#e4e5e1', '#141414', '0'],
    mermaid: ['#11263e', '#d8e3f0', '#eb9ea4', '#0b1d38', '14px'],
    kawaii: ['#eef2f8', '#5d7398', '#d4648e', '#ffffff', '999px'],
    cafe: ['#f6f1eb', '#6f605a', '#8fc25a', '#1f3a12', '4px 14px'],
    adventure: ['#2a3140', '#cfc5ae', '#bfa46c', '#1b2230', '0'],
    ward: ['#0f1518', '#8597a0', '#e4e9e9', '#101416', '0'],
    monitor: ['#171c20', '#cfd5d2', '#dfe3e0', '#101315', '0'],
    scifi: ['#14263a', '#e8fbff', '#c9f6ff', '#06222e', '3px'],
});
function commSkinInput(name) {
    const c = COMM_SKIN_INPUT[name];
    if (!c) return '';
    const D = `${ON} #igs-dialog-layer .igs-dialog`;
    return `${D} .igs-input{background:${c[0]}!important;color:${c[1]}!important;border-radius:${c[4]}!important;border:0!important;box-shadow:none!important;background-image:none!important;}
${D} .igs-input::placeholder{color:${c[1]}!important;opacity:.6;}
${D} .igs-send-btn{background:${c[2]}!important;color:${c[3]}!important;border-radius:${c[4]}!important;border:0!important;box-shadow:none!important;background-image:none!important;}
${D} .igs-send-btn :is(svg,path){color:${c[3]}!important;}`;
}

// 我方卡：版式沿用对方卡，每套只改一点颜色和一处装饰（不用棕黄）。放在皮肤 css 之后，靠选择器前缀压过皮肤规则。
const ME = (name) => `${ON} ${R}[data-skin="${name}"]`;
const COMM_SKIN_ME = Object.freeze({
    magic: `${ME('magic')} .card.me{color:#d8d2f2}
${ME('magic')} .list .card.me::before{background:#b9b0e6}`,
    wuxia: `${ME('wuxia')} .card.me{--wx-ink:#a8352c}`,
    mermaid: `${ME('mermaid')} .card.me:not(.busy){filter:hue-rotate(-42deg)}`,
    kawaii: `${ME('kawaii')} .card.me:not(.busy){background-color:#d9d3ec;color:#463a7a}`,
    cafe: `${ME('cafe')} .card.me{color:#2a3550}
${ME('cafe')} .card.me::before{width:7px;height:7px;top:11px;left:6px;border-radius:50%;background:#5a6a99}`,
    adventure: `${ME('adventure')} .card.me:not(.busy){color:#26394d}`,
    ward: `${ME('ward')} .list>.card.me{color:#1d3a5e}
${ME('ward')} .list>.card.me::before{content:"回"!important}`,
    monitor: `${ME('monitor')} .card.me:not(.busy){background:#161c28;color:#e6edf4}
${ME('monitor')} .card.me:not(.busy)::before{content:"MIC 01"!important}`,
});

// 效果图里 .stage 自带整屏底色或去掉压暗层，实装里背景是页面自己的场景图：这几套改回透明并保留压暗。
const COMM_SKIN_STAGE_FIX = Object.freeze({
    magic: `${ON} ${R}[data-skin="magic"] .stage{background:none}`,
    adventure: `${ON} ${R}[data-skin="adventure"] .stage{background:none}`,
    cafe: `${ON} ${R}[data-skin="cafe"] .stage::after{display:block}`,
});

// 皮肤专属：text（场景 / 忙碌 / 时间 / 杂音文案）与 mount(元素) → 卸载函数（只有部分皮肤有）。
export function commSkinHooks(name) {
    return (COMM_SKIN_HOOKS && COMM_SKIN_HOOKS[name]) || {};
}
