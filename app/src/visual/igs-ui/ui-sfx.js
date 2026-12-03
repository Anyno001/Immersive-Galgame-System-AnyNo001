// 界面音效：翻页、选项悬停/确认、菜单开合，音色族随对话框皮肤切换；默认关闭，全部实时合成。
import { createSynthPartial as p, playSynthPartials } from './chat-sfx.js';
import { dlcBorrowSkin, getDlcSkin } from './dlc-skin-registry.js';
import { MONITOR_UI_SFX_PROFILE } from './dialog-theme-horror-monitor.js';
import { WARD_UI_SFX_MOOD } from './dialog-theme-horror-ward.js';

export const UI_SFX_KINDS = Object.freeze(['page', 'hover', 'confirm', 'open', 'close', 'message']);
export const UI_SOUND_DEFAULTS = Object.freeze({ enabled: false, volume: 0.4 });
const HOVER_GAP_MS = 80;

const n = (from, to, start, duration, gain, extra = {}) => p('noise', from, to, start, duration, gain, extra);

// 每族五种声音：木质偏低沉敲击，纸张为滤波噪声，柔和为圆润正弦，玻璃为高频泛音，数码为短促方波提示音，金属为带噪声的铁皮敲击。
export const UI_SFX_FAMILIES = Object.freeze({
    wood: Object.freeze({
        page: Object.freeze([p('triangle', 520, 380, 0, 0.07, 0.6, { attack: 0.001, sweep: 1 }), n(1800, 1800, 0, 0.03, 0.25, { attack: 0.001 })]),
        hover: Object.freeze([p('triangle', 700, 640, 0, 0.035, 0.3, { attack: 0.001, sweep: 1 })]),
        confirm: Object.freeze([p('triangle', 440, 330, 0, 0.08, 0.6, { attack: 0.001, sweep: 1 }), p('triangle', 660, 520, 0.07, 0.1, 0.5, { attack: 0.001, sweep: 1 })]),
        open: Object.freeze([p('triangle', 330, 494, 0, 0.12, 0.5, { attack: 0.002, sweep: 1 })]),
        close: Object.freeze([p('triangle', 494, 330, 0, 0.12, 0.5, { attack: 0.002, sweep: 1 })]),
        message: Object.freeze([p('triangle', 600, 480, 0, 0.06, 0.5, { attack: 0.001, sweep: 1 }), p('triangle', 900, 760, 0.05, 0.07, 0.35, { attack: 0.001, sweep: 1 })]),
    }),
    paper: Object.freeze({
        page: Object.freeze([n(1200, 4200, 0, 0.16, 0.7, { filter: 'bandpass', q: 0.9, attack: 0.03, sweep: 1 })]),
        hover: Object.freeze([n(3000, 3000, 0, 0.03, 0.3, { filter: 'highpass', attack: 0.002 })]),
        confirm: Object.freeze([n(2400, 2400, 0, 0.05, 0.55, { filter: 'bandpass', q: 1.5, attack: 0.001 }), p('sine', 880, 880, 0.03, 0.08, 0.2, { attack: 0.002 })]),
        open: Object.freeze([n(800, 3000, 0, 0.2, 0.6, { filter: 'bandpass', q: 0.8, attack: 0.04, sweep: 1 })]),
        close: Object.freeze([n(3000, 800, 0, 0.18, 0.6, { filter: 'bandpass', q: 0.8, attack: 0.02, sweep: 1 })]),
        message: Object.freeze([n(2200, 2200, 0, 0.04, 0.4, { filter: 'bandpass', q: 1.2, attack: 0.001 }), p('sine', 988, 988, 0.03, 0.08, 0.2, { attack: 0.002 })]),
    }),
    soft: Object.freeze({
        page: Object.freeze([p('sine', 660, 880, 0, 0.12, 0.5, { attack: 0.01, sweep: 0.5 })]),
        hover: Object.freeze([p('sine', 1046, 1046, 0, 0.05, 0.22, { attack: 0.005 })]),
        confirm: Object.freeze([p('sine', 784, 784, 0, 0.1, 0.5, { attack: 0.006 }), p('sine', 1175, 1175, 0.08, 0.16, 0.45, { attack: 0.006 })]),
        open: Object.freeze([p('sine', 523, 784, 0, 0.16, 0.45, { attack: 0.015, sweep: 0.7 })]),
        close: Object.freeze([p('sine', 784, 523, 0, 0.16, 0.45, { attack: 0.015, sweep: 0.7 })]),
        message: Object.freeze([p('sine', 880, 880, 0, 0.08, 0.4, { attack: 0.005 }), p('sine', 1319, 1319, 0.07, 0.12, 0.35, { attack: 0.005 })]),
    }),
    // 恐怖两款共用：翻页是一下闷心跳，确认是低频闷响叠一组三全音，开合是两条略失谐、互相拍动的低音。
    dread: Object.freeze({
        page: Object.freeze([p('sine', 64, 46, 0, 0.14, 0.9, { attack: 0.004, sweep: 0.6 }), p('sine', 58, 42, 0.19, 0.16, 0.65, { attack: 0.004, sweep: 0.6 })]),
        hover: Object.freeze([p('sine', 196, 184, 0, 0.12, 0.14, { attack: 0.01 })]),
        confirm: Object.freeze([p('sine', 74, 52, 0, 0.33, 0.85, { attack: 0.003, sweep: 0.5 }), p('triangle', 311, 311, 0.02, 0.3, 0.1, { attack: 0.03 }), p('triangle', 440, 440, 0.02, 0.3, 0.08, { attack: 0.03 })]),
        open: Object.freeze([p('sine', 110, 165, 0, 0.34, 0.3, { attack: 0.1, sweep: 0.8 }), p('sine', 113, 169, 0, 0.34, 0.24, { attack: 0.1, sweep: 0.8 })]),
        close: Object.freeze([p('sine', 165, 98, 0, 0.34, 0.3, { attack: 0.04, sweep: 0.8 }), p('sine', 169, 101, 0, 0.34, 0.24, { attack: 0.04, sweep: 0.8 })]),
        message: Object.freeze([p('sine', 92, 70, 0, 0.18, 0.7, { attack: 0.004, sweep: 0.6 })]),
    }),
    glass: Object.freeze({
        page: Object.freeze([p('sine', 1568, 1568, 0, 0.18, 0.35, { attack: 0.002 }), p('sine', 3136, 3136, 0, 0.08, 0.1, { attack: 0.002 })]),
        hover: Object.freeze([p('sine', 2093, 2093, 0, 0.06, 0.18, { attack: 0.002 })]),
        confirm: Object.freeze([p('sine', 1318, 1318, 0, 0.2, 0.4, { attack: 0.002 }), p('sine', 1976, 1976, 0.06, 0.26, 0.35, { attack: 0.002 })]),
        open: Object.freeze([p('sine', 1046, 1568, 0, 0.2, 0.35, { attack: 0.004, sweep: 0.6 }), p('sine', 3136, 3136, 0.12, 0.1, 0.08, { attack: 0.002 })]),
        close: Object.freeze([p('sine', 1568, 1046, 0, 0.18, 0.35, { attack: 0.004, sweep: 0.6 })]),
        message: Object.freeze([p('sine', 1568, 1568, 0, 0.14, 0.3, { attack: 0.002 }), p('sine', 2349, 2349, 0.06, 0.2, 0.28, { attack: 0.002 })]),
    }),
    // 全息投影：翻页一声短促的方波「哔」，确认是上行两连音，开合是一道扫频。
    digital: Object.freeze({
        page: Object.freeze([p('square', 1760, 1760, 0, 0.035, 0.14, { attack: 0.001 }), p('sine', 3520, 3520, 0, 0.02, 0.06, { attack: 0.001 })]),
        hover: Object.freeze([p('square', 2637, 2637, 0, 0.018, 0.07, { attack: 0.001 })]),
        confirm: Object.freeze([p('square', 1319, 1319, 0, 0.05, 0.14, { attack: 0.001 }), p('square', 1976, 1976, 0.06, 0.07, 0.14, { attack: 0.001 })]),
        open: Object.freeze([p('sine', 660, 1760, 0, 0.14, 0.35, { attack: 0.004, sweep: 1 }), p('square', 1760, 1760, 0.13, 0.03, 0.1, { attack: 0.001 })]),
        close: Object.freeze([p('sine', 1760, 520, 0, 0.14, 0.35, { attack: 0.004, sweep: 1 })]),
        message: Object.freeze([p('square', 1568, 1568, 0, 0.03, 0.12, { attack: 0.001 }), p('square', 2093, 2093, 0.05, 0.04, 0.12, { attack: 0.001 })]),
    }),
    // 废土锈铁：翻页是指节敲铁皮，确认叠一下铁片回响，开合是生锈铰链的低沉摩擦。
    metal: Object.freeze({
        page: Object.freeze([p('triangle', 310, 260, 0, 0.09, 0.5, { attack: 0.001, sweep: 1 }), n(2600, 2600, 0, 0.04, 0.3, { filter: 'bandpass', q: 3, attack: 0.001 })]),
        hover: Object.freeze([n(3400, 3400, 0, 0.025, 0.2, { filter: 'bandpass', q: 4, attack: 0.001 })]),
        confirm: Object.freeze([p('triangle', 220, 196, 0, 0.14, 0.55, { attack: 0.001, sweep: 1 }), p('sine', 1240, 1180, 0.01, 0.22, 0.12, { attack: 0.001 }), n(1900, 1900, 0, 0.05, 0.3, { filter: 'bandpass', q: 2, attack: 0.001 })]),
        open: Object.freeze([n(500, 1400, 0, 0.22, 0.45, { filter: 'bandpass', q: 6, attack: 0.03, sweep: 1 }), p('triangle', 160, 150, 0.18, 0.08, 0.4, { attack: 0.001 })]),
        close: Object.freeze([n(1400, 500, 0, 0.2, 0.45, { filter: 'bandpass', q: 6, attack: 0.02, sweep: 1 }), p('triangle', 150, 130, 0.17, 0.1, 0.5, { attack: 0.001 })]),
        message: Object.freeze([p('triangle', 262, 233, 0, 0.1, 0.45, { attack: 0.001, sweep: 1 }), n(2800, 2800, 0, 0.03, 0.25, { filter: 'bandpass', q: 3, attack: 0.001 })]),
    }),
});

// 通讯模式的消息提示音：每套通讯皮肤一个音色（皮肤名同 comm-reader-settings 的 COMM_SKIN_LIST）。
export const COMM_MESSAGE_SFX = Object.freeze({
    base: Object.freeze([p('sine', 880, 880, 0, 0.08, 0.4, { attack: 0.005 }), p('sine', 1175, 1175, 0.07, 0.12, 0.35, { attack: 0.005 })]),
    scifi: UI_SFX_FAMILIES.digital.message,
    magic: Object.freeze([p('sine', 1319, 1319, 0, 0.16, 0.3, { attack: 0.003 }), p('sine', 1976, 1976, 0.05, 0.22, 0.26, { attack: 0.003 }), p('sine', 3951, 3951, 0.09, 0.14, 0.07, { attack: 0.003 })]),
    wuxia: Object.freeze([p('triangle', 392, 330, 0, 0.09, 0.5, { attack: 0.001, sweep: 1 }), n(1500, 1500, 0, 0.03, 0.22, { filter: 'bandpass', q: 1.5, attack: 0.001 })]),
    qinglv: Object.freeze([p('triangle', 587, 523, 0, 0.1, 0.38, { attack: 0.002, sweep: 1 }), p('sine', 1175, 1175, 0.045, 0.14, 0.16, { attack: 0.003 }), n(2200, 2200, 0, 0.025, 0.12, { filter: 'bandpass', q: 1.8, attack: 0.001 })]),
    mermaid: Object.freeze([p('sine', 523, 698, 0, 0.16, 0.35, { attack: 0.01, sweep: 1 }), p('sine', 1046, 1175, 0.07, 0.12, 0.18, { attack: 0.008, sweep: 1 })]),
    kawaii: Object.freeze([p('sine', 1047, 1047, 0, 0.06, 0.38, { attack: 0.003 }), p('sine', 1319, 1319, 0.06, 0.06, 0.38, { attack: 0.003 }), p('sine', 1568, 1568, 0.12, 0.1, 0.34, { attack: 0.003 })]),
    cafe: Object.freeze([p('triangle', 660, 523, 0, 0.07, 0.45, { attack: 0.001, sweep: 1 }), p('sine', 1568, 1568, 0.04, 0.16, 0.12, { attack: 0.002 })]),
    adventure: Object.freeze([p('triangle', 440, 440, 0, 0.1, 0.45, { attack: 0.001 }), p('triangle', 659, 659, 0.08, 0.14, 0.4, { attack: 0.001 })]),
    ward: Object.freeze([p('sine', 1000, 1000, 0, 0.14, 0.3, { attack: 0.002 })]),
    monitor: Object.freeze([p('square', 880, 880, 0, 0.04, 0.1, { attack: 0.001 }), n(4000, 4000, 0.03, 0.04, 0.18, { filter: 'highpass', attack: 0.001 })]),
    folio: Object.freeze([p('sine', 1175, 1175, 0, 0.12, 0.28, { attack: 0.003 }), p('sine', 1760, 1760, 0.045, 0.18, 0.22, { attack: 0.003 }), n(2400, 2400, 0, 0.02, 0.1, { filter: 'bandpass', q: 1.8, attack: 0.001 })]),
    champagne: Object.freeze([p('sine', 1397, 1397, 0, 0.11, 0.24, { attack: 0.002 }), p('sine', 2093, 2093, 0.04, 0.16, 0.18, { attack: 0.002 })]),
    'cute-pink': Object.freeze([p('sine', 988, 988, 0, 0.06, 0.34, { attack: 0.003 }), p('sine', 1319, 1319, 0.055, 0.09, 0.32, { attack: 0.003 })]),
    wasteland: Object.freeze([p('square', 620, 580, 0, 0.05, 0.12, { attack: 0.001, sweep: 1 }), n(3200, 2400, 0.02, 0.05, 0.18, { filter: 'bandpass', q: 2.5, attack: 0.001 })]),
    manga: Object.freeze([n(2600, 1800, 0, 0.035, 0.24, { filter: 'bandpass', q: 2, attack: 0.001 }), p('triangle', 520, 440, 0.02, 0.06, 0.28, { attack: 0.001, sweep: 1 })]),
    'day-minimal': Object.freeze([p('sine', 880, 880, 0, 0.07, 0.26, { attack: 0.002 }), p('sine', 1320, 1320, 0.05, 0.09, 0.2, { attack: 0.002 })]),
    'retro-jp': Object.freeze([p('triangle', 494, 440, 0, 0.09, 0.42, { attack: 0.001, sweep: 1 }), p('sine', 988, 988, 0.045, 0.14, 0.16, { attack: 0.002 })]),
    'bread-diary': Object.freeze([p('triangle', 659, 659, 0, 0.07, 0.36, { attack: 0.003 }), p('sine', 988, 988, 0.055, 0.12, 0.24, { attack: 0.003 })]),
});

const SKIN_FAMILIES = Object.freeze({
    'retro-japanese': 'wood',
    'adventure-journey': 'wood',
    'qinglv-shanshui': 'wood',
    'xianxia-ink': 'wood',
    'wuxia-ink': 'paper',
    'black-white-manga': 'paper',
    'warm-picturebook': 'paper',
    'fairy-tale': 'paper',
    'plant-coffee': 'paper',
    'bread-diary': 'paper',
    'western-classic': 'paper',
    'cute-pink': 'soft',
    'yume-kawaii': 'glass',
    'day-minimal': 'soft',
    'elegant-european': 'glass',
    'magic-academy': 'glass',
    'mermaid-deep': 'glass',
    'luminous-folio': 'glass',
    'champagne-star': 'glass',
    'gradient-veil': 'glass',
    'horror-gore': 'dread',
    'horror-monitor': MONITOR_UI_SFX_PROFILE,
    'horror-ward': WARD_UI_SFX_MOOD,
    'horror-psych': 'soft',
    'scifi-holo': 'digital',
    'wasteland-rust': 'metal',
});

export function resolveUiSfxFamily(dialogSkin) {
    const dlc = getDlcSkin(dialogSkin);
    if (dlc && Object.values(SKIN_FAMILIES).includes(dlc.sfx)) return dlc.sfx;
    return SKIN_FAMILIES[dialogSkin] || SKIN_FAMILIES[dlcBorrowSkin(dialogSkin)] || 'glass';
}

export function normalizeUiSoundSettings(value) {
    const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const volume = Number(source.volume);
    return {
        enabled: source.enabled === true,
        volume: source.volume !== null && source.volume !== '' && Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : UI_SOUND_DEFAULTS.volume,
    };
}

let lastHoverAt = -Infinity;

// readerSettings 取自当前阅读器；now 与 audioScheduler 供测试注入。
export function playUiSfx(kind, readerSettings, { audioScheduler, now = Date.now() } = {}) {
    const reader = readerSettings && typeof readerSettings === 'object' ? readerSettings : {};
    // 消息提示音由通讯模式自己的「消息音效」开关控制，不要求打开界面音效，音量沿用界面音效音量。
    if (kind === 'message') {
        const comm = reader.commReader && typeof reader.commReader === 'object' ? reader.commReader : {};
        const volume = normalizeUiSoundSettings(reader.uiSound).volume;
        if (comm.on !== true || comm.sound === false || !(volume > 0)) return null;
        const partials = COMM_MESSAGE_SFX[comm.skin] || COMM_MESSAGE_SFX.base;
        if (typeof audioScheduler === 'function') {
            try { return audioScheduler({ kind, family: `comm-${comm.skin || 'base'}`, volume, partials }) || null; } catch { return null; }
        }
        return playSynthPartials(partials, { volume });
    }
    const settings = normalizeUiSoundSettings(reader.uiSound);
    if (!settings.enabled || !(settings.volume > 0) || !UI_SFX_KINDS.includes(kind)) return null;
    if (kind === 'hover') {
        if (now - lastHoverAt < HOVER_GAP_MS) return null;
        lastHoverAt = now;
    }
    const family = resolveUiSfxFamily(reader.dialogSkin);
    const partials = UI_SFX_FAMILIES[family][kind];
    if (typeof audioScheduler === 'function') {
        try { return audioScheduler({ kind, family, volume: settings.volume, partials }) || null; } catch { return null; }
    }
    return playSynthPartials(partials, { volume: settings.volume });
}
