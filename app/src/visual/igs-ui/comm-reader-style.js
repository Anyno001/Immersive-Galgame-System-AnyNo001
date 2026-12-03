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
  background:linear-gradient(180deg,var(--bg-a,#14161d),var(--bg-b,#14161d));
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
${R} .stage{position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,var(--bg-a,#14161d),var(--bg-b,#14161d));}
${R} .stage::after{content:"";position:absolute;inset:0;background:var(--dim);}
${R} .scene{position:absolute;inset:0;overflow:hidden;opacity:var(--scene-op,1);background:var(--scene-sky,transparent);}
${R} .scene i{position:absolute;background:var(--scene-tower,transparent);}
${R} .scene .t1{right:12%;bottom:0;width:24%;height:74%;clip-path:polygon(50% 0,57% 16%,57% 24%,100% 27%,100% 100%,0 100%,0 27%,43% 24%,43% 16%);}
${R} .scene .t2{left:4%;bottom:0;width:34%;height:46%;clip-path:polygon(0 24%,14% 24%,14% 0,30% 0,30% 24%,48% 24%,48% 12%,64% 12%,64% 30%,100% 30%,100% 100%,0 100%);}
${R} .scene .w{right:19.5%;bottom:48%;width:5%;height:7%;border-radius:50% 50% 0 0;background:var(--scene-glow,transparent);opacity:.85;}
${R}:not([data-bg-style="native"]) .scene{display:none!important;}
${R}:not([data-bg-style="native"]) .stage{background:linear-gradient(180deg,var(--bg-a,#14161d),var(--bg-b,#14161d))!important;}
${R} .bg-extra{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0;transition:opacity .22s;}
${R}[data-bg-style="grain"] .bg-extra.is-grain{opacity:1;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.1'/%3E%3C/svg%3E"),radial-gradient(ellipse 84% 78% at 50% 46%,transparent 48%,rgba(0,0,0,.34) 100%);}
${R}[data-bg-style="ambient"] .bg-extra.is-ambient{opacity:1;background:radial-gradient(84% 52% at 84% 12%,var(--amb-1,rgba(140,185,240,.12)),transparent 68%),radial-gradient(76% 48% at 14% 88%,var(--amb-2,rgba(160,140,210,.08)),transparent 68%);}
${R}[data-bg-style="pattern"] .bg-extra.is-pattern{opacity:1;background-image:radial-gradient(var(--pat-dot,rgba(255,255,255,.14)) 1px,transparent 1px);background-size:22px 22px;-webkit-mask:radial-gradient(ellipse 92% 86% at 50% 50%,#000 38%,transparent 100%);mask:radial-gradient(ellipse 92% 86% at 50% 50%,#000 38%,transparent 100%);}
${R} .scene-peek,${R} .scene-tint{position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;transition:opacity .25s;overflow:hidden;}
${R} .scene-peek{bottom:auto;height:36%;}
${R} .scene-peek .bg-img{position:absolute;inset:0;background-size:cover;background-position:center 38%;filter:saturate(.86) brightness(.88);}
${R} .scene-peek::after{content:"";position:absolute;inset:0;opacity:var(--veil,1);background:linear-gradient(180deg,color-mix(in srgb,var(--bg-a,#111) 18%,transparent) 0%,color-mix(in srgb,var(--bg-a,#111) 56%,transparent) 56%,var(--bg-a,#111) 100%);}
${R}[data-scene-mode="peek"]:not([data-no-scene-img="1"]) .scene-peek{opacity:1;}
${R}[data-scene-mode="peek"]:not([data-no-scene-img="1"]) .scene{opacity:.32!important;}
${R} .scene-tint .bg-img{position:absolute;inset:0;background-size:cover;background-position:center;filter:grayscale(1) contrast(1.06) brightness(.75);opacity:.28;mix-blend-mode:luminosity;}
${R} .scene-tint::after{content:"";position:absolute;inset:0;opacity:var(--veil,1);background:radial-gradient(ellipse 90% 85% at 50% 45%,color-mix(in srgb,var(--bg-a,#111) 36%,transparent),color-mix(in srgb,var(--bg-b,#111) 88%,transparent));}
${R}[data-scene-mode="tint"]:not([data-no-scene-img="1"]) .scene-tint{opacity:1;}
${R}[data-scene-mode="tint"]:not([data-no-scene-img="1"]) .scene{opacity:.25!important;}
${R} .scene-strip{flex:none;position:relative;z-index:4;display:none;align-items:center;justify-content:center;gap:12px;padding:46px var(--edge) 8px;pointer-events:auto;}
${R} .scene-strip::before,${R} .scene-strip::after{content:"";flex:1 1 16px;min-width:12px;height:1px;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--ink,#eef0f6) 22%,transparent));pointer-events:none;}
${R} .scene-strip::after{background:linear-gradient(270deg,transparent,color-mix(in srgb,var(--ink,#eef0f6) 22%,transparent));}
${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-strip{display:flex;}
${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .list{padding-top:12px!important;}
${R}[data-no-scene-img="1"] .scene-card,${R}[data-no-scene-img="1"] .scene-fold{display:none!important;}
${R} .scene-meta{flex:0 1 auto;display:flex;flex-direction:column;align-items:flex-end;text-align:right;gap:4px;min-width:0;}
${R} .scene-loc{max-width:100%;font-family:var(--font-sys,var(--font));font-size:12.5px;font-weight:500;line-height:1.35;letter-spacing:.12em;color:var(--ink);opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
${R} .scene-sub{display:flex;align-items:center;justify-content:flex-end;gap:6px;max-width:100%;min-width:0;}
${R} .scene-time{max-width:100%;font-family:var(--font-sys,var(--font));font-size:10.5px;line-height:1.35;letter-spacing:.08em;color:var(--sub);opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
${R} .scene-time:empty,${R} .scene-loc:empty{display:none;}
${R} .scene-fold{flex:none;display:inline-grid;place-items:center;width:20px;height:20px;padding:0;color:var(--sub);background:color-mix(in srgb,var(--ink,#eef0f6) 8%,transparent);border-radius:min(var(--radius,4px),6px);opacity:.82;transition:opacity .15s,color .15s,background .15s;}
${R} .scene-fold svg{width:11px;height:11px;transition:transform .2s ease;}
${R} .scene-fold:hover{opacity:1;color:var(--ink);background:color-mix(in srgb,var(--ink,#eef0f6) 15%,transparent);}
${R} .scene-card{position:relative;flex:none;width:104px;cursor:zoom-in;transition:transform .2s ease;}
${R} .scene-card:hover{transform:scale(1.03);}
${R} .scene-card .sc-frame{position:relative;overflow:visible;}
${R} .scene-card .sc-photo{position:relative;width:100%;aspect-ratio:16/10;overflow:hidden;background:#111;}
${R} .scene-card .sc-photo img{display:block;width:100%;height:100%;object-fit:cover;}
${R} .scene-card .sc-tape,${R} .scene-card .sc-badge,${R} .scene-card .sc-wide-cap{display:none;}
${R} .scene-strip.collapsed{align-items:center;justify-content:center;padding-bottom:6px;}
${R} .scene-strip.collapsed .scene-meta{flex-direction:row;align-items:center;gap:6px;padding:3px 4px 3px 10px;background:color-mix(in srgb,var(--ink,#eef0f6) 7%,transparent);border-radius:min(var(--radius,4px),6px);cursor:pointer;text-align:center;transition:background .15s;}
${R} .scene-strip.collapsed .scene-meta:hover{background:color-mix(in srgb,var(--ink,#eef0f6) 12%,transparent);}
${R} .scene-strip.collapsed .scene-loc{flex:0 1 auto;font-size:11.5px;}
${R} .scene-strip.collapsed .scene-sub{flex:0 0 auto;gap:6px;}
${R} .scene-strip.collapsed .scene-time:not(:empty)::before{content:"·";margin-right:6px;opacity:.55;}
${R} .scene-strip.collapsed .scene-fold{background:transparent;}
${R} .scene-strip.collapsed .scene-fold svg{transform:rotate(180deg);}
${R} .scene-strip.collapsed .scene-card{display:none;}
@media (min-width:780px){
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-strip{padding:0;height:0;overflow:visible;border-bottom:0;}
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-strip::before,#igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-strip::after{display:none;}
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .list{padding-top:56px!important;}
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-strip:not(.collapsed) .scene-meta{display:none;}
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-card{position:fixed;top:56px;right:22px;width:160px;z-index:8;}
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-card .sc-wide-cap{display:flex;align-items:baseline;justify-content:space-between;gap:6px;margin-top:5px;font-family:var(--font-sys,var(--font));font-size:10px;letter-spacing:.08em;opacity:.85;}
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-card .sc-wloc{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  #igs-overlay:not(.igs-mode-embedded) ${R}[data-scene-mode="corner"]:not([data-no-scene="1"]) .scene-card .sc-wtime{flex:none;opacity:.82;}
}
${R} .app{position:relative;z-index:2;height:100%;width:min(100%,var(--col-w));margin:0 auto;display:flex;flex-direction:column;padding-bottom:var(--igs-log-foot,64px);}
${R} .scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 var(--edge);display:flex;flex-direction:column;pointer-events:auto;cursor:pointer;}
${R} .scroll::-webkit-scrollbar{display:none;}
${R} .list{margin-top:auto;display:flex;flex-direction:column;gap:var(--gap);padding:56px 0 36px;}
${R} .card{position:relative;padding:var(--card-pad);border:var(--card-bd) solid transparent;border-radius:var(--radius);background:var(--card);color:var(--card-ink);font-size:var(--fs);line-height:var(--lh);letter-spacing:var(--ls);text-align:left;word-break:break-word;overflow-wrap:anywhere;cursor:default;}
${R} .card .hide{visibility:hidden;}
${R} .mgap{height:8px;flex:none;}
${R} .who{margin:2px 4px -3px;font-size:var(--fs-xs);letter-spacing:.08em;color:var(--muted);font-family:var(--font-sys,inherit);}
${R} .card.me{background:var(--me-card,var(--card));color:var(--me-ink,var(--card-ink));}
${R} .noise.opts .raw .choices{margin:6px 0 2px;justify-content:center;}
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
${R} .noise>button{display:flex;align-items:center;gap:6px;min-height:28px;font-size:var(--fs-sys);letter-spacing:.06em;color:var(--noise-ink);}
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
${R} .time,${R} .recall,${R} .busy,${R} .noise>button{font-family:var(--font-sys,inherit);}
${R} .time.mk::before,${R} .time.mk::after{display:var(--time-line,block);}
${R} .igs-cm-viewer{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:rgba(0,0,0,.86);pointer-events:auto;cursor:zoom-out;}
${R} .igs-cm-viewer img{max-width:100%;max-height:100%;object-fit:contain;}
${R} [data-carry]{animation:none!important;}
@media (prefers-reduced-motion:reduce){${R} .dots i,${R} .pop,${R} .fade,${R} .igs-cm-fl{animation:none!important;}${R} .igs-cm-fl{opacity:1;}}
`.trim();

// 皮肤 css：按设置的皮肤名取，由 comm-reader-skins/index.js 导出 COMM_SKINS = { 名: css }；素材占位符在这里解析。取不到返回空串。
export function commSkinCss(name) {
    const skins = COMM_SKINS && typeof COMM_SKINS === 'object' ? COMM_SKINS : {};
    if (typeof skins[name] !== 'string' || !skins[name]) return '';
    // 皮肤原样取自效果图，选择器以 :root[data-skin="名"] 开头；这里换成图层根节点，并带上总开关前缀，让皮肤变量压过基底变量。
    const css = resolveSkinAssetUrls(skins[name]).replace(/:root\[data-skin="([a-z0-9-]+)"\]/g, `${ON} ${R}[data-skin="$1"]`);
    return `${css}
${COMM_SKIN_AMBIENT[name] || ''}
${COMM_SKIN_CORNER[name] || ''}
${commSkinInput(name)}
${COMM_SKIN_ME[name] || ''}
${ON} ${R} [data-carry]{animation:none!important}
${ON} ${R}[data-skin] .list{padding-bottom:44px}
${ON} ${R}[data-skin] .hes{align-self:center;text-align:center;max-width:92%}
${ON} ${R}[data-skin] .hes button{margin-left:auto;margin-right:auto;justify-content:center}
${ON} ${R}[data-skin] .hes .raw{text-align:center}
${ON} ${R}[data-skin] .recall{text-align:center;justify-content:center}
${ON} ${R}[data-skin] .noise.opts{align-self:center;width:100%;max-width:100%;text-align:center;padding-left:0!important;padding-right:0!important}
${ON} ${R}[data-skin] .noise.opts>button{width:auto!important;margin-left:auto!important;margin-right:auto!important;justify-content:center!important}
${ON} ${R}[data-skin] .noise.opts .raw{margin-left:0!important;margin-right:0!important;text-align:center}
${ON} ${R}[data-skin] .choices{justify-content:center}
${ON} ${R}[data-skin] .choices .opt{text-align:center}`.trim();
}

// 各皮肤微光/点阵底色变量。
const S = (name) => `${ON} ${R}[data-skin="${name}"]`;
const COMM_SKIN_AMBIENT = Object.freeze({
    mermaid: `${S('mermaid')}{--amb-1:color-mix(in srgb,var(--igs-mm-iris-b,#92e4f8) 14%,transparent);--amb-2:color-mix(in srgb,var(--igs-mm-iris-a,#d8baf8) 12%,transparent);--pat-dot:color-mix(in srgb,var(--igs-mm-line,#dce8fc) 18%,transparent)}`,
    wuxia: `${S('wuxia')}{--amb-1:rgba(236,231,221,.07);--amb-2:rgba(168,56,42,.08);--pat-dot:rgba(236,231,221,.13)}`,
    adventure: `${S('adventure')}{--amb-1:rgba(191,164,108,.12);--amb-2:rgba(110,140,182,.09);--pat-dot:rgba(191,164,108,.18)}`,
    monitor: `${S('monitor')}{--amb-1:rgba(155,180,188,.08);--amb-2:rgba(179,32,42,.06);--pat-dot:rgba(180,196,200,.14)}`,
    scifi: `${S('scifi')}{--amb-1:rgba(120,232,255,.12);--amb-2:rgba(100,190,235,.08);--pat-dot:rgba(120,232,255,.18)}`,
    magic: `${S('magic')}{--amb-1:color-mix(in srgb,var(--igs-ma-metal,#cfd5f2) 13%,transparent);--amb-2:color-mix(in srgb,var(--igs-ma-hi,#f3f1ff) 9%,transparent);--pat-dot:color-mix(in srgb,var(--igs-ma-metal,#cfd5f2) 18%,transparent)}`,
    cafe: `${S('cafe')}{--amb-1:rgba(143,194,90,.12);--amb-2:rgba(196,170,142,.15);--pat-dot:rgba(236,227,216,.18)}`,
    kawaii: `${S('kawaii')}{--amb-1:rgba(212,100,142,.11);--amb-2:rgba(146,184,232,.18);--pat-dot:rgba(90,114,154,.18)}`,
    ward: `${S('ward')}{--amb-1:rgba(63,224,242,.08);--amb-2:rgba(143,165,172,.07);--pat-dot:rgba(160,185,192,.14)}`,
    folio: `${S('folio')}{--amb-1:rgba(118,163,238,.12);--amb-2:rgba(165,149,236,.09);--pat-dot:rgba(118,163,238,.16)}`,
    champagne: `${S('champagne')}{--amb-1:rgba(241,229,205,.09);--amb-2:rgba(207,216,236,.08);--pat-dot:rgba(241,229,205,.16)}`,
    'cute-pink': `${S('cute-pink')}{--amb-1:rgba(242,125,164,.14);--amb-2:rgba(86,196,182,.12);--pat-dot:rgba(242,134,172,.20)}`,
    wasteland: `${S('wasteland')}{--amb-1:rgba(227,174,47,.10);--amb-2:rgba(162,78,34,.11);--pat-dot:rgba(214,198,166,.16)}`,
    manga: `${S('manga')}{--amb-1:rgba(20,21,24,.06);--amb-2:rgba(20,21,24,.05);--pat-dot:rgba(20,21,24,.16)}`,
    'day-minimal': `${S('day-minimal')}{--amb-1:rgba(223,117,93,.08);--amb-2:rgba(156,181,142,.08);--pat-dot:rgba(31,34,40,.14)}`,
    'retro-jp': `${S('retro-jp')}{--amb-1:rgba(184,139,66,.12);--amb-2:rgba(156,44,35,.10);--pat-dot:rgba(184,139,66,.18)}`,
    'bread-diary': `${S('bread-diary')}{--amb-1:rgba(232,156,54,.16);--amb-2:rgba(198,63,56,.10);--pat-dot:rgba(164,102,50,.18)}`,
    qinglv: `${S('qinglv')}{--amb-1:rgba(60,130,112,.14);--amb-2:rgba(36,82,114,.12);--pat-dot:rgba(36,82,114,.16)}`,
});

// 各皮肤专属「顶部挂卡」实物媒介造型。
const COMM_SKIN_CORNER = Object.freeze({
    mermaid: `${S('mermaid')} .scene-card .sc-frame{padding:4px;background:color-mix(in srgb,var(--igs-mm-abyss,#040c1e) 82%,transparent);box-shadow:none}
${S('mermaid')} .scene-card .sc-frame::before{content:"";position:absolute;top:-7px;left:50%;width:15px;height:13px;margin-left:-7.5px;background:linear-gradient(135deg,#fff,var(--igs-mm-hi,#f8fbff) 36%,var(--igs-mm-iris-a,#d8baf8) 74%,var(--igs-mm-iris-b,#92e4f8));-webkit-mask:var(--cm-mm-shell) center/contain no-repeat;mask:var(--cm-mm-shell) center/contain no-repeat}
${S('mermaid')} .scene-card .sc-photo img{filter:saturate(.88) brightness(.94)}
${S('mermaid')} .scene-card .sc-wide-cap{color:var(--igs-mm-line,#dce8fc)}`,
    wuxia: `${S('wuxia')} .scene-card .sc-frame{padding:5px;background:#141312;box-shadow:0 8px 24px rgba(0,0,0,.55),inset 0 0 0 1px rgba(236,231,221,.22),inset 0 0 0 4px #141312,inset 0 0 0 5px rgba(236,231,221,.12)}
${S('wuxia')} .scene-card .sc-frame::after{content:"景";position:absolute;right:-4px;bottom:-4px;width:16px;height:16px;display:grid;place-items:center;background:#a8382a;color:#f5ece0;font-family:"IGS-MaShanZheng","LXGW WenKai",serif;font-size:10px;line-height:1;-webkit-mask:var(--wx-seal-v5) center/100% 100% no-repeat;mask:var(--wx-seal-v5) center/100% 100% no-repeat}
${S('wuxia')} .scene-card .sc-photo img{filter:saturate(.55) contrast(1.04)}
${S('wuxia')} .scene-card .sc-wide-cap{color:#cfc9bd}`,
    adventure: `${S('adventure')} .scene-card{transform:rotate(-1.8deg)}
${S('adventure')} .scene-card:hover{transform:rotate(-1.8deg) scale(1.03)}
${S('adventure')} .scene-card .sc-frame{padding:5px;background:#ebe4d4;box-shadow:0 10px 24px rgba(0,0,0,.48),inset 0 0 0 1px rgba(154,124,74,.55)}
${S('adventure')} .scene-card .sc-frame::after{content:"";position:absolute;right:5px;bottom:5px;width:13px;height:13px;background:var(--adv-seal-inner) center/100% 100% no-repeat}
${S('adventure')} .scene-card .sc-photo img{filter:sepia(.16) brightness(.95)}
${S('adventure')} .scene-card .sc-wide-cap{color:#4d3c2b}`,
    monitor: `${S('monitor')} .scene-card .sc-frame{padding:4px;background:#101417;border:1px solid rgba(180,194,189,.32);box-shadow:0 8px 22px rgba(0,0,0,.6)}
${S('monitor')} .scene-card .sc-badge{display:flex;align-items:center;gap:4px;position:absolute;top:6px;left:7px;z-index:2;font-family:var(--font-sys);font-size:8.5px;letter-spacing:.1em;color:#dfe5e8;background:rgba(8,10,12,.74);padding:1px 5px}
${S('monitor')} .scene-card .sc-badge::before{content:"";width:5px;height:5px;border-radius:50%;background:#d3303a}
${S('monitor')} .scene-card .sc-photo img{filter:saturate(.38) contrast(1.08) brightness(.88)}
${S('monitor')} .scene-card .sc-wide-cap{color:#98a8ae}`,
    scifi: `${S('scifi')} .scene-card .sc-frame{padding:4px;background:rgba(10,22,36,.86);box-shadow:inset 0 0 0 1px rgba(120,232,255,.38),0 8px 22px rgba(0,0,0,.5);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
${S('scifi')} .scene-card .sc-wide-cap{color:#9fefff}`,
    magic: `${S('magic')} .scene-fold{background:rgba(240,244,255,.07);color:var(--igs-ma-hi,#f3f1ff);border-radius:0;box-shadow:inset 0 1px 0 color-mix(in srgb,var(--igs-ma-metal,#cfd5f2) 32%,transparent),inset 0 -1px 0 color-mix(in srgb,var(--igs-ma-metal,#cfd5f2) 18%,transparent)}
${S('magic')} .scene-card .sc-frame{padding:4px;background:color-mix(in srgb,var(--igs-ma-veil,#1b1a44) 68%,#060714);box-shadow:0 8px 24px rgba(0,0,0,.52),inset 0 1px 0 color-mix(in srgb,var(--igs-ma-metal,#cfd5f2) 48%,transparent),inset 0 -1px 0 color-mix(in srgb,var(--igs-ma-metal,#cfd5f2) 26%,transparent)}
${S('magic')} .scene-card .sc-frame::before{content:"";position:absolute;top:-5px;left:50%;width:9px;height:9px;margin-left:-4.5px;background:var(--igs-ma-hi,#f3f1ff);-webkit-mask:var(--ma-spark) center/contain no-repeat;mask:var(--ma-spark) center/contain no-repeat;filter:drop-shadow(0 0 5px color-mix(in srgb,var(--igs-ma-hi,#f3f1ff) 80%,transparent))}
${S('magic')} .scene-card .sc-wide-cap{color:var(--igs-ma-metal,#cfd5f2)}`,
    cafe: `${S('cafe')} .scene-strip{border-bottom:1px solid var(--rule)}
${S('cafe')} .scene-card{transform:rotate(-2.2deg)}
${S('cafe')} .scene-card:hover{transform:rotate(-2.2deg) scale(1.03)}
${S('cafe')} .scene-card .sc-frame{padding:5px 5px 7px;background:#fffdf9;box-shadow:0 6px 16px rgba(70,54,42,.16),0 0 0 1px rgba(180,164,148,.28);border-radius:2px}
${S('cafe')} .scene-card .sc-tape{display:block;position:absolute;top:-6px;right:14px;width:40px;height:12px;transform:rotate(14deg);background:rgba(143,194,90,.46)}
${S('cafe')} .scene-card .sc-wide-cap{color:#6f605a}`,
    kawaii: `${S('kawaii')} .scene-card{transform:rotate(2deg)}
${S('kawaii')} .scene-card:hover{transform:rotate(2deg) scale(1.03)}
${S('kawaii')} .scene-card .sc-frame{padding:5px 5px 7px;background:#ffffff;border-radius:11px;box-shadow:0 7px 18px rgba(74,94,128,.2)}
${S('kawaii')} .scene-card .sc-tape{display:block;position:absolute;top:-6px;left:50%;width:38px;height:12px;transform:translateX(-50%) rotate(-4deg);border-radius:3px;background:repeating-linear-gradient(90deg,rgba(235,162,189,.58) 0 5px,rgba(255,255,255,.8) 5px 10px)}
${S('kawaii')} .scene-card .sc-photo{border-radius:7px}
${S('kawaii')} .scene-card .sc-wide-cap{color:#566d93}`,
    ward: `${S('ward')} .scene-strip::before{background:linear-gradient(90deg,transparent,rgba(228,233,233,.24))}
${S('ward')} .scene-strip::after{background:linear-gradient(270deg,transparent,rgba(228,233,233,.24))}
${S('ward')} .scene-loc{color:#e4e9e9}
${S('ward')} .scene-time{color:#93a5ac}
${S('ward')} .scene-fold{background:rgba(228,233,233,.11);color:#93a5ac}
${S('ward')} .scene-fold:hover{background:rgba(228,233,233,.2);color:#e4e9e9}
${S('ward')} .scene-strip.collapsed .scene-meta{background:rgba(228,233,233,.09)}
${S('ward')} .scroll{padding-top:10px!important}
${S('ward')} .scene-card{transform:rotate(1.2deg)}
${S('ward')} .scene-card .sc-frame{padding:4px 4px 6px;background:#e4e9e9;box-shadow:0 8px 20px rgba(0,0,0,.55),0 0 0 1px #93a5ac}
${S('ward')} .scene-card .sc-tape{display:block;position:absolute;top:-8px;left:14px;width:8px;height:18px;border:1.5px solid #9eb0b6;border-radius:4px;border-bottom-color:transparent}
${S('ward')} .scene-card .sc-photo img{filter:saturate(.44) contrast(1.05)}
${S('ward')} .scene-card .sc-wide-cap{color:#3e4a50}`,
    folio: `${S('folio')} .scene-card .sc-frame{padding:5px;background:var(--igs-fl-sheet-bar,rgba(235,232,227,.95));box-shadow:0 8px 22px rgba(14,20,34,.22),inset 0 0 0 1px var(--igs-fl-orn,rgba(54,58,72,.42))}
${S('folio')} .scene-card .sc-frame::before{content:"✦";position:absolute;top:-7px;left:50%;transform:translateX(-50%);font-size:9px;color:var(--igs-fl-accent,#3861ad);background:var(--igs-fl-sheet-bar,rgba(235,232,227,.95));padding:0 4px}
${S('folio')} .scene-card .sc-wide-cap{color:var(--igs-fl-ink2,#464e61)}`,
    champagne: `${S('champagne')} .scene-card .sc-frame{padding:4px;border-radius:3px;background:rgba(24,25,33,.78);box-shadow:0 8px 22px rgba(0,0,0,.4)}
${S('champagne')} .scene-card .sc-photo{border-radius:2px}
${S('champagne')} .scene-card .sc-wide-cap{color:#f1e5cd}`,
    'cute-pink': `${S('cute-pink')} .scene-card{transform:rotate(-1.6deg)}
${S('cute-pink')} .scene-card:hover{transform:rotate(-1.6deg) scale(1.03)}
${S('cute-pink')} .scene-card .sc-frame{padding:5px 5px 7px;background:#fffafc;border:1px solid rgba(242,166,194,.52);border-radius:12px;box-shadow:0 8px 20px rgba(132,54,88,.14)}
${S('cute-pink')} .scene-card .sc-photo{border-radius:7px}
${S('cute-pink')} .scene-card .sc-wide-cap{color:#7b5668}`,
    wasteland: `${S('wasteland')} .scene-card .sc-frame{padding:4px;background:#1b1a18;border:1px solid rgba(214,198,166,.32);clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px));box-shadow:0 8px 22px rgba(0,0,0,.55)}
${S('wasteland')} .scene-card .sc-photo img{filter:saturate(.78) contrast(1.06)}
${S('wasteland')} .scene-card .sc-wide-cap{color:#e3ae2f}`,
    manga: `${S('manga')} .scene-card .sc-frame{padding:4px;background:#fcfaf6;border:1.5px solid #141518;box-shadow:0 8px 20px rgba(14,16,20,.16)}
${S('manga')} .scene-card .sc-photo img{filter:contrast(1.08) saturate(.68)}
${S('manga')} .scene-card .sc-wide-cap{color:#141518}`,
    'day-minimal': `${S('day-minimal')} .scene-card .sc-frame{padding:4px;background:var(--card,#ffffff);border:1px solid var(--dm-rule,rgba(31,34,40,.16));box-shadow:0 8px 20px rgba(18,22,30,.12)}
${S('day-minimal')} .scene-card .sc-wide-cap{color:var(--sub,#6c7280)}`,
    'retro-jp': `${S('retro-jp')} .scene-card .sc-frame{padding:5px;background:var(--rj-sheet,#f4ebda);border:1.5px solid var(--rj-outer,rgba(44,30,24,.56));box-shadow:0 8px 22px rgba(24,14,10,.26)}
${S('retro-jp')} .scene-card .sc-photo img{filter:sepia(.10) contrast(1.02)}
${S('retro-jp')} .scene-card .sc-wide-cap{color:var(--sub,#6c584c)}`,
    'bread-diary': `${S('bread-diary')} .scene-card{transform:rotate(-2deg)}
${S('bread-diary')} .scene-card:hover{transform:rotate(-2deg) scale(1.03)}
${S('bread-diary')} .scene-card .sc-frame{padding:6px 6px 8px;background:#fcf2de;border:2.2px solid #4a2817;border-radius:14px;box-shadow:0 0 0 2.5px rgba(255,248,234,.85),0 8px 18px rgba(88,38,12,.18)}
${S('bread-diary')} .scene-card .sc-tape{display:block;position:absolute;top:-7px;right:16px;width:42px;height:13px;transform:rotate(12deg);background:linear-gradient(90deg,rgba(198,63,56,.52) 50%,transparent 50%) 0 0/8px 8px,linear-gradient(rgba(198,63,56,.52) 50%,transparent 50%) 0 0/8px 8px,#fff3dd;border-top:1.2px solid rgba(74,40,23,.5);border-bottom:1.2px solid rgba(74,40,23,.5)}
${S('bread-diary')} .scene-card .sc-photo{border-radius:9px}
${S('bread-diary')} .scene-card .sc-wide-cap{color:#6c412a}`,
    qinglv: `${S('qinglv')} .scene-card .sc-frame{padding:5px;border-radius:2px;background:var(--ql-sheet,#f7f2e5);box-shadow:0 8px 22px rgba(18,38,44,.22),inset 0 1px 0 var(--ql-line,rgba(36,82,114,.44)),inset 0 -1px 0 var(--ql-line,rgba(36,82,114,.44)),inset 0 0 0 3px transparent,inset 0 0 0 4px var(--ql-gold,rgba(194,156,88,.48))}
${S('qinglv')} .scene-card .sc-frame::after{content:"景";position:absolute;right:-3px;bottom:-3px;width:15px;height:15px;display:grid;place-items:center;border-radius:1.5px;background:var(--ql-seal,#b43a2a);color:#faf4e8;font-family:"Huiwen Mincho","LXGW Neo ZhiSong",serif;font-size:9px;line-height:1}
${S('qinglv')} .scene-card .sc-wide-cap{color:var(--sub,#526560)}`,
});

// 内嵌输入框与发送键：取各皮肤实色（输入底、输入字、发送底、发送字、圆角）。没列到的皮肤沿用 syncInputSkin 的变量。
const COMM_SKIN_INPUT = Object.freeze({
    magic: ['color-mix(in srgb,var(--igs-ma-veil,#1b1a44) 64%,#060712)', '#eef0fb', 'color-mix(in srgb,var(--igs-ma-veil,#1b1a44) 76%,#181a28)', 'var(--igs-ma-hi,#f3f1ff)', '0'],
    wuxia: ['#181715', '#ece7dd', '#ece7dd', '#1c1b19', '0'],
    mermaid: ['color-mix(in srgb,var(--igs-mm-abyss,#040c1e) 76%,var(--igs-mm-veil,#09193a))', 'var(--igs-mm-hi,#f8fbff)', 'var(--igs-mm-hi,#f8fbff)', 'var(--igs-mm-abyss,#040c1e)', '3px'],
    kawaii: ['#eef2f8', '#5d7398', '#d4648e', '#ffffff', '999px'],
    cafe: ['#f7f2eb', '#4a3a37', '#85af4d', '#ffffff', '999px'],
    adventure: ['#1b2534', '#ece2cc', '#c8a562', '#161f2b', '2px'],
    ward: ['#0f1518', '#8597a0', '#e4e9e9', '#101416', '0'],
    monitor: ['#171c20', '#cfd5d2', '#dfe3e0', '#101315', '0'],
    scifi: ['#14263a', '#e8fbff', '#c9f6ff', '#06222e', '3px'],
    folio: ['var(--igs-fl-fold-bg,rgba(27,32,42,.075))', 'var(--igs-fl-ink,#1b202a)', 'var(--igs-fl-accent,#3861ad)', 'var(--igs-fl-accent-ink,#ffffff)', '0'],
    champagne: ['rgba(28,29,36,.78)', '#f5f6f8', 'rgba(247,244,238,.94)', '#17181d', '3px'],
    'cute-pink': ['#fff5f8', '#543544', '#ef78a1', '#ffffff', '999px'],
    wasteland: ['#1e1d1b', '#ece3cf', '#e3ae2f', '#151413', '0'],
    manga: ['#f3f1ec', '#141518', '#141518', '#fcfaf6', '0'],
    'day-minimal': ['var(--card,#ffffff)', 'var(--ink,#1f2228)', 'var(--me-card,#252830)', 'var(--me-ink,#f7f5f0)', '0'],
    'retro-jp': ['var(--card,#faf4e8)', 'var(--ink,#2a1f1a)', 'var(--me-card,#221614)', 'var(--me-ink,#f8efe0)', '1px'],
    'bread-diary': ['#fcf2de', '#3a1d0f', '#c76224', '#fff5e1', '999px'],
    qinglv: ['var(--card,rgba(249,245,235,.94))', 'var(--ink,#1f2d2a)', 'var(--btn-on,#245272)', 'var(--btn-on-ink,#faf5e9)', '2px'],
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

// 我方卡（未自带 v5 专属 .card.me 的几套皮肤在这里补色）。
const ME = (name) => `${ON} ${R}[data-skin="${name}"]`;
const COMM_SKIN_ME = Object.freeze({
    kawaii: `${ME('kawaii')} .card.me:not(.busy){background-color:#d9d3ec;color:#463a7a}`,
    ward: `${ME('ward')} .list>.card.me{color:#1d3a5e}
${ME('ward')} .list>.card.me::before{content:"回"!important}`,
});

// 皮肤专属：text（场景 / 忙碌 / 时间 / 杂音文案）与 mount(元素) → 卸载函数（只有部分皮肤有）。
export function commSkinHooks(name) {
    return (COMM_SKIN_HOOKS && COMM_SKIN_HOOKS[name]) || {};
}
