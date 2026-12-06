import { IGS_UI_ELEVATION, IGS_UI_NIGHT_RGB } from '../../styles/ui-material.js';

export const MAP_PANEL_STYLE_TEXT = `
#igs-status-hud .igs-hud-toggle{z-index:0;}
#igs-status-hud .igs-hud-identity{display:contents;}
#igs-status-hud .igs-hud-avatar-frame{position:relative;grid-column:1;grid-row:1;align-self:center;width:calc(46px * var(--igs-hud-scale,1));height:calc(46px * var(--igs-hud-scale,1));}
#igs-status-hud .igs-hud-entry-anchor{position:relative;top:1.2px;z-index:1;grid-column:2;grid-row:1;align-self:center;justify-self:start;display:flex;align-items:center;gap:calc(3px * var(--igs-hud-scale,1));max-width:100%;min-width:0;pointer-events:none;}
#igs-status-hud.igs-hud-no-avatar .igs-hud-entry-anchor{grid-column:1 / 3;}
#igs-status-hud .igs-hud-emotion{flex:none;}
#igs-status-hud .igs-hud-metrics{grid-column:1 / 3;grid-row:2;display:grid;grid-template-columns:max-content minmax(0,1fr) auto;align-items:center;justify-content:normal;align-self:auto;gap:calc(4px * var(--igs-hud-scale,1)) calc(5px * var(--igs-hud-scale,1));margin-top:calc(7px * var(--igs-hud-scale,1));}
#igs-status-hud .igs-hud-hero + .igs-hud-metrics{grid-row:3;}
#igs-status-hud .igs-hud-metric{display:contents;}
#igs-status-hud.igs-hud-no-metrics .igs-hud-metrics{display:none;}
#igs-status-hud .igs-hud-avatar-empty{box-sizing:border-box;padding:calc(9px * var(--igs-hud-scale,1));background:rgba(255,255,255,.16);color:rgba(255,255,255,.62);}
#igs-status-hud .igs-hud-overflow{grid-column:3;grid-row:2;}
#igs-status-hud .igs-hud-entry-arrow{position:relative;display:grid;place-items:center;flex:none;width:14px;height:20px;margin-left:calc(-2px * var(--igs-hud-scale,1));padding:0;border:0;background:transparent;color:rgba(232,230,226,.7);cursor:pointer;pointer-events:auto;}
#igs-status-hud .igs-hud-entry-arrow::after{content:"";position:absolute;inset:-6px -8px;}
#igs-status-hud .igs-hud-entry-arrow svg{width:12px;height:12px;transition:transform .15s ease;}
#igs-status-hud .igs-hud-entry-arrow[aria-expanded="true"] svg{transform:rotate(-90deg);}
#igs-status-hud .igs-hud-location-icon{display:flex;flex:0 0 auto;width:calc(16px * var(--igs-hud-scale,1));height:calc(16px * var(--igs-hud-scale,1));color:rgba(255,255,255,.48);pointer-events:none;}
#igs-status-hud .igs-hud-location-icon svg{display:block;width:100%;height:100%;}
#igs-status-hud .igs-hud-entry-menu{position:relative;z-index:3;display:flex;flex-direction:row;align-items:center;gap:1px;margin-left:calc(2px * var(--igs-hud-scale,1));padding-left:calc(4px * var(--igs-hud-scale,1));border-left:1px solid rgba(255,255,255,.2);pointer-events:none;}
#igs-status-hud .igs-hud-entry-menu[hidden]{display:none;}
#igs-status-hud .igs-hud-entry-item{display:flex;align-items:center;gap:3px;min-width:0;padding:3px;border:0;background:transparent;color:rgba(232,230,226,.58);font-size:13px;white-space:nowrap;cursor:pointer;pointer-events:auto;}
#igs-status-hud .igs-hud-entry-item:hover{color:#fff;}
#igs-status-hud .igs-hud-entry-item svg{width:12.4px;height:12.4px;flex:none;}
#igs-status-hud .igs-hud-entry-arrow:focus-visible,#igs-status-hud .igs-hud-entry-item:focus-visible{outline:2px solid #f4e3ad;outline-offset:1px;}
#igs-status-hud.igs-hud-suppressed .igs-hud-toggle,#igs-status-hud.igs-hud-suppressed .igs-hud-entry-anchor{pointer-events:none;visibility:hidden;}
@media (pointer:coarse){#igs-status-hud .igs-hud-entry-arrow::after{inset:-12px -14px;}}
#igs-status-hud .igs-hud-entry-item svg path,#igs-status-hud .igs-hud-entry-item svg rect,#igs-status-hud .igs-hud-entry-item svg circle,#igs-status-hud .igs-hud-location-icon svg path,#igs-status-hud .igs-hud-location-icon svg circle{stroke-width:1.8;}

#igs-map-panel{--igs-map-chrome:rgba(${IGS_UI_NIGHT_RGB},.84);--igs-map-chrome-hover:rgba(${IGS_UI_NIGHT_RGB},.94);}
#igs-map-panel{position:absolute;inset:0;z-index:11;display:block;padding:0;box-sizing:border-box;pointer-events:auto;background:#181410;color:var(--igs-rp-text,#eceae6);}
#igs-map-panel[data-atlas-scheme="dark"]{background:#090f1a;}
#igs-map-panel .igs-map-window{position:relative;width:100%;height:100%;min-height:0;overflow:hidden;box-sizing:border-box;background:transparent;border:0;border-radius:0;box-shadow:none;}
#igs-map-panel .igs-map-window.is-atlas-mode{background:radial-gradient(circle at 50% 50%,#282119,#15110d);}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-window.is-atlas-mode{background:radial-gradient(circle at 50% 50%,#101c2e,#070d17);}
#igs-map-panel button{color:inherit;cursor:pointer;font-family:inherit;}
#igs-map-panel .igs-rp-head{position:absolute!important;top:0;left:0;right:0;z-index:5;background:linear-gradient(180deg,rgba(12,11,10,.56) 0%,rgba(12,11,10,.18) 62%,rgba(12,11,10,0) 100%);pointer-events:none;}
#igs-map-panel .igs-rp-head>*{pointer-events:auto;}
#igs-map-panel .igs-rp-body.igs-map-body{position:relative;display:block;height:100%;overflow:hidden;}
#igs-map-panel .igs-map-main{position:absolute;inset:0;z-index:1;}

/* ── 底图来源弹窗菜单（手绘生长舆图 + 平面矢量图 + 自定义上传世界大图） ── */
#igs-map-panel .igs-map-source{display:flex;flex-direction:column;gap:8px;padding:8px 10px;border-radius:6px;background:rgba(${IGS_UI_NIGHT_RGB},.94);border:1px solid rgba(205,172,108,.42);-webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);box-shadow:0 8px 24px rgba(0,0,0,.48);}
#igs-map-panel .igs-map-source-switch{display:flex;gap:3px;padding:2px;border-radius:5px;background:rgba(255,255,255,.06);}
#igs-map-panel .igs-map-source-switch button{flex:1;min-height:30px;padding:5px 12px;border:0;border-radius:4px;background:transparent;color:var(--igs-rp-text-soft);font-size:12px;font-weight:500;letter-spacing:.06em;white-space:nowrap;transition:background .16s ease,color .16s ease;}
#igs-map-panel .igs-map-source-switch button:hover{color:var(--igs-rp-text);}
#igs-map-panel .igs-map-source-switch button[aria-pressed="true"]{background:var(--igs-rp-warm,#f2d49b);color:#1b1610;font-weight:700;}
#igs-map-panel .igs-map-source-sub{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 2px;}
#igs-map-panel .igs-map-source-state{color:#d5c9b1;font-size:11.5px;letter-spacing:.05em;white-space:nowrap;}
#igs-map-panel .igs-map-source-chip{display:inline-flex;align-items:center;gap:4px;min-height:26px;padding:3px 10px;border:1px solid rgba(205,172,108,.3);border-radius:4px;background:rgba(255,255,255,.06);color:#ece4d2;font-size:12px;letter-spacing:.06em;white-space:nowrap;transition:background .16s ease;}
#igs-map-panel .igs-map-source-chip:hover{background:rgba(242,212,155,.18);color:#fff;}
#igs-map-panel .igs-map-source-chip[aria-pressed="true"]{background:rgba(242,212,155,.24);border-color:rgba(242,212,155,.68);color:#f7e4b4;font-weight:600;}
#igs-map-panel .igs-map-source-chip svg{width:13px;height:13px;}

/* ── 视口与手绘舆图画幅 ── */
#igs-map-panel .igs-map-viewport{position:absolute;inset:0;overflow:hidden;background:transparent;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;}
#igs-map-panel .igs-map-viewport:active{cursor:grabbing;}
#igs-map-panel .igs-map-viewport::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse 86% 82% at 50% 50%,transparent 68%,rgba(8,6,4,.22) 100%);}
#igs-map-panel[data-map-palette="editorial"] .igs-map-viewport::after{background:radial-gradient(ellipse 84% 80% at 50% 50%,transparent 68%,rgba(54,48,36,.16) 100%);}
#igs-map-panel .igs-map-world{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;isolation:isolate;}
#igs-map-panel .igs-map-world.is-panning-smooth{transition:transform .26s cubic-bezier(.22,1,.36,1);}
#igs-map-panel .igs-map-world.is-atlas{background:var(--igs-atlas-paper,#ebe0c8);box-shadow:0 12px 42px rgba(0,0,0,.55);}
#igs-map-panel .igs-map-basemap{position:absolute;left:0;top:0;z-index:0;display:block;user-select:none;pointer-events:none;}
#igs-map-panel .igs-map-trails{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;overflow:visible;}

/* ── 四方世界式分类铜章图钉、平面图钉与编辑拖拽态 ── */
#igs-map-panel .igs-map-marker{
    position:absolute;z-index:2;display:inline-flex;flex-direction:column;align-items:center;
    transform:translate(-50%,-50%);transform-origin:50% 50%;pointer-events:none;
}
#igs-map-panel .igs-map-marker.is-editing{cursor:grab;z-index:4;pointer-events:auto;}
#igs-map-panel .igs-map-marker.is-dragging{cursor:grabbing;z-index:6;pointer-events:auto;}
#igs-map-panel .igs-map-marker.is-editing .igs-map-medallion{outline:1.8px dashed #f2d49b;outline-offset:2px;}
#igs-map-panel .igs-map-marker.is-dragging .igs-map-medallion{transform:scale(1.16);}
#igs-map-panel .igs-map-marker button{
    position:relative;display:grid;place-items:center;width:42px;height:42px;min-width:42px;min-height:42px;
    padding:0;border:0;background:transparent;pointer-events:auto;transition:transform .16s ease,filter .16s ease;
}
#igs-map-panel .igs-map-marker button:hover{transform:scale(1.1);filter:brightness(1.08);}
#igs-map-panel .igs-map-medallion{
    position:relative;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;box-sizing:border-box;
    border:2px solid #c9a25a;
    background:radial-gradient(circle at 35% 30%,#342c24,#1c1713);
    color:#f3e6c8;
    box-shadow:0 0 0 1.2px rgba(250,242,224,.75),0 3px 9px rgba(18,12,6,.45);
    transition:transform .16s ease;
}
#igs-map-panel .igs-map-emblem-svg{width:17px;height:17px;display:block;}

/* 次级街坊铜钉（spot）：比主城大章精致内敛，避免同城多铺面压死街巷瓦顶 */
#igs-map-panel .igs-map-marker.is-tier-spot:not(.igs-map-current):not(.igs-map-selected) .igs-map-medallion{
    width:27px;height:27px;border-width:1.6px;
}
#igs-map-panel .igs-map-marker.is-tier-spot:not(.igs-map-current):not(.igs-map-selected) .igs-map-emblem-svg{
    width:14.5px;height:14.5px;
}
#igs-map-panel .igs-map-marker.is-tier-spot:not(.igs-map-current):not(.igs-map-selected) .igs-map-label{
    font-size:12px;font-weight:600;
}

/* 未踏足传闻图钉：素描古铜半透质感 + 「约」字签印 */
#igs-map-panel .igs-map-marker.igs-map-rumor .igs-map-medallion{
    width:27px;height:27px;
    border:1.6px dashed rgba(112,90,64,.82);
    background:rgba(242,233,214,.88);
    color:#5c4832;
    box-shadow:0 2px 5px rgba(28,20,12,.22);
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-marker.igs-map-rumor .igs-map-medallion{
    border-color:rgba(126,174,212,.68);background:rgba(16,30,48,.85);color:#98c6ea;
}
#igs-map-panel .igs-map-rumor-seal{
    position:absolute;bottom:-5px;right:-6px;display:grid;place-items:center;width:14px;height:14px;border-radius:2px;
    background:#6e563c;border:1px solid #f4ead6;color:#faf3e4;font-size:9px;font-weight:700;line-height:1;
    box-shadow:0 1px 2px rgba(0,0,0,.3);
}

/* 远景近距聚簇「×N」乌金铜签角标 */
#igs-map-panel .igs-map-marker.is-cluster{z-index:4;}
#igs-map-panel .igs-map-cluster-badge{
    position:absolute;bottom:-5px;right:-8px;display:inline-grid;place-items:center;min-width:19px;height:16px;padding:0 3.5px;
    border-radius:8px;background:linear-gradient(180deg,#3b2e20,#1f1811);border:1.2px solid #e2bc72;
    color:#f8e6be;font-size:10px;font-weight:700;line-height:1;letter-spacing:0;
    box-shadow:0 2px 5px rgba(0,0,0,.48);
}

/* 主角当前所在：暖金脉冲双环徽章 */
#igs-map-panel .igs-map-marker.igs-map-current{z-index:4;}
#igs-map-panel .igs-map-marker.igs-map-current .igs-map-medallion{
    width:36px;height:36px;
    border:2.2px solid #4a2f12;
    background:radial-gradient(circle at 35% 28%,#fae5b8,#d8ab5c);
    color:#23170b;
    box-shadow:0 0 0 2.5px rgba(252,236,198,.92),0 5px 14px rgba(0,0,0,.5);
}
#igs-map-panel .igs-map-marker.igs-map-current button::after{
    content:"";position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;
    border:2px solid rgba(232,182,88,.72);pointer-events:none;animation:igs-atlas-pulse 2.4s ease-out infinite;
}
@keyframes igs-atlas-pulse{from{transform:scale(1);opacity:.85;}to{transform:scale(1.85);opacity:0;}}

/* 初次踏足朱砂「新」方印 */
#igs-map-panel .igs-map-fresh-seal{
    position:absolute;top:-5px;right:-6px;display:grid;place-items:center;width:15px;height:15px;border-radius:2px;
    background:#b63626;border:1px solid #f7e6ce;color:#fff6ea;font-size:9.5px;font-weight:700;line-height:1;
    box-shadow:0 1px 3px rgba(0,0,0,.4);
}

#igs-map-panel .igs-map-marker.igs-map-selected{z-index:5;}
#igs-map-panel .igs-map-marker.igs-map-selected .igs-map-medallion{
    box-shadow:0 0 0 3px #f2d49b,0 5px 14px rgba(0,0,0,.55);transform:scale(1.08);
}

/* 舆图地名排字：纸晕描边衬线字，支持四向防遮挡摆放 */
#igs-map-panel .igs-map-label{
    position:absolute;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;
    padding:1.5px 6px;border-radius:2px;pointer-events:auto;cursor:pointer;
    font-family:var(--igs-rp-font-body),"STKaiti","Source Han Serif CN",serif;
    font-size:13px;font-weight:700;line-height:1.25;letter-spacing:.08em;
    color:#241910;
    text-shadow:
        0 0 4px rgba(245,238,222,.98),
        0 0 8px rgba(245,238,222,.95),
        -1px -1px 0 rgba(245,238,222,.94),
        1px -1px 0 rgba(245,238,222,.94),
        -1px 1px 0 rgba(245,238,222,.94),
        1px 1px 0 rgba(245,238,222,.94);
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-label,
#igs-map-panel[data-map-palette="dark"] .igs-map-label{
    color:#e6f4ff;
    text-shadow:0 0 5px rgba(10,18,30,.96),0 0 9px rgba(10,18,30,.92),-1px -1px 0 rgba(10,18,30,.9),1px 1px 0 rgba(10,18,30,.9);
}
#igs-map-panel .igs-map-marker.igs-map-rumor .igs-map-label{
    font-size:12px;font-weight:600;color:#62503c;opacity:.88;
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-marker.igs-map-rumor .igs-map-label{color:#8eb8d8;}
#igs-map-panel .igs-map-marker.igs-map-selected .igs-map-label,
#igs-map-panel .igs-map-marker.igs-map-current .igs-map-label{
    background:rgba(29,23,18,.90);border:1px solid rgba(208,172,102,.65);color:#f7e8c6;
    text-shadow:none;box-shadow:0 2px 7px rgba(0,0,0,.36);
}
#igs-map-panel .igs-map-marker[data-label-side="bottom"] .igs-map-label{top:calc(50% + 19px);left:50%;transform:translateX(-50%);}
#igs-map-panel .igs-map-marker[data-label-side="top"] .igs-map-label{bottom:calc(50% + 19px);left:50%;transform:translateX(-50%);}
#igs-map-panel .igs-map-marker[data-label-side="right"] .igs-map-label{left:calc(50% + 21px);top:50%;transform:translateY(-50%);}
#igs-map-panel .igs-map-marker[data-label-side="left"] .igs-map-label{right:calc(50% + 21px);top:50%;transform:translateY(-50%);}
#igs-map-panel .igs-map-marker.is-tier-spot:not(.igs-map-current):not(.igs-map-selected)[data-label-side="bottom"] .igs-map-label{top:calc(50% + 15px);}
#igs-map-panel .igs-map-marker.is-tier-spot:not(.igs-map-current):not(.igs-map-selected)[data-label-side="top"] .igs-map-label{bottom:calc(50% + 15px);}

#igs-map-panel .igs-map-here{
    position:absolute;bottom:calc(50% + 22px);left:50%;transform:translateX(-50%);
    padding:1.5px 7px;border-radius:3px;
    background:linear-gradient(180deg,#f7dfb0,#d9b166);border:1px solid #5c3f18;
    color:#22160a;font-size:10.5px;font-weight:700;line-height:1.35;letter-spacing:.08em;white-space:nowrap;
    box-shadow:0 2px 6px rgba(0,0,0,.35);
}
#igs-map-panel .igs-map-people{display:inline-flex;flex:none;align-items:center;}
#igs-map-panel .igs-map-people i{position:relative;display:grid;place-items:center;width:16px;height:16px;margin-left:-3px;border-radius:50%;overflow:hidden;background:#c9a25a;border:1px solid #261b12;color:#1b150e;font-size:8.5px;font-weight:700;font-style:normal;line-height:1;text-shadow:none;}
#igs-map-panel .igs-map-people i:first-child{margin-left:0;}
#igs-map-panel .igs-map-people i img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 16%;}
#igs-map-panel .igs-map-people.is-lingering{margin-left:2px;}
#igs-map-panel .igs-map-people.is-lingering i{background:rgba(128,108,82,.9);border:1.1px dashed rgba(247,232,198,.85);color:#f5ebd6;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-people.is-lingering i{background:rgba(28,62,96,.92);border-color:rgba(120,210,255,.8);color:#d7f2ff;}
#igs-map-panel .igs-map-card-people.is-lingering .igs-map-card-person{opacity:.94;border-style:dashed;}
#igs-map-panel .igs-map-card-people.is-lingering .igs-map-card-person.is-seekable{cursor:pointer;transition:background .15s ease,border-color .15s ease;}
#igs-map-panel .igs-map-card-people.is-lingering .igs-map-card-person.is-seekable:hover{background:rgba(242,212,155,.18);border-color:rgba(242,212,155,.75);color:#fff;}
#igs-map-panel .igs-map-card-people.is-lingering .igs-map-card-person i{font-style:normal;color:#b8aa92;font-size:10.5px;margin-left:3px;}

/* ── 左上角「同伴去向」离队角色轨迹快选条 ── */
#igs-map-panel .igs-map-memory-strip{
    display:flex;flex-direction:column;gap:4px;max-width:336px;padding:6px 8px;border-radius:6px;
    background:linear-gradient(180deg,rgba(24,26,33,.90),rgba(16,18,24,.94));
    border:1px solid rgba(205,172,108,.36);
    box-shadow:0 5px 14px rgba(0,0,0,.36);
    -webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-memory-strip{
    background:linear-gradient(180deg,rgba(10,22,38,.90),rgba(7,15,27,.94));
    border-color:rgba(88,200,255,.36);
}
#igs-map-panel .igs-map-memory-label{
    color:#c6b696;font-size:10px;font-weight:600;letter-spacing:.12em;line-height:1.2;
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-memory-label{color:#82c0e2;}
#igs-map-panel .igs-map-memory-list{display:flex;flex-wrap:wrap;align-items:center;gap:4px;}
#igs-map-panel .igs-map-memory-pill{
    display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:2px 7px 2px 2.5px;
    border-radius:999px;border:1px dashed rgba(212,176,106,.48);
    background:rgba(255,255,255,.06);color:#f2e7d0;font-size:11px;line-height:1.25;
    transition:background .15s ease,border-color .15s ease,transform .12s ease;
}
#igs-map-panel .igs-map-memory-pill:hover{
    background:rgba(242,212,155,.18);border-color:#f2d49b;color:#fff;transform:translateY(-0.5px);
}
#igs-map-panel .igs-map-memory-pill.is-active{
    border-style:solid;border-color:#f2d49b;background:rgba(242,212,155,.22);color:#fff6df;
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-memory-pill{border-color:rgba(88,200,255,.46);color:#d7f1ff;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-memory-pill:hover,
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-memory-pill.is-active{border-color:#72d4ff;background:rgba(88,200,255,.20);color:#fff;}
#igs-map-panel .igs-map-memory-av{
    position:relative;display:inline-grid;place-items:center;flex:none;width:18px;height:18px;
    border-radius:50%;overflow:hidden;background:#3a3228;border:1px solid rgba(218,184,116,.65);
    color:#f5e4be;font-size:10px;font-weight:700;
}
#igs-map-panel .igs-map-memory-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 16%;}
#igs-map-panel .igs-map-memory-name{font-weight:700;white-space:nowrap;}
#igs-map-panel .igs-map-memory-loc{color:#d0c2a4;max-width:98px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-memory-loc{color:#96cbe8;}
#igs-map-panel .igs-map-memory-floor{font-style:normal;color:#a89b82;font-size:9.5px;white-space:nowrap;}
#igs-map-panel .igs-map-memory-more{color:#b5a78d;font-size:10.5px;padding:0 3px;}

/* ── 左上角四方世界式乌木镶金地域铭牌（Cartouche） ── */
#igs-map-panel .igs-map-cartouche{
    position:absolute;top:58px;left:16px;z-index:3;display:flex;flex-direction:column;align-items:flex-start;gap:8px;
    max-width:min(340px,calc(100% - 32px));pointer-events:none;
}
#igs-map-panel .igs-map-cartouche>*{pointer-events:auto;}
#igs-map-panel .igs-map-cartouche-main{display:flex;align-items:center;filter:drop-shadow(0 6px 16px rgba(0,0,0,.46));}
#igs-map-panel .igs-map-seal{position:relative;z-index:2;flex:none;width:48px;height:48px;}
#igs-map-panel .igs-map-seal-svg{display:block;width:100%;height:100%;}
#igs-map-panel .igs-map-plaque{
    position:relative;z-index:1;margin-left:-16px;padding:8px 15px 8px 25px;min-width:186px;max-width:292px;
    border-radius:3px 6px 6px 3px;
    background:linear-gradient(180deg,rgba(26,28,35,.93),rgba(16,18,24,.96));
    border:1px solid rgba(205,172,108,.48);
    box-shadow:inset 0 0 0 1px rgba(255,244,218,.06);
    -webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);
}
#igs-map-panel .igs-map-plaque-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0;color:#c9bb9c;font-size:11px;font-weight:500;letter-spacing:.07em;}
#igs-map-panel .igs-map-plaque-meta i{font-style:normal;opacity:.55;}
#igs-map-panel .igs-map-plaque-row{display:flex;align-items:center;gap:8px;margin-top:3px;}
#igs-map-panel .igs-map-plaque-title{
    margin:0;color:#f3ead6;font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;
    font-size:17px;font-weight:700;line-height:1.22;letter-spacing:.1em;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
#igs-map-panel .igs-map-here-chip{
    flex:none;padding:2px 7px;border:1px solid rgba(242,212,155,.5);border-radius:3px;
    background:rgba(242,212,155,.14);color:#f5dca6;font-size:10.5px;font-weight:600;letter-spacing:.06em;
}
#igs-map-panel .igs-map-here-chip:hover{background:rgba(242,212,155,.26);}
#igs-map-panel .igs-map-plaque-sub{margin:3px 0 0;color:rgba(222,214,198,.78);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#igs-map-panel .igs-map-cartouche-levels{
    padding:4px 10px 4px 6px;border-radius:5px;background:rgba(${IGS_UI_NIGHT_RGB},.88);
    border:1px solid rgba(205,172,108,.34);box-shadow:0 4px 12px rgba(0,0,0,.32);
}
#igs-map-panel .igs-map-levels{display:flex;align-items:center;gap:6px;margin:0;min-width:0;}
#igs-map-panel .igs-map-levels-back{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:4px;background:rgba(255,255,255,.08);color:#e5dac3;}
#igs-map-panel .igs-map-levels-back:hover{background:rgba(242,212,155,.2);}
#igs-map-panel .igs-map-levels-back svg{width:14px;height:14px;}
#igs-map-panel .igs-map-levels-trail{display:flex;align-items:center;gap:3px;min-width:0;overflow-x:auto;scrollbar-width:none;font-size:11.5px;letter-spacing:.05em;white-space:nowrap;}
#igs-map-panel .igs-map-levels-trail button{flex:none;padding:2px 5px;border:0;border-radius:3px;background:none;color:#bfb5a2;}
#igs-map-panel .igs-map-levels-trail button:hover{background:rgba(255,255,255,.08);color:#fff;}
#igs-map-panel .igs-map-levels-trail span{flex:none;padding:2px 5px;color:#f3ead6;font-weight:600;}
#igs-map-panel .igs-map-levels-trail i{flex:none;color:#8e8575;font-style:normal;}

/* ── 点击地点弹出的精致浮动签卡（Dossier Card） ── */
#igs-map-panel .igs-map-dossier{
    position:absolute;left:16px;bottom:14px;z-index:4;width:clamp(284px,28vw,356px);max-height:calc(100% - 170px);
    overflow-y:auto;box-sizing:border-box;border-radius:7px;
    background:linear-gradient(180deg,rgba(25,27,34,.95),rgba(16,18,24,.97));
    border:1px solid rgba(205,172,108,.48);
    box-shadow:${IGS_UI_ELEVATION},0 12px 32px rgba(0,0,0,.55);
    -webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);
}
#igs-map-panel .igs-map-dossier-art{width:100%;height:112px;overflow:hidden;border-bottom:1px solid rgba(205,172,108,.28);}
#igs-map-panel .igs-map-dossier-art img{width:100%;height:100%;object-fit:cover;display:block;}
#igs-map-panel .igs-map-dossier-body{position:relative;padding:15px 17px 15px;}
#igs-map-panel .igs-map-card-close{position:absolute;top:10px;right:10px;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:4px;background:transparent;color:#a89f8f;}
#igs-map-panel .igs-map-card-close:hover{background:rgba(255,255,255,.1);color:#fff;}
#igs-map-panel .igs-map-card-close svg{width:15px;height:15px;}
#igs-map-panel .igs-map-card-kicker{display:flex;align-items:center;gap:6px;margin:0;color:#c9bb9c;font-size:11px;letter-spacing:.1em;}
#igs-map-panel .igs-map-card-kicker i{font-style:normal;opacity:.5;}
#igs-map-panel .igs-map-card-kicker b{color:var(--igs-rp-warm,#f2d49b);font-weight:600;}
#igs-map-panel .igs-map-dossier h3{
    margin:6px 0 8px;padding-right:26px;color:#f5ecda;
    font-family:var(--igs-rp-font-body),"Source Han Serif CN",serif;font-size:19px;font-weight:700;line-height:1.28;letter-spacing:.06em;
}
#igs-map-panel .igs-map-card-route{
    display:flex;flex-direction:column;gap:5px;margin:0 0 10px;padding:7px 10px;border-radius:5px;
    background:rgba(242,212,155,.09);border:1px solid rgba(216,178,104,.34);font-size:12px;line-height:1.35;
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-card-route{
    background:rgba(64,178,242,.10);border-color:rgba(92,196,248,.36);
}
#igs-map-panel .igs-map-route-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}
#igs-map-panel .igs-map-route-head span{color:#cbb994;font-size:11px;letter-spacing:.08em;}
#igs-map-panel .igs-map-route-head b{color:#f7dfb0;font-size:12.5px;font-weight:700;letter-spacing:.03em;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-route-head span{color:#8bc6e8;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-route-head b{color:#c9ecff;}
#igs-map-panel .igs-map-route-modes{display:flex;flex-wrap:wrap;gap:5px;}
#igs-map-panel .igs-map-route-mode{
    display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:3px;
    background:rgba(255,255,255,.07);border:1px solid rgba(216,178,104,.24);color:#f3e5c2;font-size:11.5px;font-weight:500;
}
#igs-map-panel .igs-map-route-mode em{font-style:normal;color:#cbb88f;font-size:10.5px;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-route-mode{border-color:rgba(92,196,248,.28);color:#d6f1ff;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-route-mode em{color:#7cc0e6;}
#igs-map-panel .igs-map-route-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:1px;}
#igs-map-panel .igs-map-route-tags span{
    padding:1px 6px;border-radius:999px;background:rgba(255,255,255,.05);color:#bfb299;font-size:10.5px;letter-spacing:.02em;
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-route-tags span{color:#8ebad4;}
#igs-map-panel .igs-map-card-quote{
    margin:0;padding:7px 10px;border-left:2.5px solid rgba(216,178,104,.62);border-radius:0 4px 4px 0;
    background:rgba(255,255,255,.04);
}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-card-quote{border-left-color:rgba(98,200,252,.66);}
#igs-map-panel .igs-map-card-quote p{margin:0;color:#e6dcc8;font-family:var(--igs-rp-font-body);font-size:13px;line-height:1.58;}
#igs-map-panel .igs-map-card-quote footer{margin-top:4px;color:#9e927c;font-size:10.5px;letter-spacing:.04em;}
#igs-map-panel[data-atlas-scheme="dark"] .igs-map-card-quote footer{color:#79a8c4;}
#igs-map-panel .igs-map-card-description{margin:0;color:#d6cec0;font-family:var(--igs-rp-font-body);font-size:13.5px;line-height:1.68;white-space:pre-wrap;overflow-wrap:anywhere;}
#igs-map-panel .igs-map-card-people{margin-top:12px;}
#igs-map-panel .igs-map-card-people>p{margin:0 0 6px;color:#a89e8c;font-size:11px;font-weight:500;letter-spacing:.1em;}
#igs-map-panel .igs-map-card-people>div{display:flex;flex-wrap:wrap;gap:5px;}
#igs-map-panel .igs-map-card-person{display:inline-flex;align-items:center;gap:6px;padding:2.5px 9px 2.5px 3px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(205,172,108,.28);color:#efe6d2;font-size:12px;font-weight:500;}
#igs-map-panel .igs-map-card-person-avatar{position:relative;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;overflow:hidden;background:#2a2e3a;color:#f2d49b;font-size:11px;font-weight:700;}
#igs-map-panel .igs-map-card-person-avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 16%;}
#igs-map-panel .igs-map-card-actions{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:14px;}
#igs-map-panel .igs-map-card-actions:empty{display:none;}
#igs-map-panel .igs-map-card-travel{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:6px 16px;border:1px solid #d8b268;border-radius:4px;background:linear-gradient(180deg,#f3d79e,#cfa356);color:#1f150a;font-size:13px;font-weight:700;letter-spacing:.1em;}
#igs-map-panel .igs-map-card-travel:hover{filter:brightness(1.06);}
#igs-map-panel .igs-map-card-secondary{min-height:34px;padding:6px 12px;border:1px solid rgba(205,172,108,.36);border-radius:4px;background:rgba(255,255,255,.07);color:#ebe2cf;font-size:12.5px;font-weight:600;letter-spacing:.06em;}
#igs-map-panel .igs-map-card-secondary:hover{background:rgba(242,212,155,.16);color:#fff;}

/* ── 右下角比例尺与双态显影图例栏 ── */
#igs-map-panel .igs-map-foot{position:absolute;right:16px;bottom:14px;z-index:3;display:flex;align-items:center;}
#igs-map-panel .igs-scene-foot-bar{display:inline-flex;align-items:center;gap:10px;padding:6px 12px;border-radius:6px;background:rgba(${IGS_UI_NIGHT_RGB},.88);border:1px solid rgba(205,172,108,.34);-webkit-backdrop-filter:var(--igs-rp-blur);backdrop-filter:var(--igs-rp-blur);box-shadow:0 4px 14px rgba(0,0,0,.34);}
#igs-map-panel .igs-scene-scale-box{display:inline-flex;align-items:center;gap:6px;color:#e4dac4;}
#igs-map-panel .igs-scene-compass{width:19px;height:19px;flex:none;color:#d6ccb8;}
#igs-map-panel .igs-scene-north{font-size:11px;font-weight:600;color:var(--igs-rp-warm,#f2d49b);}
#igs-map-panel .igs-scene-scale-rule{display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;width:52px;height:5px;border:1px solid rgba(236,226,204,.75);border-radius:1px;overflow:hidden;}
#igs-map-panel .igs-scene-scale-rule i:nth-child(odd){background:rgba(236,226,204,.88);}
#igs-map-panel .igs-scene-scale-rule i:nth-child(even){background:rgba(20,22,28,.9);}
#igs-map-panel .igs-scene-scale-val{min-width:34px;font-size:11px;font-weight:600;color:#efe6d1;letter-spacing:.04em;}
#igs-map-panel .igs-scene-foot-sep{width:1px;height:15px;background:rgba(255,255,255,.14);}
#igs-map-panel .igs-scene-layer-chip{padding:2.5px 8px;border:1px solid rgba(255,255,255,.12);border-radius:4px;background:rgba(255,255,255,.04);color:var(--igs-rp-text-soft,#b8b5ae);font-size:11.5px;font-weight:500;letter-spacing:.04em;cursor:pointer;transition:all .14s ease;}
#igs-map-panel .igs-scene-layer-chip:hover{color:#fff;background:rgba(255,255,255,.1);}
#igs-map-panel .igs-scene-layer-chip[aria-pressed="true"]{border-color:rgba(242,212,155,.55);background:rgba(242,212,155,.16);color:#f6dfb0;}
#igs-map-panel .igs-map-legend-hint{display:inline-flex;align-items:center;gap:6px;color:#cfc4ae;font-size:11px;letter-spacing:.05em;white-space:nowrap;}
#igs-map-panel .igs-map-legend-hint i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-left:4px;}
#igs-map-panel .igs-map-legend-hint i.is-watercolor{background:#8ab47c;border:1px solid #d8c394;margin-left:0;}
#igs-map-panel .igs-map-legend-hint i.is-sketch{background:transparent;border:1.4px dashed #a89678;}

/* ── 顶栏工具条、编辑图钉提示条与状态提示 ── */
#igs-map-panel .igs-rp-head .igs-rp-back{background:var(--igs-map-chrome);}
#igs-map-panel .igs-rp-head .igs-rp-back:hover{background:var(--igs-map-chrome-hover);}
#igs-map-panel .igs-rp-head .igs-rp-title{text-shadow:0 1px 2px rgba(0,0,0,.7),0 0 12px rgba(0,0,0,.45);}
#igs-map-panel .igs-rp-head-end{justify-self:end;display:flex;align-items:center;min-width:0;}
#igs-map-panel .igs-map-tools{display:flex;align-items:center;gap:2px;padding:2px;border-radius:var(--igs-rp-radius-m);background:var(--igs-map-chrome);border:1px solid rgba(205,172,108,.28);}
#igs-map-panel .igs-map-tools button{display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:calc(var(--igs-rp-radius-m) - 2px);background:transparent;color:var(--igs-rp-text-soft);transition:background .18s var(--igs-rp-ease),color .18s var(--igs-rp-ease);}
#igs-map-panel .igs-map-tools button:hover{background:var(--igs-rp-fill-hover);color:var(--igs-rp-text);}
#igs-map-panel .igs-map-tools button[aria-expanded="true"],
#igs-map-panel .igs-map-tools button[aria-pressed="true"]{background:rgba(242,212,155,.22);color:#f6dfb0;}
#igs-map-panel .igs-map-tools svg{width:18px;height:18px;stroke-width:1.6;}
#igs-map-panel .igs-map-source-menu{position:absolute;top:calc(58px + env(safe-area-inset-top,0px));right:16px;z-index:6;}
#igs-map-panel .igs-map-source-menu[hidden]{display:none;}
#igs-map-panel .igs-map-top{position:absolute;top:calc(58px + env(safe-area-inset-top,0px));left:50%;z-index:4;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:calc(100% - 32px);transform:translateX(-50%);pointer-events:none;}
#igs-map-panel .igs-map-top>*{pointer-events:auto;}
#igs-map-panel .igs-map-edit-bar{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:5px;background:rgba(${IGS_UI_NIGHT_RGB},.92);border:1px solid rgba(242,212,155,.45);color:#f2e7d1;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,.4);}
#igs-map-panel .igs-map-edit-bar button{padding:3px 9px;border:1px solid rgba(205,172,108,.35);border-radius:4px;background:rgba(255,255,255,.08);color:#eee4d0;font-size:12px;}
#igs-map-panel .igs-map-edit-bar button:hover{background:rgba(242,212,155,.18);}
#igs-map-panel .igs-map-edit-bar button.is-done{background:var(--igs-rp-warm,#f2d49b);border-color:#d8b268;color:#1b1610;font-weight:700;}
#igs-map-panel .igs-map-tabs{display:flex;gap:3px;max-width:100%;overflow-x:auto;padding:3px;border-radius:5px;background:rgba(${IGS_UI_NIGHT_RGB},.88);border:1px solid rgba(205,172,108,.3);}
#igs-map-panel .igs-map-tabs .igs-rp-chip{border-radius:4px;}
#igs-map-panel .igs-map-status{margin:0;padding:4px 12px;border-radius:5px;background:var(--igs-map-chrome);color:#e4dac6;font-size:12px;line-height:1.45;letter-spacing:.04em;text-align:center;pointer-events:none;}
#igs-map-panel .igs-map-status:empty{display:none;}

/* ── 移动端窄屏响应式布局 ── */
#igs-map-panel.igs-rp-narrow .igs-rp-head{padding-left:8px;padding-right:10px;column-gap:8px;}
#igs-map-panel.igs-rp-narrow .igs-map-zoom{display:none;}
#igs-map-panel.igs-rp-narrow .igs-map-source-menu{left:10px;right:10px;}
#igs-map-panel.igs-rp-narrow .igs-map-cartouche{top:52px;left:10px;right:10px;max-width:none;}
#igs-map-panel.igs-rp-narrow .igs-map-memory-strip{max-width:100%;padding:5px 7px;}
#igs-map-panel.igs-rp-narrow .igs-map-memory-list{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;}
#igs-map-panel.igs-rp-narrow .igs-map-memory-list::-webkit-scrollbar{display:none;}
#igs-map-panel.igs-rp-narrow .igs-map-memory-pill{flex:none;}
#igs-map-panel.igs-rp-narrow .igs-map-seal{width:40px;height:40px;}
#igs-map-panel.igs-rp-narrow .igs-map-plaque{min-width:0;max-width:calc(100vw - 54px);padding:6px 12px 6px 21px;margin-left:-13px;}
#igs-map-panel.igs-rp-narrow .igs-map-plaque-title{font-size:15.5px;}
#igs-map-panel.igs-rp-narrow .igs-map-dossier{left:10px;right:10px;bottom:56px;width:auto;max-height:44%;}
#igs-map-panel.igs-rp-narrow .igs-map-foot{left:10px;right:10px;bottom:max(10px,env(safe-area-inset-bottom,0px));justify-content:center;}
#igs-map-panel.igs-rp-narrow .igs-scene-hide-narrow{display:none;}
`;
