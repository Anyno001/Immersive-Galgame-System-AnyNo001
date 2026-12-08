// 等待过场：五种阅读器模式共用一层黑屏 + 一句短台词；可选开启「过场等待CG」展示轻松可爱番外图。
export const WAIT_STAGE_CG_PROMPT_MODES = Object.freeze(['builtin', 'llm']);
export const WAIT_STAGE_CG_CAST_MODES = Object.freeze(['auto', 'pair', 'solo']);
export const WAIT_STAGE_CG_FREQUENCIES = Object.freeze([1, 2, 5, 0]);
export const WAIT_STAGE_CG_MAX_COUNTS = Object.freeze([8, 12, 20, 0]);

export const WAIT_STAGE_DEFAULTS = Object.freeze({
    enabled: true,
    games: true,
    voice: true,
    lineSeconds: 6,
    cgEnabled: false,
    cgPromptMode: 'builtin',
    cgFrequency: 2,
    cgMaxCount: 12,
    cgCastMode: 'auto',
});

export function normalizeWaitStageSettings(value) {
    const src = value && typeof value === 'object' ? value : {};
    const seconds = Number(src.lineSeconds);
    const freq = src.cgFrequency == null || src.cgFrequency === '' ? WAIT_STAGE_DEFAULTS.cgFrequency : Number(src.cgFrequency);
    const maxCount = src.cgMaxCount == null || src.cgMaxCount === '' ? WAIT_STAGE_DEFAULTS.cgMaxCount : Number(src.cgMaxCount);
    return {
        enabled: src.enabled !== false,
        games: src.games !== false,
        voice: src.voice !== false,
        lineSeconds: Number.isFinite(seconds) ? Math.min(16, Math.max(3, Math.round(seconds))) : WAIT_STAGE_DEFAULTS.lineSeconds,
        cgEnabled: src.cgEnabled === true,
        cgPromptMode: WAIT_STAGE_CG_PROMPT_MODES.includes(src.cgPromptMode) ? src.cgPromptMode : WAIT_STAGE_DEFAULTS.cgPromptMode,
        cgFrequency: Number.isFinite(freq) && freq >= 0 ? Math.min(20, Math.round(freq)) : WAIT_STAGE_DEFAULTS.cgFrequency,
        cgMaxCount: Number.isFinite(maxCount) && maxCount >= 0 ? Math.min(100, Math.round(maxCount)) : WAIT_STAGE_DEFAULTS.cgMaxCount,
        cgCastMode: WAIT_STAGE_CG_CAST_MODES.includes(src.cgCastMode) ? src.cgCastMode : WAIT_STAGE_DEFAULTS.cgCastMode,
    };
}

export const WAIT_STAGE_FALLBACK_LINES = Object.freeze([
    '还在努力写作…',
    '正在斟酌下一句…',
    '笔尖停了一下，马上就好…',
    '故事还在路上…',
    '正在把这一幕写完…',
    '再等一下，就快写到了…',
    '故事正徐徐展开…',
    '正写得入神，别急…',
]);

export const WAIT_STAGE_FAILURES = Object.freeze({
    empty: { title: '正在重新获取回复', text: '正在尝试获取回复正文，你的输入已保留。' },
    failed: { title: '正在重新获取回复', text: '正在重新连接本次回复，已读内容与你的输入均已保留。' },
    stopped: { title: '回复已停止', text: '本次生成已中止，当前仍停留在这一楼。' },
    read: { title: '正在重新读取回复', text: '正在重新读取本次回复，当前楼层与已有正文均已保留。' },
    send: { title: '正在重新发送消息', text: '正在重新发送原消息，你的输入内容已保留。' },
});

function shuffle(list, random) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        const swap = out[i];
        out[i] = out[j];
        out[j] = swap;
    }
    return out;
}

// 一条角色台词接一条通用口吻，不让回放连着刷屏；回放不够时全靠兜底。
export function weaveWaitStageLines(replay = [], fallback = WAIT_STAGE_FALLBACK_LINES, options = {}) {
    const random = typeof options.random === 'function' ? options.random : Math.random;
    const limit = Number.isFinite(options.limit) ? Math.max(1, Math.round(options.limit)) : 14;
    const quoted = shuffle(replay.filter((line) => line && String(line.text || '').trim()), random);
    const plain = shuffle(fallback.slice(), random);
    const out = [];
    let qi = 0;
    let pi = 0;
    while (out.length < limit && (qi < quoted.length || pi < plain.length)) {
        if (qi < quoted.length) out.push(quoted[qi++]);
        if (out.length < limit && pi < plain.length) out.push({ who: '', text: plain[pi++] });
    }
    return out;
}

export const WAIT_STAGE_STYLE_TEXT = `
@keyframes igs-ws-in{0%{opacity:0;}100%{opacity:1;}}
@keyframes igs-ws-out{0%{opacity:1;}100%{opacity:0;}}
@keyframes igs-ws-rise{0%{opacity:0;transform:translateY(8px);}100%{opacity:1;transform:translateY(0);}}
@keyframes igs-ws-pulse{0%,100%{opacity:.5;transform:scale(1);}50%{opacity:1;transform:scale(1.06);}}
.igs-waitstage{position:relative;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;overflow:hidden;width:100%;height:100%;background:radial-gradient(ellipse at center,color-mix(in srgb,var(--igs-bar-plate,var(--igs-empty-bg,#16181a)) 88%,transparent) 0%,color-mix(in srgb,var(--igs-bar-plate,var(--igs-empty-bg,#16181a)) 97%,transparent) 100%);-webkit-backdrop-filter:none;backdrop-filter:none;color:var(--igs-bar-ink,#e8e5df);font-family:inherit;text-align:center;pointer-events:auto;animation:igs-ws-in .42s ease-out both;transition:background .35s ease;}
#igs-overlay .igs-waitstage{position:absolute;inset:0;z-index:6;border-radius:0;}
.igs-waitstage.igs-embedded-loading{min-height:220px;border-radius:6px;}
.igs-waitstage.igs-ws-closing{animation:igs-ws-out .32s ease-in both;pointer-events:none;}
.igs-waitstage.is-exit{background:radial-gradient(ellipse at center,color-mix(in srgb,var(--igs-bar-plate,var(--igs-empty-bg,#16181a)) 82%,transparent) 0%,color-mix(in srgb,var(--igs-bar-plate,var(--igs-empty-bg,#16181a)) 95%,transparent) 100%);-webkit-backdrop-filter:none;backdrop-filter:none;}
.igs-waitstage.is-error .igs-ws-dots{display:none;}
.igs-waitstage.is-error{justify-content:flex-start;overflow:auto;}
.igs-waitstage.is-error .igs-ws-body{flex-shrink:0;margin:auto 0;}
.igs-ws-error-mark{display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;background:color-mix(in srgb,#d98d83 14%,transparent);color:#e4aca3;font-size:24px;animation:igs-ws-rise .4s ease-out both;}
.igs-ws-error-title{font-size:18px;line-height:1.5;letter-spacing:.06em;}
.igs-ws-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;margin-top:6px;}
.igs-ws-actions[hidden],.igs-ws-line[hidden],.igs-ws-dots[hidden]{display:none;}
.igs-ws-body{display:flex;flex-direction:column;align-items:center;gap:14px;width:100%;max-width:min(520px,92%);animation:igs-ws-rise .5s ease-out both;}
.igs-ws-dots{display:flex;align-items:center;justify-content:center;gap:6px;color:currentColor;}
.igs-ws-dots .igs-embedded-loading-dot{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.35;animation:igs-embedded-pulse 1.1s ease-in-out infinite;}
.igs-ws-dots .igs-embedded-loading-dot:nth-child(2){animation-delay:.18s;}
.igs-ws-dots .igs-embedded-loading-dot:nth-child(3){animation-delay:.36s;}
.igs-waitstage.is-exit .igs-ws-dots .igs-embedded-loading-dot{animation-duration:.7s;}
.igs-ws-line{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:3.4em;justify-content:center;}
.igs-ws-quote{max-width:100%;color:var(--igs-bar-ink,#e8e5df);font-size:15px;line-height:1.7;letter-spacing:.04em;text-wrap:pretty;animation:igs-ws-rise .45s ease-out both;}
.igs-ws-quote::before{content:"「";opacity:.42;}
.igs-ws-quote::after{content:"」";opacity:.42;}
.igs-ws-who{font-size:11px;letter-spacing:.16em;opacity:.5;}
.igs-ws-note{color:color-mix(in srgb,var(--igs-bar-ink,#e8e5df) 62%,transparent);font-size:13px;line-height:1.7;letter-spacing:.14em;animation:igs-ws-rise .45s ease-out both;}
.igs-ws-chip{box-sizing:border-box;height:30px;padding:0 14px;border:0;border-radius:999px;background:color-mix(in srgb,var(--igs-bar-ink,#fff) 9%,transparent);color:inherit;font:inherit;font-size:12px;letter-spacing:.08em;cursor:pointer;transition:background .18s ease,opacity .18s ease;}
.igs-ws-chip:hover{background:color-mix(in srgb,var(--igs-bar-ink,#fff) 18%,transparent);}
.igs-ws-chip.is-on{background:color-mix(in srgb,var(--igs-bar-ink,#fff) 22%,transparent);font-weight:600;}
.igs-ws-chip.is-off{opacity:.4;cursor:default;}
.igs-waitstage>.igs-ws-tools{position:absolute;top:14px;right:14px;z-index:25;display:flex;align-items:center;gap:1.5px;max-width:calc(100% - 28px);}
.igs-ws-tools>.igs-ws-chip{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:32px;height:32px;min-width:32px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:var(--igs-bar-ink,#fff);opacity:.32;transition:opacity .18s ease;}
.igs-ws-tools>.igs-ws-chip svg{width:11px;height:11px;transform:scale(1.2);transform-origin:center;}
.igs-ws-tools>.igs-ws-chip:hover,.igs-ws-tools>.igs-ws-chip:focus-visible{background:transparent;opacity:.52;outline:0;}
.igs-waitstage:has(>.igs-ws-tools){padding-top:56px;}
#igs-overlay:has(>.igs-waitstage) #igs-onboarding-invite{top:calc(72px + env(safe-area-inset-top,0px));}
@keyframes igs-ws-cg-spin{to{transform:rotate(360deg);}}
.igs-waitstage.has-cg .igs-ws-body{position:relative;z-index:2;}
.igs-waitstage.has-cg .igs-ws-line{display:none;}
.igs-ws-cg-card{position:relative;display:inline-flex;align-items:center;justify-content:center;max-width:min(520px,92%);max-height:min(64vh,540px);border-radius:10px;overflow:hidden;background:color-mix(in srgb,var(--igs-dialog-bg,#1f2225) 86%,transparent);box-shadow:0 10px 30px rgba(0,0,0,.22);}
.igs-ws-cg-card.is-empty{width:min(360px,84%);aspect-ratio:var(--igs-ws-cg-ratio,1216/832);max-height:min(56vh,460px);}
.igs-ws-cg-card[hidden]{display:none;}
.igs-ws-cg-card img{display:block;width:auto;height:auto;max-width:100%;max-height:min(64vh,540px);object-fit:contain;}
.igs-ws-cg-card-bar{position:absolute;right:8px;bottom:8px;z-index:3;display:flex;align-items:center;gap:2px;padding:2px;border-radius:8px;background:rgba(16,18,22,.42);}
.igs-ws-cg-card-bar[hidden]{display:none;}
.igs-ws-cg-card-bar .igs-ws-chip{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border-radius:6px;background:transparent;color:rgba(255,255,255,.88);}
.igs-ws-cg-card-bar .igs-ws-chip svg{width:14px;height:14px;display:block;}
.igs-ws-cg-card-bar .igs-ws-chip:hover{background:rgba(255,255,255,.18);color:#fff;}
.igs-ws-cg-card-bar .igs-ws-chip.is-fav{color:#f5c451;}
.igs-ws-cg-card-bar .igs-ws-chip.is-fav svg{fill:currentColor;}
.igs-ws-cg-busy{position:absolute;inset:0;z-index:4;display:none;align-items:center;justify-content:center;background:color-mix(in srgb,var(--igs-bar-plate,#16181a) 52%,transparent);}
.igs-ws-cg-busy.is-on{display:flex;}
.igs-ws-cg-spinner{width:22px;height:22px;border-radius:50%;border:2px solid color-mix(in srgb,currentColor 22%,transparent);border-top-color:currentColor;animation:igs-ws-cg-spin .75s linear infinite;}
.igs-waitstage.has-cg.is-pure .igs-ws-dots,
.igs-waitstage.has-cg.is-pure .igs-ws-note,
.igs-waitstage.has-cg.is-pure .igs-ws-games,
.igs-waitstage.has-cg.is-pure .igs-ws-actions,
.igs-waitstage.has-cg.is-pure .igs-ws-cg-card-bar,
.igs-waitstage.has-cg.is-pure .igs-ws-tools>.igs-ws-chip:not([data-igs-waitstage-pure]){opacity:0;pointer-events:none;}
.igs-waitstage.has-cg[data-igs-waitstage-game]:not([data-igs-waitstage-game=""]) .igs-ws-cg-card{display:none;}
@media (max-width:520px){.igs-ws-cg-card{max-width:94%;max-height:58vh;}.igs-ws-cg-card img{max-height:58vh;}}
@media (prefers-reduced-motion: reduce){
.igs-waitstage,.igs-ws-body,.igs-ws-note,.igs-ws-quote,.igs-ws-error-mark,.igs-ws-cg-spinner{animation:none!important;}
.igs-ws-dots .igs-embedded-loading-dot{animation:none!important;opacity:.6;}
}
`;
