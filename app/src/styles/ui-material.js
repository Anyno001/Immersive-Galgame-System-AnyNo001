import { IGS_CAUSTIC_ART } from './ui-caustic-art.js';
import { IGS_FROST_NIGHT_RGB } from './glass-material.js';

// 霜夜材质：设置、资料页、地图卡片、toast 共用同一底色与同一套厚度/圆角/墨色，
// 只调不透明度区分层级，不叠全屏 backdrop 模糊或 SVG 噪点滤镜。
export const IGS_UI_NIGHT_RGB = IGS_FROST_NIGHT_RGB;
export const IGS_UI_DAY_RGB = '250,250,249';

export const IGS_UI_THICKNESS = Object.freeze({ airy: 0.3, thin: 0.6, regular: 0.64, thick: 0.88 });
export const IGS_UI_RADIUS = Object.freeze({ small: '4px', control: '6px', card: '8px' });
export const IGS_UI_BLUR = 'none';
export const IGS_UI_PANE = 'rgba(255,255,255,.07)';
export const IGS_UI_PANE_EDGE = 'inset 0 1px 0 rgba(255,255,255,.09)';

export const IGS_UI_INK = Object.freeze({ primary: '#eceae6', secondary: 'rgba(236,234,230,.72)', tertiary: 'rgba(236,234,230,.5)', quaternary: 'rgba(236,234,230,.34)' });
export const IGS_UI_FILL = Object.freeze({ rest: 'rgba(255,255,255,.06)', hover: 'rgba(255,255,255,.1)', active: 'rgba(255,255,255,.16)' });
export const IGS_UI_WARM = '#f2d49b';

export const IGS_UI_ELEVATION = '0 28px 64px -18px rgba(0,0,0,.55)';
export const IGS_UI_EDGE_NIGHT = 'inset 0 1px 0 rgba(255,255,255,.07)';
export const IGS_UI_EDGE_DAY = 'inset 0 1px 0 rgba(255,255,255,.9)';

export const IGS_UI_FONT_SANS = '-apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI","Microsoft YaHei UI","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif';
export const IGS_UI_FONT_SERIF = '"Source Han Serif CN","Noto Serif CJK SC","Noto Serif SC","Songti SC",serif';

export const IGS_UI_GRAIN_NIGHT = 'linear-gradient(180deg,rgba(255,255,255,.025),rgba(255,255,255,0))';
export const IGS_UI_GRAIN_DAY = 'linear-gradient(180deg,rgba(255,255,255,.32),rgba(0,0,0,.015))';

export function igsUiSurface(thickness, theme = 'night') {
    return theme === 'day'
        ? `${IGS_UI_GRAIN_DAY},rgba(${IGS_UI_DAY_RGB},${thickness})`
        : `${IGS_UI_GRAIN_NIGHT},rgba(${IGS_UI_NIGHT_RGB},${thickness})`;
}

// 水底焦散：scripts/caustic-art.mjs 预生成，保持静态避免每帧合成开销。
export const IGS_UI_LIQUID_KEYFRAMES = '@keyframes igs-ui-liquid{0%,100%{transform:translate3d(-1.5%,-1%,0)}50%{transform:translate3d(1.5%,1%,0)}}';

export function igsUiLiquidRule(selector, opacity = 1, { tile = false, tint = '' } = {}) {
    const size = 'var(--igs-ui-caustic-size,640px) var(--igs-ui-caustic-size,640px)';
    const repeat = tile ? 'repeat' : 'no-repeat';
    const artwork = tint
        ? `background-color:${tint};-webkit-mask-image:${IGS_CAUSTIC_ART};mask-image:${IGS_CAUSTIC_ART};-webkit-mask-position:left top;mask-position:left top;-webkit-mask-size:${size};mask-size:${size};-webkit-mask-repeat:${repeat};mask-repeat:${repeat};`
        : `background-image:${IGS_CAUSTIC_ART};background-position:left top;background-size:${size};background-repeat:${repeat};`;
    const fade = tile || tint
        ? ''
        : '-webkit-mask-image:linear-gradient(135deg,#000 0%,rgba(0,0,0,.82) 42%,transparent 88%);mask-image:linear-gradient(135deg,#000 0%,rgba(0,0,0,.82) 42%,transparent 88%);';
    return `${selector}{content:"";position:absolute;inset:-4%;z-index:0;pointer-events:none;${artwork}${fade}opacity:${opacity};}
@media (prefers-reduced-transparency:reduce){${selector}{display:none;}}`;
}
