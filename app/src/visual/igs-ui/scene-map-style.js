import { IGS_UI_NIGHT_RGB } from '../../styles/ui-material.js';

// 近景地图样式：融合原版 Galgame 霜夜鎏金材质与「四方世界」左上时辰地名铭牌、在场人物名牌列、右下比例尺指北针与制图字效。
export const SCENE_MAP_STYLE_TEXT = `
#igs-map-panel .igs-map-tools .igs-map-scene-entry{
    display:inline-flex;align-items:center;gap:5px;
    width:auto;min-width:68px;padding:0 12px;border-left:1px solid rgba(255,255,255,.14);border-radius:0 calc(var(--igs-rp-radius-m) - 2px) calc(var(--igs-rp-radius-m) - 2px) 0;
    background:rgba(242,212,155,.11);color:var(--igs-rp-warm,#f2d49b);font-size:13px;font-weight:600;letter-spacing:.08em;white-space:nowrap;
}
#igs-map-panel .igs-map-tools .igs-map-scene-entry svg{width:15px;height:15px;flex:none;}
#igs-map-panel .igs-map-tools .igs-map-scene-entry:hover{color:#fff3d6;background:rgba(242,212,155,.22);}
#igs-map-panel .igs-map-tools .igs-scene-mode-pill{
    width:auto;min-width:66px;padding:0 10px;border-left:1px solid rgba(255,255,255,.12);
    font-size:12px;font-weight:600;letter-spacing:.06em;color:var(--igs-rp-text-soft,#cfc9bc);white-space:nowrap;
}
#igs-map-panel .igs-map-tools .igs-scene-mode-pill[data-scribe-mode="auto"]{color:var(--igs-rp-warm,#f2d49b);}
#igs-map-panel .igs-map-tools .igs-scene-mode-pill:hover{color:#fff;background:rgba(255,255,255,.08);}
#igs-map-panel .igs-map-tools button:disabled{opacity:.48;cursor:wait;}
#igs-map-panel .igs-rp-page.igs-scene-page{
    position:relative;width:100%;height:100%;min-height:0;overflow:hidden;box-sizing:border-box;
    background:var(--scene-canvas-bg,#0b0d10);color:var(--igs-rp-text,#eceae6);
}
#igs-map-panel .igs-scene-main{position:absolute;inset:0;z-index:1;}
#igs-map-panel .igs-scene-viewport{
    position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;
    background:var(--scene-canvas-bg,#0b0d10);user-select:none;-webkit-user-select:none;
}
#igs-map-panel .igs-scene-viewport.is-dragging,#igs-map-panel .igs-scene-viewport:active{cursor:grabbing;}
#igs-map-panel .igs-scene-viewport::after{
    content:"";position:absolute;inset:0;z-index:2;pointer-events:none;
    background:radial-gradient(ellipse 88% 82% at 52% 50%,transparent 65%,rgba(8,10,15,.22) 100%);
}
#igs-map-panel .igs-scene-viewport:focus-visible{outline:2px solid var(--igs-rp-warm,#f2d49b);outline-offset:-3px;}
#igs-map-panel .igs-scene-sheet{
    position:absolute;top:0;left:0;transform-origin:0 0;will-change:transform;pointer-events:none;isolation:isolate;
}
#igs-map-panel .igs-scene-canvas,#igs-map-panel .igs-scene-leaders,#igs-map-panel .igs-scene-markers{
    position:absolute;inset:0;width:100%;height:100%;display:block;
}
#igs-map-panel .igs-scene-leaders{overflow:visible;pointer-events:none;}
#igs-map-panel .igs-scene-canvas[hidden],#igs-map-panel .igs-scene-mark[hidden],#igs-map-panel .igs-scene-leader[hidden],#igs-map-panel .igs-scene-hidden,[data-scene-hidden="true"]{display:none!important;}

/* ── 四方世界式图面制图字效（无黑底胶囊，房间名直接以舆图描边衬线字落于地面） ── */
#igs-map-panel .igs-scene-mark{
    position:absolute;display:flex;flex-direction:column;align-items:center;
    transform:translate(-50%,-50%) scale(var(--scene-inv-scale,1));transform-origin:50% 50%;
    text-align:center;pointer-events:none;z-index:2;
}
#igs-map-panel .igs-scene-mark-landmarks.is-area .igs-scene-mark-text{
    padding:1px 4px;background:transparent;
    color:var(--scene-label-ink,#261b14);
    font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:13px;font-weight:700;line-height:1.25;letter-spacing:.16em;white-space:nowrap;
    text-shadow:
        0 0 3px var(--scene-label-halo,rgba(246,241,230,.96)),
        0 0 6px var(--scene-label-halo,rgba(246,241,230,.92)),
        -1px -1px 0 var(--scene-label-halo,rgba(246,241,230,.9)),
        1px -1px 0 var(--scene-label-halo,rgba(246,241,230,.9)),
        -1px 1px 0 var(--scene-label-halo,rgba(246,241,230,.9)),
        1px 1px 0 var(--scene-label-halo,rgba(246,241,230,.9));
}
#igs-map-panel .igs-scene-mark-landmarks.is-point .igs-scene-mark-text{
    display:inline-flex;align-items:center;gap:4px;padding:1.5px 6.5px;border-radius:2px;
    background:var(--scene-note-bg,rgba(248,244,234,.92));
    border:1px solid var(--scene-note-border,rgba(160,136,96,.45));
    color:var(--scene-note-ink,#261b14);
    font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:10.5px;font-weight:600;line-height:1.28;letter-spacing:.08em;white-space:nowrap;
    box-shadow:0 1.5px 5px rgba(0,0,0,.18);
}
#igs-map-panel .igs-scene-mark-landmarks.is-point .igs-scene-mark-text::before{
    content:"";width:4.5px;height:4.5px;transform:rotate(45deg);
    background:var(--scene-accent,#c9a25a);flex:none;
}
#igs-map-panel .igs-scene-mark-notes{z-index:3;}
#igs-map-panel .igs-scene-mark-notes .igs-scene-mark-text{
    max-width:172px;padding:3px 8px;border-radius:2px;
    border:1px solid var(--scene-note-border,#a84232);
    border-left-width:2.5px;
    background:var(--scene-note-bg,rgba(250,244,232,.93));
    color:var(--scene-note-ink,#682c22);
    font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:11px;font-weight:600;line-height:1.38;letter-spacing:.05em;
    box-shadow:0 2px 8px rgba(0,0,0,.18);
}

/* ── 地图棋子（四方世界式鎏金圆章 + 底部编号牌 + 纸签姓名） ── */
#igs-map-panel .igs-scene-mark-actors{
    gap:3px;z-index:4;pointer-events:auto;cursor:pointer;
    padding:0;border:0;background:transparent;appearance:none;-webkit-appearance:none;box-shadow:none;
    transform:translate(-50%,-56%) scale(var(--scene-inv-scale,1));transform-origin:50% 56%;
    transition:transform .16s ease,filter .16s ease;
}
#igs-map-panel .igs-scene-mark-actors:hover{filter:brightness(1.08);}
#igs-map-panel .igs-scene-token-disc{
    position:relative;display:inline-grid;place-items:center;
}
#igs-map-panel .igs-scene-portrait{
    position:relative;display:grid;place-items:center;width:36px;height:36px;box-sizing:border-box;
    border:2px solid #d5b26e;border-radius:50%;
    background:radial-gradient(circle at 35% 30%,#343a46,#1b1f28);
    color:#efe6d1;
    box-shadow:0 0 0 1.2px #231a12,0 4px 10px rgba(0,0,0,.44);
    font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:14px;font-weight:700;overflow:hidden;
}
#igs-map-panel .igs-scene-portrait img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 16%;}
#igs-map-panel .igs-scene-token-dir{
    position:absolute;width:0;height:0;pointer-events:none;z-index:3;
    filter:drop-shadow(0 1px 1.5px rgba(18,12,8,.85));
}
#igs-map-panel .igs-scene-token-dir[data-dir="n"]{
    top:-5px;left:50%;margin-left:-4px;
    border-left:4px solid transparent;border-right:4px solid transparent;border-bottom:5px solid #e7c67d;
}
#igs-map-panel .igs-scene-token-dir[data-dir="s"]{
    bottom:-5px;left:50%;margin-left:-4px;
    border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid #e7c67d;
}
#igs-map-panel .igs-scene-token-dir[data-dir="e"]{
    right:-5px;top:50%;margin-top:-4px;
    border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:5px solid #e7c67d;
}
#igs-map-panel .igs-scene-token-dir[data-dir="w"]{
    left:-5px;top:50%;margin-top:-4px;
    border-top:4px solid transparent;border-bottom:4px solid transparent;border-right:5px solid #e7c67d;
}
#igs-map-panel .igs-scene-mark-actors.is-foe .igs-scene-token-dir[data-dir="n"]{border-bottom-color:#e0644e;}
#igs-map-panel .igs-scene-mark-actors.is-foe .igs-scene-token-dir[data-dir="s"]{border-top-color:#e0644e;}
#igs-map-panel .igs-scene-mark-actors.is-foe .igs-scene-token-dir[data-dir="e"]{border-left-color:#e0644e;}
#igs-map-panel .igs-scene-mark-actors.is-foe .igs-scene-token-dir[data-dir="w"]{border-right-color:#e0644e;}
#igs-map-panel .igs-scene-token-num{
    margin-top:-9px;z-index:4;padding:0 4.5px;border-radius:2px;
    background:#171920;border:1px solid #c9a25a;color:#efe6d1;
    font-size:9.5px;font-weight:600;line-height:1.3;letter-spacing:.04em;white-space:nowrap;
    box-shadow:0 1px 3px rgba(0,0,0,.45);
}
#igs-map-panel .igs-scene-mark-actors.is-foe .igs-scene-portrait{border-color:#d45842;}
#igs-map-panel .igs-scene-mark-actors.is-foe .igs-scene-token-num{border-color:#d45842;color:#fecaca;}
#igs-map-panel .igs-scene-mark-actors.is-hero .igs-scene-portrait{
    border:2px solid #f2d49b;
    background:radial-gradient(circle at 36% 30%,#fff7e2,#e4c483 58%,#9e7939);
    color:#261b14;
}
#igs-map-panel .igs-scene-mark-actors.is-hero::before{
    content:"";position:absolute;top:18px;left:50%;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;
    background:rgba(242,212,155,.34);animation:igs-map-pulse 2.6s ease-out infinite;pointer-events:none;z-index:-1;
}
#igs-map-panel .igs-scene-mark-actors.is-focused .igs-scene-portrait{
    box-shadow:0 0 0 3px #f2d49b,0 5px 14px rgba(0,0,0,.52);
}
#igs-map-panel .igs-scene-mark-actors .igs-scene-mark-text{
    padding:1.5px 7px;border-radius:2px;
    background:rgba(245,239,226,.95);border:1px solid rgba(58,42,26,.55);
    color:#261b14;font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:11px;font-weight:700;line-height:1.28;letter-spacing:.05em;white-space:nowrap;
    box-shadow:0 2px 6px rgba(0,0,0,.25);
}
#igs-map-panel .igs-scene-mark-actors.is-foe .igs-scene-mark-text{
    background:rgba(252,238,236,.95);border-color:rgba(178,48,40,.72);color:#7f1d1d;
}
#igs-map-panel .igs-scene-mark-actors.is-hero .igs-scene-mark-text{
    background:linear-gradient(180deg,#f7dfb0,#dfba74);border-color:#5c411c;color:#1f160d;
}

/* ── 左上角四方世界风格信息 HUD（时辰天象盘 + 所在之地乌木铭牌 + 在场人物名牌列） ── */
#igs-map-panel .igs-scene-hud{
    position:absolute;top:58px;left:16px;z-index:3;display:flex;flex-direction:column;align-items:flex-start;gap:10px;
    max-width:min(320px,calc(100% - 32px));pointer-events:none;
}
#igs-map-panel .igs-scene-plaque-wrap{
    display:flex;align-items:center;pointer-events:auto;
    filter:drop-shadow(0 6px 16px rgba(4,6,12,.45));
}
#igs-map-panel .igs-scene-dial{
    position:relative;z-index:2;flex:none;width:50px;height:50px;
}
#igs-map-panel .igs-scene-dial-svg{display:block;width:100%;height:100%;}
#igs-map-panel .igs-scene-plaque{
    position:relative;z-index:1;margin-left:-18px;padding:8px 16px 8px 26px;min-width:176px;max-width:282px;
    border-radius:3px 6px 6px 3px;
    background:linear-gradient(180deg,rgba(26,28,35,.93),rgba(16,18,24,.96));
    border:1px solid rgba(205,172,108,.48);
    box-shadow:inset 0 0 0 1px rgba(255,244,218,.06);
    -webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);
}
#igs-map-panel .igs-scene-plaque::after{
    content:"";position:absolute;right:6px;top:50%;width:3.5px;height:3.5px;margin-top:-1.75px;border-radius:50%;
    background:#c9a25a;opacity:.75;
}
#igs-map-panel .igs-scene-plaque-meta{
    display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0;
    color:#c9bb9c;font-size:11px;font-weight:500;line-height:1.25;letter-spacing:.08em;
}
#igs-map-panel .igs-scene-plaque-meta i{font-style:normal;opacity:.55;}
#igs-map-panel .igs-scene-plaque-head{display:flex;align-items:center;gap:8px;margin-top:3px;}
#igs-map-panel .igs-scene-plaque-title{
    margin:0;color:#f3ead6;font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:17.5px;font-weight:700;line-height:1.22;letter-spacing:.1em;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    text-shadow:0 1px 2px rgba(0,0,0,.65);
}
#igs-map-panel .igs-scene-plaque-desc{
    margin:4px 0 0;color:rgba(222,214,198,.76);font-size:11.5px;line-height:1.38;letter-spacing:.03em;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
#igs-map-panel .igs-scene-travel-pill{
    flex:none;padding:2px 8px;border:1px solid rgba(242,212,155,.55);border-radius:3px;
    background:rgba(242,212,155,.15);color:#f5dca6;font-size:11px;font-weight:600;letter-spacing:.08em;cursor:pointer;
}
#igs-map-panel .igs-scene-travel-pill:hover{background:rgba(242,212,155,.28);}

/* ── 在场人物名牌列（桌面竖排乌木镶金名牌，手机横排圆章轨） ── */
#igs-map-panel .igs-scene-roster{
    list-style:none;margin:0 0 0 5px;padding:0;display:flex;flex-direction:column;gap:6px;pointer-events:auto;
    max-height:calc(100vh - 230px);overflow-y:auto;scrollbar-width:none;
}
#igs-map-panel .igs-scene-roster::-webkit-scrollbar{display:none;}
#igs-map-panel .igs-scene-cast-item{margin:0;padding:0;}
#igs-map-panel .igs-scene-cast-btn{
    display:flex;align-items:center;padding:0;border:0;background:transparent;cursor:pointer;text-align:left;
    filter:drop-shadow(0 3px 8px rgba(4,6,12,.4));transition:transform .15s ease,filter .15s ease;
}
#igs-map-panel .igs-scene-cast-btn:hover{transform:translateX(2px);filter:drop-shadow(0 4px 10px rgba(4,6,12,.5)) brightness(1.06);}
#igs-map-panel .igs-scene-coin{
    position:relative;z-index:2;flex:none;width:36px;height:36px;border-radius:50%;padding:2px;box-sizing:border-box;
    background:linear-gradient(145deg,#e5c47f,#9e7939);
    box-shadow:0 0 0 1px rgba(24,18,12,.85);
}
#igs-map-panel .igs-scene-coin-face{
    position:relative;display:grid;place-items:center;width:100%;height:100%;border-radius:50%;overflow:hidden;
    background:#232733;color:#efe6d1;font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;font-size:13.5px;font-weight:700;
}
#igs-map-panel .igs-scene-coin-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 16%;}
#igs-map-panel .igs-scene-coin-mono{font-weight:700;}
#igs-map-panel .igs-scene-cast-tab{
    position:relative;z-index:1;display:flex;align-items:center;gap:7px;min-width:158px;height:29px;
    margin-left:-12px;padding:0 9px 0 19px;box-sizing:border-box;border-radius:0 4px 4px 0;
    background:linear-gradient(180deg,rgba(28,30,38,.92),rgba(17,19,25,.95));
    border:1px solid rgba(196,162,98,.42);
}
#igs-map-panel .igs-scene-cast-btn[aria-pressed="true"] .igs-scene-cast-tab{
    border-color:#f2d49b;box-shadow:inset 0 0 0 1px rgba(242,212,155,.45);
}
#igs-map-panel .igs-scene-cast-num{
    flex:none;min-width:15px;color:#cdb27a;font-size:11.5px;font-weight:600;text-align:center;
}
#igs-map-panel .igs-scene-cast-name{
    color:#efe6d1;font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:12.5px;font-weight:600;letter-spacing:.06em;white-space:nowrap;
}
#igs-map-panel .igs-scene-cast-role{
    margin-left:auto;padding:1.5px 5.5px;border-radius:2px;
    background:rgba(201,162,90,.16);border:1px solid rgba(201,162,90,.36);
    color:#e5cda0;font-size:10px;font-weight:600;letter-spacing:.06em;white-space:nowrap;
}
#igs-map-panel .igs-scene-cast-item.is-foe .igs-scene-coin{background:linear-gradient(145deg,#e06c56,#8f2d1e);}
#igs-map-panel .igs-scene-cast-item.is-foe .igs-scene-cast-role{background:rgba(190,56,42,.24);border-color:rgba(220,92,76,.5);color:#fecaca;}
#igs-map-panel .igs-scene-cast-item.is-hero .igs-scene-coin-face{
    background:radial-gradient(circle at 35% 30%,#fff9eb,#e3c78d);color:#261b14;
}
#igs-map-panel .igs-scene-cast-item.is-hero .igs-scene-cast-tab{
    background:linear-gradient(180deg,rgba(242,233,212,.95),rgba(221,206,176,.95));
    border-color:rgba(138,108,58,.65);
}
#igs-map-panel .igs-scene-cast-item.is-hero .igs-scene-cast-num{color:#7c5b2b;}
#igs-map-panel .igs-scene-cast-item.is-hero .igs-scene-cast-name{color:#261b14;}
#igs-map-panel .igs-scene-cast-item.is-hero .igs-scene-cast-role{
    background:rgba(124,91,43,.16);border-color:rgba(124,91,43,.4);color:#4a3518;
}

/* ── 右下角比例尺、指北针与轻量图层签 ── */
#igs-map-panel .igs-scene-foot{
    position:absolute;right:16px;bottom:14px;z-index:3;display:flex;flex-direction:column;align-items:flex-end;gap:6px;
}
#igs-map-panel .igs-scene-foot-bar{
    display:inline-flex;align-items:center;gap:10px;padding:6px 12px;border-radius:6px;
    background:rgba(${IGS_UI_NIGHT_RGB},.88);
    border:1px solid rgba(205,172,108,.34);
    -webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);
    box-shadow:0 4px 14px rgba(0,0,0,.34);
}
#igs-map-panel .igs-scene-scale-box{display:inline-flex;align-items:center;gap:6px;color:#e4dac4;}
#igs-map-panel .igs-scene-compass{width:19px;height:19px;flex:none;color:#d6ccb8;}
#igs-map-panel .igs-scene-north{font-size:11px;font-weight:600;color:var(--igs-rp-warm,#f2d49b);}
#igs-map-panel .igs-scene-scale-rule{
    display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;width:52px;height:5px;
    border:1px solid rgba(236,226,204,.75);border-radius:1px;overflow:hidden;
}
#igs-map-panel .igs-scene-scale-rule i:nth-child(odd){background:rgba(236,226,204,.88);}
#igs-map-panel .igs-scene-scale-rule i:nth-child(even){background:rgba(20,22,28,.9);}
#igs-map-panel .igs-scene-scale-val{min-width:34px;font-size:11px;font-weight:600;color:#efe6d1;letter-spacing:.04em;}
#igs-map-panel .igs-scene-foot-sep{width:1px;height:15px;background:rgba(255,255,255,.14);}
#igs-map-panel .igs-scene-layer-row{display:inline-flex;align-items:center;gap:4px;}
#igs-map-panel .igs-scene-layer-chip{
    padding:2.5px 8px;border:1px solid rgba(255,255,255,.12);border-radius:4px;
    background:rgba(255,255,255,.04);color:var(--igs-rp-text-soft,#b8b5ae);
    font-size:11.5px;font-weight:500;letter-spacing:.04em;cursor:pointer;transition:all .14s ease;
}
#igs-map-panel .igs-scene-layer-chip:hover{color:#fff;background:rgba(255,255,255,.1);}
#igs-map-panel .igs-scene-layer-chip[aria-pressed="true"]{
    border-color:rgba(242,212,155,.55);background:rgba(242,212,155,.16);color:#f6dfb0;
}
#igs-map-panel .igs-scene-layer-chip.is-floor{
    font-weight:600;color:#d8ccb2;border-color:rgba(205,172,108,.28);
}
#igs-map-panel .igs-scene-layer-chip.is-floor[aria-pressed="true"]{
    border-color:#e9c882;background:rgba(233,200,130,.24);color:#fff6df;
}

/* 移动端右侧竖排缩放按钮组 */
#igs-map-panel .igs-scene-mobile-zoom{display:none;}

/* ── 移动端窄屏适配（顶部紧凑铭牌 + 横向圆章列 + 底部四方世界式轻提示条） ── */
#igs-map-panel.igs-rp-narrow .igs-rp-head{grid-template-columns:auto minmax(0,1fr) auto;}
#igs-map-panel.igs-rp-narrow .igs-rp-head .igs-rp-title{justify-self:start;padding-left:4px;font-size:15.5px;letter-spacing:.12em;}
#igs-map-panel.igs-rp-narrow .igs-scene-hide-narrow{display:none;}
#igs-map-panel.igs-rp-narrow .igs-map-tools .igs-map-scene-entry{min-width:0;padding:0 9px;font-size:12px;}

#igs-map-panel.igs-rp-narrow .igs-scene-hud{
    top:52px;left:10px;right:10px;max-width:none;gap:7px;
}
#igs-map-panel.igs-rp-narrow .igs-scene-dial{width:40px;height:40px;}
#igs-map-panel.igs-rp-narrow .igs-scene-plaque{
    min-width:0;max-width:calc(100vw - 56px);padding:6px 13px 6px 22px;margin-left:-14px;
}
#igs-map-panel.igs-rp-narrow .igs-scene-plaque-title{font-size:15.5px;}
#igs-map-panel.igs-rp-narrow .igs-scene-plaque-meta{font-size:10.5px;}
#igs-map-panel.igs-rp-narrow .igs-scene-roster.is-rail{
    flex-direction:row;flex-wrap:wrap;gap:5px;margin-left:2px;max-height:none;overflow:visible;
}
#igs-map-panel.igs-rp-narrow .igs-scene-roster.is-rail .igs-scene-coin{width:30px;height:30px;}
#igs-map-panel.igs-rp-narrow .igs-scene-roster.is-rail .igs-scene-coin-face{font-size:12px;}
#igs-map-panel.igs-rp-narrow .igs-scene-roster.is-rail .igs-scene-cast-tab{
    min-width:0;height:25px;margin-left:-9px;padding:0 7px 0 14px;gap:4px;
}
#igs-map-panel.igs-rp-narrow .igs-scene-roster.is-rail .igs-scene-cast-name{font-size:11.5px;}
#igs-map-panel.igs-rp-narrow .igs-scene-roster.is-rail .igs-scene-cast-role{display:none;}

#igs-map-panel.igs-rp-narrow .igs-scene-mobile-zoom{
    position:absolute;right:11px;bottom:108px;z-index:3;display:flex;flex-direction:column;gap:6px;
}
#igs-map-panel.igs-rp-narrow .igs-scene-mobile-zoom button{
    display:grid;place-items:center;width:35px;height:35px;padding:0;border:0;border-radius:50%;
    background:rgba(${IGS_UI_NIGHT_RGB},.86);color:var(--igs-rp-text-soft);
    -webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);
    box-shadow:0 4px 12px rgba(0,0,0,.35),inset 0 0 0 1px rgba(205,172,108,.3);
}
#igs-map-panel.igs-rp-narrow .igs-scene-mobile-zoom button:active{transform:scale(.94);}
#igs-map-panel.igs-rp-narrow .igs-scene-mobile-zoom svg{width:16px;height:16px;stroke-width:1.7;}

#igs-map-panel.igs-rp-narrow .igs-scene-foot{
    left:10px;right:10px;bottom:max(10px,env(safe-area-inset-bottom,0px));align-items:stretch;
}
#igs-map-panel.igs-rp-narrow .igs-scene-foot-bar.is-mobile{
    display:flex;justify-content:space-between;width:100%;box-sizing:border-box;padding:7px 11px;gap:8px;
}
#igs-map-panel.igs-rp-narrow .igs-scene-foot-hint{
    flex:1;text-align:center;color:rgba(230,222,205,.72);font-size:11px;letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
#igs-map-panel.igs-rp-narrow .igs-scene-layer-toggle{
    flex:none;padding:3px 10px;border:1px solid rgba(205,172,108,.48);border-radius:4px;
    background:rgba(242,212,155,.14);color:#f2d49b;font-size:11.5px;font-weight:600;letter-spacing:.08em;
}
#igs-map-panel.igs-rp-narrow .igs-scene-mobile-layers{
    align-self:flex-end;display:flex;flex-wrap:wrap;gap:5px;padding:7px 9px;border-radius:6px;
    background:rgba(${IGS_UI_NIGHT_RGB},.94);border:1px solid rgba(205,172,108,.36);box-shadow:0 6px 16px rgba(0,0,0,.4);
}
#igs-map-panel.igs-rp-narrow .igs-scene-mark-notes .igs-scene-mark-text{max-width:144px;font-size:10.5px;padding:2.5px 6.5px;}
#igs-map-panel.igs-rp-narrow .igs-scene-portrait{width:32px;height:32px;font-size:13px;}
`;
