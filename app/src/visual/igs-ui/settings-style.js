import { IGS_UI_FONT_SANS, IGS_UI_RADIUS, igsUiLiquidRule } from '../../styles/ui-material.js';
import { SETTINGS_THEME_BASE, SETTINGS_THEME_OPTIONS, getSettingsThemePalette, settingsThemeVars } from './settings-theme.js';
import { OUTFIT_SETTINGS_STYLE_TEXT } from './settings-outfit-fields.js';
import { SETTINGS_NOTICE_STYLE_TEXT } from './settings-notice.js';
import { SETTINGS_DIALOG_STYLE_TEXT } from './settings-dialog.js';
import { FACE_PICKER_STYLE_TEXT } from './face-box-picker.js';
import { AVATAR_CROP_PICKER_STYLE_TEXT } from './avatar-crop-picker.js';
import { STATUS_HUD_POSITION_STYLE_TEXT } from './status-hud-position-fields.js';
import { STATS_HERO_CARD_STYLE_TEXT } from './stats-hero-card-style.js';


const BASE = getSettingsThemePalette(SETTINGS_THEME_BASE);
const THEMED = SETTINGS_THEME_OPTIONS.filter((option) => option.value !== SETTINGS_THEME_BASE).map((option) => [option.value, getSettingsThemePalette(option.value)]);
const themeSelector = (value) => `#igs-unified-settings[data-igs-settings-theme="${value}"]`;
const solidBackdrop = (selector) => `${selector}{-webkit-backdrop-filter:none;backdrop-filter:none;background:${BASE.backdropSolid};--igs-settings-shell-bg:${BASE.shellSolid}}${THEMED.map(([value, palette]) => `${selector.replace('#igs-unified-settings', themeSelector(value))}{background:${palette.backdropSolid};--igs-settings-shell-bg:${palette.shellSolid}}`).join('')}`;

// 四套设置器配色共用同一高浓度光学半透底色与厚材质，不挂全屏模糊。
const SETTINGS_STYLE_TEXT = `
#igs-unified-settings{${settingsThemeVars(SETTINGS_THEME_BASE)}--igs-settings-vleft:0px;--igs-settings-vtop:0px;--igs-settings-vw:100vw;--igs-settings-vh:100dvh;--igs-settings-width:min(760px,calc(var(--igs-settings-vw) - 48px));--igs-settings-height:min(760px,calc(var(--igs-settings-vh) - 48px));position:fixed;left:var(--igs-settings-vleft);top:var(--igs-settings-vtop);width:var(--igs-settings-vw);height:var(--igs-settings-vh);z-index:2147483200;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;overflow:hidden;background:${BASE.backdrop};font-family:${IGS_UI_FONT_SANS};-webkit-font-smoothing:antialiased;color:var(--igs-settings-ink);color-scheme:${BASE.scheme};-webkit-backdrop-filter:none;backdrop-filter:none}
${THEMED.map(([value, palette]) => `${themeSelector(value)}{${settingsThemeVars(value)}background:${palette.backdrop};color-scheme:${palette.scheme}}`).join('\n')}
@media (prefers-reduced-transparency:reduce){${solidBackdrop('#igs-unified-settings')}}
${solidBackdrop('#igs-unified-settings[data-igs-quality="low"]')}
#igs-unified-settings{--igs-settings-radius-shell:${IGS_UI_RADIUS.card};--igs-settings-radius-control:${IGS_UI_RADIUS.control};--igs-settings-radius-small:${IGS_UI_RADIUS.small}}
#igs-unified-settings,#igs-unified-settings *{box-shadow:none;filter:none}
#igs-unified-settings,#igs-unified-settings *{scrollbar-width:none;-ms-overflow-style:none}
#igs-unified-settings ::-webkit-scrollbar{display:none;width:0;height:0}
.igs-settings-shell{width:var(--igs-settings-width);height:var(--igs-settings-height);max-height:none;background:var(--igs-settings-shell-bg);border:0;border-radius:var(--igs-settings-radius-shell);box-shadow:none;display:flex;flex-direction:column;overflow:hidden;-webkit-backdrop-filter:none;backdrop-filter:none}
#igs-unified-settings .igs-settings-shell{position:relative;z-index:1;box-shadow:var(--igs-settings-shell-shadow)}
#igs-unified-settings{--igs-ui-caustic-size:900px}
${igsUiLiquidRule('#igs-unified-settings::before', .2, { tile: true, tint: 'var(--igs-settings-ripple)' })}
${THEMED.map(([value, palette]) => `${themeSelector(value)}::before{opacity:${palette.ripple}}`).join('\n')}
/* 水波纹只在触屏上铺，且静止不动：设置器开着时不再每帧重算整屏模糊。电脑设备（精确指针 + 悬停）不铺；省电画质也不铺。 */
#igs-unified-settings::before{animation:none;will-change:auto}
@media (hover:hover) and (pointer:fine){#igs-unified-settings::before{content:none}}
#igs-unified-settings[data-igs-quality="low"]::before{content:none}
.igs-settings-head{height:54px;display:flex;align-items:center;gap:10px;padding:0 14px 0 20px;flex-shrink:0}
.igs-settings-title{font-size:15px;font-weight:600;letter-spacing:.08em;flex:0 0 auto;color:var(--igs-settings-ink)}
.igs-settings-head-spacer{flex:1}
.igs-settings-badge{font-family:ui-monospace,Consolas,monospace;font-size:10px;color:var(--igs-settings-ink-4);border:0;border-radius:0;padding:3px 0;letter-spacing:.04em}
.igs-settings-theme-switch{display:inline-flex;align-items:center;gap:5px;margin-left:2px;padding:4px;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-field)}
.igs-settings-theme-option{position:relative;width:20px;height:20px;flex:0 0 auto;display:inline-flex;padding:0;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;cursor:pointer;outline:1.5px solid transparent;outline-offset:1.5px;transition:transform .14s ease,outline-color .14s ease}
.igs-settings-theme-option svg{display:block;width:20px;height:20px}
.igs-settings-theme-option:hover,.igs-settings-theme-option:focus-visible{transform:translateY(-1px)}
.igs-settings-theme-option.is-active{outline-color:var(--igs-settings-accent)}
.igs-settings-close,.igs-settings-action{border:0;background:var(--igs-settings-field);color:var(--igs-settings-ink-2);border-radius:var(--igs-settings-radius-control);height:34px;padding:0 12px;font:inherit;font-size:12px;letter-spacing:.04em;cursor:pointer;transition:background-color .14s ease,color .14s ease}
.igs-settings-close{background:var(--igs-settings-close-bg,var(--igs-settings-field))}
.igs-settings-close{display:inline-flex;align-items:center;justify-content:center;width:34px;padding:0;font-size:18px;line-height:1;letter-spacing:0}
.igs-settings-close svg{display:block;width:16px;height:16px;flex:none;pointer-events:none}
.igs-settings-close:hover,.igs-settings-close:focus-visible,.igs-settings-action:hover,.igs-settings-action:focus-visible{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent);outline:none}
.igs-settings-danger{color:var(--igs-settings-danger);background:transparent}
.igs-settings-danger:hover,.igs-settings-danger:focus-visible{background:var(--igs-settings-danger);color:var(--igs-settings-on-accent)}
.igs-scene-settings{display:flex;flex-direction:column;gap:12px;min-width:0}
.igs-scene-settings-subpane{min-width:0}

#igs-unified-settings [hidden]{display:none!important}
.igs-settings-body{flex:1;min-height:0;overflow-y:auto;padding:12px 20px 24px;background:transparent}
.igs-settings-search{position:relative;margin:0 20px 6px}
.igs-settings-search::before{content:"";position:absolute;left:9px;top:8px;width:14px;height:14px;background:var(--igs-settings-ink-3);pointer-events:none;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-3.5-3.5'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-3.5-3.5'/%3E%3C/svg%3E") center/contain no-repeat}
.igs-settings-search-input{box-sizing:border-box;width:100%;height:30px;padding:0 10px 0 30px;border:0;border-bottom:1px solid transparent;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field);color:var(--igs-settings-ink);font:inherit;font-size:12px;outline:none;-webkit-appearance:none;appearance:none}
.igs-settings-search-input::placeholder{color:var(--igs-settings-ink-4)}
.igs-settings-search-input:focus,.igs-settings-search-input:focus-visible{border-bottom-color:var(--igs-settings-accent);background:var(--igs-settings-highlight)}
.igs-settings-search-results:empty{display:none}
.igs-settings-search-results{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:5;max-height:min(320px,50vh);overflow-y:auto;padding:4px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-raised);box-shadow:var(--igs-settings-shell-shadow)}
.igs-settings-search-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;padding:6px 8px;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;color:var(--igs-settings-ink);font:inherit;font-size:12px;text-align:left;cursor:pointer}
.igs-settings-search-item:hover,.igs-settings-search-item:focus-visible{background:var(--igs-settings-highlight);outline:none}
.igs-settings-search-item span{color:var(--igs-settings-ink-3);font-size:11px}
.igs-settings-search-flash{border-radius:var(--igs-settings-radius-small);outline:2px solid var(--igs-settings-accent);outline-offset:2px;animation:igs-settings-search-flash 1.6s ease-out forwards}
@keyframes igs-settings-search-flash{0%,60%{outline-color:var(--igs-settings-accent)}100%{outline-color:transparent}}
.igs-settings-search-hint{padding:6px 8px 2px;color:var(--igs-settings-ink-4);font-size:11px}
.igs-settings-search{margin:2px 20px 10px}
.igs-settings-search::before{left:11px;top:11px}
.igs-settings-search .igs-settings-search-input{height:36px;padding-left:34px;font-size:13px;border:1px solid var(--igs-settings-line,rgba(128,128,128,.22));border-radius:var(--igs-settings-radius-control)}
.igs-settings-search .igs-settings-search-input:focus{border-color:var(--igs-settings-accent)}
.igs-settings-search-empty{padding:8px;color:var(--igs-settings-ink-3);font-size:12px}
.igs-settings-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px 14px;min-width:0}
.igs-settings-section{display:flex;flex-direction:column;gap:10px;min-width:0}
.igs-settings-section-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
/* 「下载本区素材」不要底框，做成文字按钮。 */
.igs-settings-section-head>.igs-asset-zip{margin-left:auto;height:28px;padding:0 4px;background:transparent;color:var(--igs-settings-ink-3)}
.igs-settings-section-head>.igs-asset-zip:hover,.igs-settings-section-head>.igs-asset-zip:focus-visible{background:transparent;color:var(--igs-settings-ink);outline:none}
/* 「多选 · 打包下载 · ＋」同一行的文字链接，之间用圆点隔开。 */
.igs-settings-section-head>.igs-asset-select-toggle{margin-left:auto;height:28px;padding:0 4px;background:transparent;color:var(--igs-settings-ink-3)}
.igs-settings-section-head>.igs-asset-select-toggle:hover,.igs-settings-section-head>.igs-asset-select-toggle:focus-visible{background:transparent;color:var(--igs-settings-ink);outline:none}
.igs-settings-section-head>.igs-asset-select-toggle.is-on{background:transparent;color:var(--igs-settings-accent)}
.igs-settings-section-head>.igs-asset-select-toggle+.igs-asset-zip{margin-left:0}
.igs-settings-section-head>.igs-asset-select-toggle::after,.igs-settings-section-head>.igs-asset-zip:has(+.igs-add-menu)::after{content:"·";margin-left:8px;color:var(--igs-settings-ink-4)}
.igs-settings-sub{display:flex;flex-direction:column;gap:12px;min-width:0;margin-left:6px;padding:2px 0 2px 14px;border-left:2px solid var(--igs-settings-highlight)}
[data-image-pane="source"] .igs-settings-sub:not(details):not([data-image-source="nai"]):not([data-model-profiles]):not([data-image-feature="consistency"]){margin-left:0;padding-left:0;border-left:0}
.igs-artist-lib-row{display:flex;align-items:center;gap:8px;min-width:0}
.igs-artist-lib-row>.igs-settings-field{flex:1 1 auto;min-width:0}
.igs-artist-lib-row.is-labeled{align-items:flex-end}
.igs-artist-lib-row>.igs-settings-action{flex:0 0 auto;height:30px;padding:0 10px}
.igs-link-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 6px;margin-top:-4px;font-size:11px;line-height:16px;color:var(--igs-settings-ink-4)}
.igs-link-btn{border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.igs-link-btn:hover,.igs-link-btn:focus-visible{color:var(--igs-settings-ink);outline:none}
.igs-settings-group{display:flex;flex-direction:column;gap:8px;min-width:0}
.igs-settings-group+.igs-settings-group{padding-top:12px;border-top:1px solid var(--igs-settings-line)}
.igs-settings-subhead{font-size:12px;line-height:18px;font-weight:500;color:var(--igs-settings-ink-2)}
.igs-settings-field{display:flex;flex-direction:column;gap:6px;min-width:0;font-size:12px;color:var(--igs-settings-ink-3)}
.igs-settings-field em{font-style:normal;font-size:11px;color:var(--igs-settings-ink-4);line-height:1.5}
.igs-status-hud-tables{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}
.igs-status-hud-tables>em{display:block;flex-basis:100%;margin-top:2px}
.igs-table-pick{min-width:0;max-width:100%;height:32px;display:inline-flex;align-items:center;gap:7px;padding:0 9px;border:0;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field);color:var(--igs-settings-ink-2);font:inherit;font-size:12px;cursor:pointer}
.igs-table-pick>i{width:12px;height:12px;box-sizing:border-box;border:1px solid var(--igs-settings-line-strong);border-radius:var(--igs-settings-radius-small);background:transparent;flex-shrink:0}
.igs-table-pick>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.igs-table-pick:hover,.igs-table-pick:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-table-pick.is-on{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent)}
.igs-table-pick.is-on>i{border-color:var(--igs-settings-on-accent);background:var(--igs-settings-on-accent)}
.igs-table-pick.is-missing{opacity:.66}
/* 输入框不用四边描线分块，靠底色加一条底部浅线（部分主题的 line 是 transparent，所以直接混 ink）。 */
.igs-settings-field input,.igs-settings-field select,.igs-stats-hero-actions>select,.igs-settings-field textarea{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid color-mix(in srgb,var(--igs-settings-ink) 16%,transparent);background:var(--igs-settings-field);color:var(--igs-settings-ink);border-radius:var(--igs-settings-radius-control);padding:8px 10px;font:inherit;font-size:13px;line-height:1.5;outline:none;transition:background-color .14s ease,border-color .14s ease}
.igs-settings-range{display:flex;align-items:center;gap:10px;min-width:0;width:100%}
.igs-settings-field .igs-settings-range input[type="range"]{min-width:0;flex:1;height:36px;padding:0 8px;cursor:pointer;accent-color:var(--igs-settings-accent)}.igs-settings-range output{flex:none;min-width:3.5em;text-align:right;color:var(--igs-settings-ink-2);font-size:12px}
.igs-settings-field option,.igs-stats-hero-actions>select option{background:var(--igs-settings-panel);color:var(--igs-settings-ink)}
.igs-settings-field input[type="color"]{width:42px;height:36px;padding:3px;border-radius:var(--igs-settings-radius-small);cursor:pointer}
.igs-settings-field input[type="color"]::-webkit-color-swatch-wrapper{padding:0}
.igs-settings-field input[type="color"]::-webkit-color-swatch{border:0;border-radius:var(--igs-settings-radius-small)}
.igs-settings-field textarea{min-height:132px;resize:vertical;line-height:1.55;font-family:ui-monospace,Consolas,monospace}
.igs-settings-field input:focus,.igs-settings-field select:focus,.igs-stats-hero-actions>select:focus,.igs-settings-field textarea:focus{border-bottom-color:var(--igs-settings-accent);background:var(--igs-settings-highlight)}
.igs-settings-field input:disabled,.igs-settings-field select:disabled,.igs-settings-field textarea:disabled{opacity:.5;cursor:not-allowed}
.igs-settings-secret{display:flex;align-items:center;gap:8px}
.igs-settings-secret input{flex:1;min-width:0}
.igs-settings-secret-toggle{height:36px;min-width:52px;border:0;background:var(--igs-settings-field);color:var(--igs-settings-ink-3);border-radius:var(--igs-settings-radius-control);font:inherit;font-size:12px;cursor:pointer}
.igs-settings-secret-toggle:hover,.igs-settings-secret-toggle:focus-visible{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent);outline:none}
.igs-settings-model{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:8px;width:100%;align-items:center}
.igs-settings-model-row{display:contents}
.igs-settings-model input{height:36px;min-width:0}
.igs-settings-model select{grid-column:1/-1;height:36px}
.igs-settings-model select:disabled{opacity:.55;cursor:not-allowed}
.igs-settings-kind-model{grid-template-columns:minmax(0,1fr) 36px;gap:6px}
.igs-settings-kind-model select{grid-column:auto;width:36px;padding:0;color:transparent;cursor:pointer;-webkit-appearance:none;appearance:none;background:var(--igs-settings-field) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") center/14px no-repeat}
.igs-settings-kind-model select option{color:#222;background:#fff}
.igs-settings-inline-action{width:96px;height:36px;padding:0 10px;white-space:nowrap}
.igs-settings-action.is-active,.igs-settings-inline-action.is-active{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent);box-shadow:none}
.igs-settings-action[disabled],.igs-settings-inline-action[disabled]{opacity:.55;cursor:not-allowed;pointer-events:none}
.igs-segmented-field .igs-settings-field{width:100%}
.igs-segmented{--igs-segment-pad:clamp(0px,calc(2cqi - 5px),6px);--igs-segment-gap:clamp(0px,calc(1.5cqi - 4px),5px);--igs-segment-font:clamp(9px,calc(5px + 1.5cqi),12px);--igs-segment-icon:clamp(8px,calc(3px + 2cqi),15px);container-type:inline-size;height:40px;display:grid;grid-template-columns:repeat(var(--igs-segment-count,3),minmax(0,1fr));align-items:center;gap:2px;padding:4px;box-sizing:border-box;border:0;background:var(--igs-settings-field);border-radius:var(--igs-settings-radius-control);position:relative;overflow:hidden}
.igs-segmented-indicator{display:none}
.igs-segmented-btn{box-sizing:border-box;width:100%;height:32px;min-width:0;margin:0;padding:0 var(--igs-segment-pad);position:relative;z-index:1;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;color:var(--igs-settings-ink-3);font:inherit;font-size:var(--igs-segment-font);line-height:18px;font-weight:500;letter-spacing:0;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:var(--igs-segment-gap);overflow:hidden;transition:background-color .14s ease,color .14s ease}
.igs-segmented-btn-icon{width:var(--igs-segment-icon);height:var(--igs-segment-icon);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:currentColor}
.igs-segmented-btn-icon svg{width:100%;height:100%;display:block}
.igs-segmented-btn-label{display:block;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.igs-segmented-btn:hover{background:var(--igs-settings-highlight);color:var(--igs-settings-ink)}
.igs-segmented-btn:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-segmented-btn.is-active{background:var(--igs-settings-raised);color:var(--igs-settings-ink);text-shadow:none}
#igs-unified-settings .igs-segmented-field .igs-segmented{display:grid;grid-template-columns:repeat(var(--igs-segment-count,3),minmax(0,1fr))}
#igs-unified-settings .igs-segmented-field .igs-segmented>.igs-segmented-btn{width:100%;min-width:0;max-width:none;flex:1 1 0;justify-self:stretch;margin:0}
@media (max-width:640px){#igs-unified-settings .igs-open-mode-field .igs-segmented,#igs-unified-settings .igs-play-mode-field .igs-segmented{height:auto;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:2px}}
.igs-switch{height:38px;display:flex;align-items:center;gap:10px;border:0;background:var(--igs-settings-field);color:var(--igs-settings-ink-2);border-radius:var(--igs-settings-radius-control);padding:0 12px;cursor:pointer;text-align:left;font:inherit;font-size:13px;transition:background-color .14s ease,color .14s ease}
.igs-switch:hover,.igs-switch:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-switch-note,.igs-segmented-btn-note{margin-left:6px;font-size:11px;font-weight:400;color:var(--igs-settings-ink-4)}
.igs-switch i{width:30px;height:18px;border-radius:5px;transition:background-color .18s ease;background:var(--igs-settings-line-strong);position:relative;flex-shrink:0}
.igs-switch i:after{content:"";position:absolute;width:14px;height:14px;top:2px;left:2px;border-radius:3px;transition:left .18s ease;background:var(--igs-settings-knob)}
.igs-switch.is-on{color:var(--igs-settings-ink);background:var(--igs-settings-highlight)}
.igs-switch.is-on i{background:var(--igs-settings-accent)}
.igs-switch.is-on i:after{left:14px;background:var(--igs-settings-on-accent)}
.igs-switch[disabled]{opacity:.5;cursor:not-allowed;pointer-events:none}
.igs-source-filter{grid-column:1/-1;padding:14px 16px 16px;border:0;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-surface);display:flex;flex-direction:column;gap:14px;min-width:0;max-width:100%;box-sizing:border-box}
.igs-source-filter-title{font-size:13px;line-height:20px;font-weight:600;letter-spacing:.04em;color:var(--igs-settings-ink)}
details.igs-log-calc>summary{cursor:pointer;list-style:none}
details.igs-log-calc>summary::-webkit-details-marker{display:none}
details.igs-log-calc>summary::after{content:"";display:inline-block;width:5px;height:5px;margin:0 0 3px 8px;border-right:1.5px solid var(--igs-settings-ink-3);border-bottom:1.5px solid var(--igs-settings-ink-3);transform:rotate(-45deg);transition:transform .15s;vertical-align:middle}
details.igs-log-calc[open]>summary::after{transform:rotate(45deg)}
details.igs-log-calc>.igs-source-filter-note{padding-left:14px}
.igs-source-filter-note{font-size:11px;line-height:16px;font-weight:400;color:var(--igs-settings-ink-4);overflow-wrap:anywhere}
.igs-tts-voice-lib{display:flex;flex-direction:column;gap:6px}
.igs-tts-voice-lib .igs-asset-folder-bar>span:first-child{display:inline-flex;align-items:center;gap:6px}
.igs-tts-voice-list{display:flex;flex-direction:column;gap:6px;min-width:0}
.igs-asset-folder>.igs-tts-voice-list{margin-top:4px}
.igs-tts-voice-item{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) 96px auto;align-items:center;gap:6px;min-width:0}
.igs-tts-voice-item>.igs-asset-move{flex:1 1 0;cursor:text}
.igs-tts-voice-item>.igs-asset-move[data-voice-part="id"]{flex-grow:2}
.igs-tts-voice-tools{display:flex;align-items:center;gap:4px}
.igs-tts-voice-item>.igs-tts-voice-language{width:100%;min-width:0;padding:0 8px}
@media(max-width:640px){.igs-tts-voice-item{grid-template-columns:minmax(0,1fr) 92px auto}.igs-tts-voice-item>[data-voice-part="id"]{grid-column:1/-1;grid-row:2}.igs-tts-voice-language{grid-column:2;grid-row:1}.igs-tts-voice-tools{grid-column:3;grid-row:1}}
.igs-tts-voice-actions{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}
#igs-unified-settings{--igs-compact-h:30px}
.igs-tts-voice-actions>.igs-settings-inline-action{width:auto;min-width:0;height:var(--igs-compact-h);padding:0 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1}
@media (max-width:520px){.igs-tts-voice-actions{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr))}}
.igs-settings-section-head>.igs-settings-inline-action{width:auto;min-width:72px;height:30px;padding:0 12px}
.igs-tts-switches{display:flex;flex-wrap:wrap;gap:6px}
.igs-tts-switches>.igs-switch{flex:1 1 auto}
@media (max-width:520px){.igs-tts-switches{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.igs-tts-switches>.igs-switch{height:auto;min-height:38px;padding-top:6px;padding-bottom:6px;white-space:normal;line-height:1.25}}
.igs-tts-inline{flex-direction:row;align-items:center;justify-content:space-between;gap:10px}
.igs-tts-inline>span:first-child{flex:0 0 auto}
.igs-tts-inline-control{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:0 1 70%;min-width:0}
.igs-tts-inline-control>select{flex:1 1 auto;min-width:0}
.igs-tts-inline-control>.igs-table-pick{flex:0 0 auto}
.igs-tts-pool{display:flex;flex-wrap:wrap;gap:6px;max-height:168px;overflow-y:auto}
.igs-tts-pool-groups{display:flex;flex-direction:column;max-height:240px;overflow-y:auto}
.igs-tts-pool-groups .igs-tts-pool{max-height:none;overflow:visible}
.igs-tts-pool-groups>.igs-asset-folder{flex-shrink:0}
.igs-tts-voice-search{display:flex;flex-direction:column;gap:6px;min-width:0;width:100%}
.igs-char-voice-main>.igs-tts-voice-search,.igs-tts-inline-control>.igs-tts-voice-search{flex:1;min-width:0}
.igs-tts-voice-search>input,.igs-tts-voice-search>select{width:100%;min-width:0}
.igs-tts-voice-search [hidden]{display:none}
.igs-tts-voice-search-row{display:flex;align-items:center;gap:6px;min-width:0}
.igs-tts-voice-search-row>select{flex:1 1 auto;min-width:0}
.igs-tts-voice-search-fold{flex:0 0 auto}
.igs-tts-voice-search-fold>summary{list-style:none;cursor:pointer}
.igs-tts-voice-search-fold>summary::-webkit-details-marker{display:none}
.igs-tts-voice-search-fold[open]>summary{background:var(--igs-settings-field)}
.igs-tts-voice-search[data-tts-voice-search-kind="select"]:not(:has(.igs-tts-voice-search-fold[open]))>input{display:none}
.igs-tts-voice-list>.igs-table-pick{width:100%;flex:0 0 auto;justify-content:flex-start;text-align:left}
.igs-tts-voice-select-bar{flex-wrap:wrap}
.igs-artist-lib-row>.igs-tts-pool{flex:1 1 auto;min-width:0}
.igs-wi-entries{display:flex;flex-direction:column;gap:4px;min-width:0;max-height:240px;overflow-y:auto}
.igs-wi-entries>.igs-table-pick{width:100%;flex:0 0 auto;justify-content:flex-start;text-align:left}
.igs-card-skin-note{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:-6px}
.igs-source-filter-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px 14px;min-width:0;align-items:end}
.igs-settings-grid[data-reader-pane="text"] .igs-reader-text-effect-options{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;min-width:0;align-items:end}
.igs-reader-text-effect-options>.igs-settings-field{min-width:0}
.igs-settings-grid[data-reader-pane="dialog"] .igs-gradient-veil-settings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px;min-width:0}
.igs-source-filter textarea{min-height:76px}
.igs-stats-custom-row{align-items:center;text-align:center}
.igs-stats-custom-row>.igs-mood-word-list{justify-content:center}
.igs-stats-custom-row .igs-btn-mgr-icon{min-width:28px;min-height:28px;font:inherit;font-size:16px;line-height:1;color:var(--igs-settings-ink-2)}
[data-stats-prompt] .igs-settings-full>textarea{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid color-mix(in srgb,var(--igs-settings-ink) 16%,transparent);background:var(--igs-settings-field);color:var(--igs-settings-ink);border-radius:var(--igs-settings-radius-control);padding:8px 10px;font:inherit;font-size:13px;line-height:1.55;font-family:ui-monospace,Consolas,monospace;min-height:132px;resize:vertical;outline:none}
[data-stats-prompt] .igs-settings-full>textarea:focus{border-bottom-color:var(--igs-settings-accent);background:var(--igs-settings-highlight)}
[data-image-prompt-panel]{min-width:0}
.igs-settings-actions,[data-image-prompt-panel] .igs-image-prompt-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}
.igs-settings-actions>.igs-settings-action{flex:0 0 auto;white-space:nowrap}
[data-image-prompt-panel] details>summary{overflow-wrap:anywhere}
.igs-image-prompt-stack{display:flex;flex-direction:column;gap:14px;min-width:0}
.igs-settings-field textarea.igs-image-prompt-text{font-family:inherit;line-height:1.7}
/* 数值页「同步到数据库表格」的四个模板按钮：两列等宽，文字不折行。 */
.igs-stats-template-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.igs-stats-template-actions>.igs-settings-action{min-width:0;padding:0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* 数值页「我的角色」：数值一格一项（名在上、数在下），按钮两两并排。 */
.igs-stats-hero-grid,.igs-stats-hero-grid.is-attrs,.igs-stats-hero-grid.is-skills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 16px}
.igs-stats-hero-cell{position:relative;display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:2px 0 2px 10px;min-width:0}
.igs-stats-hero-cell::before{content:"";position:absolute;left:0;top:4px;bottom:4px;width:2px;background:var(--igs-settings-accent)}
.igs-stats-hero-cell>span{min-width:0;font-size:13px;line-height:20px;color:var(--igs-settings-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igs-stats-hero-cell>b{flex-shrink:0;font-size:13px;line-height:20px;font-weight:500;color:var(--igs-settings-ink);font-variant-numeric:tabular-nums}
.igs-stats-hero-cell>b>small{margin-left:3px;font-size:11px;font-weight:400;color:var(--igs-settings-ink-4)}
.igs-stats-hero-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.igs-stats-hero-actions>.igs-settings-action{min-width:0;padding:0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igs-stats-hero-actions.is-three{grid-template-columns:repeat(3,minmax(0,1fr))}
.igs-stats-hero-actions>.igs-settings-action:only-child,.igs-stats-hero-actions>.igs-settings-action.is-wide{grid-column:1/-1}
.igs-stats-hero-actions>select{min-width:0;height:34px;padding:0 8px;text-overflow:ellipsis;cursor:pointer}
.igs-stats-skill-ops{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);height:auto;padding:0;gap:8px;background:transparent;overflow:visible}
.igs-stats-skill-ops>.igs-segmented-btn{height:34px;background:var(--igs-settings-raised);color:var(--igs-settings-ink-2)}
.igs-stats-skill-ops>.igs-segmented-btn:hover,.igs-stats-skill-ops>.igs-segmented-btn:focus-visible{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent)}
/* 数值页「存档与记录」的角色卡：名字、阶段一行，数值格同「我的角色」，按钮两两并排。 */
.igs-stats-person{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px 0;border-bottom:1px solid var(--igs-settings-field)}
.igs-stats-person:last-of-type{border-bottom:0}
.igs-stats-person-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px;min-width:0}
.igs-stats-person-head>b{font-size:14px;font-weight:600;color:var(--igs-settings-ink);overflow-wrap:anywhere}
.igs-stats-person-head>span{font-size:12px;color:var(--igs-settings-ink-4)}
.igs-stats-person-head>em{margin-left:auto;font-style:normal;font-size:11px;color:var(--igs-settings-accent)}
details.igs-stats-person{display:block;margin-top:6px;padding:0;border-bottom:0}
details.igs-stats-person>summary:has(em)::after{margin-left:0}
details.igs-stats-person[open]>:not(summary){margin:8px 12px 0}
details.igs-stats-person details.igs-settings-advanced{background:transparent;border-top:1px solid var(--igs-settings-raised);border-radius:0}
details.igs-stats-person details.igs-settings-advanced>summary{padding-left:0;padding-right:0}
/* 特质胶囊：只显示已挂的；点开说明，「+」按分组添加。底色复用 .igs-mood-review-chip。 */
.igs-stats-sec{display:flex;flex-direction:column;gap:8px;min-width:0}
.igs-stats-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:30px;font-size:13px;color:var(--igs-settings-ink-2)}
.igs-stats-sec-head>b{font-weight:600;color:var(--igs-settings-ink)}
.igs-stats-sec-head>em{font-style:normal;font-size:12px;color:var(--igs-settings-ink-4);font-variant-numeric:tabular-nums}
.igs-stats-sec-head:has(>em.is-inline){justify-content:flex-start}
.igs-settings-action.is-small{height:30px;padding:0 12px;flex:0 0 auto;white-space:nowrap}
.igs-trait-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.igs-trait-toggle{position:absolute;opacity:0;width:0;height:0;margin:0;pointer-events:none}
.igs-mood-review-chip.igs-trait-chip{box-sizing:border-box;height:28px;padding:0 10px;line-height:28px;font-size:12px;border:0;cursor:pointer;user-select:none;order:1}
.igs-trait-chip>b{font-weight:500;letter-spacing:0}
.igs-trait-chip.is-add{justify-content:center;width:28px;padding:0;font-size:16px;color:var(--igs-settings-ink-2)}
.igs-trait-chip.is-off{opacity:.45;cursor:default}
.igs-trait-chip.is-dim{background:var(--igs-settings-panel);color:var(--igs-settings-ink-4);cursor:default}
.igs-trait-chip.is-pick{cursor:pointer;font:inherit;font-size:12px;order:0}
.igs-trait-chip.is-pick:hover,.igs-trait-chip.is-pick:focus-visible{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent);outline:none}
.igs-trait-chip small{font-size:11px;color:var(--igs-settings-ink-4)}
.igs-trait-chip.is-pick:hover small,.igs-trait-chip.is-pick:focus-visible small{color:inherit}
.igs-trait-toggle:checked+.igs-trait-chip{background:var(--igs-settings-raised);color:var(--igs-settings-ink)}
.igs-trait-toggle:focus-visible+.igs-trait-chip{outline:1px solid var(--igs-settings-accent)}
.igs-trait-body,.igs-stats-card{box-sizing:border-box;flex-direction:column;gap:6px;min-width:0;padding:10px 12px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field);font-size:12px;line-height:1.6;color:var(--igs-settings-ink-2)}
.igs-trait-body{display:none;order:2;flex:1 1 100%}
.igs-stats-card{display:flex}
.igs-trait-toggle:checked+.igs-trait-chip+.igs-trait-body{display:flex}
.igs-trait-body>p,.igs-stats-card>p{margin:0;overflow-wrap:anywhere}
.igs-trait-card-head{display:flex;align-items:center;gap:6px;min-width:0;min-height:30px}
.igs-trait-card-head>b{font-size:13px;font-weight:600;color:var(--igs-settings-ink);overflow-wrap:anywhere}
.igs-trait-card-head>span{color:var(--igs-settings-ink-4)}
.igs-trait-card-head>.igs-settings-action{margin-left:auto}
.igs-trait-drops{display:flex;flex-wrap:wrap;gap:8px}
.igs-trait-body.is-add{padding:6px 12px}
.igs-trait-panel{display:flex;flex-direction:column;gap:2px;min-width:0}
summary.igs-stats-person-head{flex-wrap:nowrap;align-items:center}
summary.igs-stats-person-head>b,summary.igs-stats-person-head>span{flex:0 0 auto;white-space:nowrap}
.igs-person-chips{display:inline-flex;align-items:center;gap:4px;flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap}
.igs-person-chips .igs-trait-chip{height:20px;line-height:20px;padding:0 6px;font-size:11px;flex:0 0 auto}
.igs-person-more{font-size:11px;color:var(--igs-settings-ink-4);flex:0 0 auto}
details.igs-stats-person details.igs-edit-fold>:not(summary){margin-left:0;margin-right:0}
details.igs-stats-person details.igs-edit-fold>summary{padding-left:0}
.igs-edit-fold{display:block}
.igs-edit-fold>.igs-stats-sec,.igs-edit-fold>.igs-stats-hero-actions,.igs-edit-fold>.igs-settings-field{margin-top:10px}
/* 酒馆全局 input[type=checkbox]:not(#nothing) 会给勾选框尺寸与外边距，隐藏的开关要压过它，否则在卡片里占位 */
#igs-unified-settings input.igs-edit-toggle:not(#igs-none),#igs-unified-settings input.igs-trait-toggle:not(#igs-none){display:none}
.igs-person-chips .igs-trait-chip{order:0}
.igs-edit-tags{display:flex;flex-wrap:wrap;gap:6px;min-width:0}
.igs-edit-empty{font-size:12px;color:var(--igs-settings-ink-4)}
.igs-trait-chip.is-tag{cursor:default}
.igs-edit-card{display:flex;flex-direction:column;box-sizing:border-box;min-width:0;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-highlight);padding:2px 12px}
.igs-edit-row{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;padding:10px 0;border-bottom:1px solid var(--igs-settings-raised)}
.igs-edit-main{display:flex;flex-direction:column;gap:2px;min-width:0;font-size:12px;line-height:1.5;color:var(--igs-settings-ink-3)}
.igs-edit-main>b{font-size:13px;font-weight:600;color:var(--igs-settings-ink)}
.igs-edit-main>span{overflow-wrap:anywhere}
.igs-edit-ops{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;flex:0 0 auto;max-width:50%}
.igs-edit-note{display:inline-flex;align-items:center;justify-content:flex-end;box-sizing:border-box;min-width:52px;height:30px;padding:0 12px;font-size:12px;color:var(--igs-settings-ink-4)}
.igs-edit-card .igs-settings-action{background:var(--igs-settings-raised)}
.igs-edit-card .igs-settings-action:hover{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent)}
.igs-edit-add{display:flex;align-items:center;min-height:40px;border:0;background:transparent;color:var(--igs-settings-ink-2);font:inherit;font-size:13px;cursor:pointer;text-align:left;padding:0}
.igs-edit-add:hover{color:var(--igs-settings-ink)}
.igs-edit-add.is-off{opacity:.45;cursor:default}
.igs-edit-row.is-off{opacity:.45}
.igs-add-fold>summary{list-style:none}.igs-add-fold>summary::-webkit-details-marker{display:none}.igs-add-fold[open]>summary.igs-edit-add{color:var(--igs-settings-accent)}
.igs-edit-card .igs-trait-panel{display:none;padding-bottom:6px}
.igs-edit-row:last-of-type{border-bottom:1px solid var(--igs-settings-raised)}
.igs-edit-card .igs-add-fold[open]>.igs-trait-panel{display:flex}
.igs-edit-card .igs-trait-pick .igs-trait-chip{background:var(--igs-settings-raised)}
.igs-trait-limits{padding:4px 0;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-edit-main>.igs-status-src{font-size:11px;color:var(--igs-settings-ink-4)}
.igs-cycle-box{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:0 0 10px;border-bottom:1px solid var(--igs-settings-raised)}
.igs-cycle-row{border-bottom:0;padding-bottom:6px}
@media (max-width:520px){.igs-status-row{flex-wrap:wrap}.igs-status-row>.igs-edit-main{flex:1 1 100%}.igs-status-row>.igs-edit-ops{max-width:100%;flex:1 1 100%;justify-content:flex-start}}
.igs-world-pick{display:flex;flex-wrap:wrap;gap:6px}
.igs-world-pick .igs-settings-action.is-on{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent)}
details.igs-stats-person .igs-stats-hero-actions>.igs-settings-action,.igs-edit-fold>.igs-stats-hero-actions>.igs-settings-action{background:var(--igs-settings-raised)}
details.igs-stats-person .igs-stats-hero-actions>.igs-settings-action:hover,.igs-edit-fold>.igs-stats-hero-actions>.igs-settings-action:hover{background:var(--igs-settings-accent)}
.igs-trait-group>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px;font-size:12px;color:var(--igs-settings-ink-2);cursor:pointer;user-select:none}
.igs-trait-group>summary>b{font-weight:500}
.igs-trait-group>summary>span,.igs-trait-count{font-size:11px;color:var(--igs-settings-ink-4);font-variant-numeric:tabular-nums}
.igs-trait-pick{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 8px}
.igs-trait-pick .igs-trait-chip{background:var(--igs-settings-highlight)}
.igs-trait-progress{display:flex;flex-direction:column;gap:6px;font-size:12px;color:var(--igs-settings-ink-2)}
.igs-trait-progress progress{width:100%;height:4px;border:0;border-radius:2px;appearance:none;background:var(--igs-settings-field)}
.igs-trait-progress progress::-webkit-progress-bar{background:var(--igs-settings-field);border-radius:2px}
.igs-trait-progress progress::-webkit-progress-value{background:var(--igs-settings-accent);border-radius:2px}
.igs-trait-progress progress::-moz-progress-bar{background:var(--igs-settings-accent);border-radius:2px}
[data-image-prompt-panel] .igs-segmented{height:var(--igs-compact-h);padding:2px}
[data-image-prompt-panel] .igs-segmented-btn{height:calc(var(--igs-compact-h) - 4px)}
.igs-image-prompt-row-name{flex:0 1 auto;min-width:0;font-size:13px;color:var(--igs-settings-ink-2);overflow-wrap:anywhere}
.igs-image-prompt-order-btns{display:flex;gap:6px;margin-left:auto}
.igs-image-prompt-order-btns>.igs-settings-inline-action{width:auto;min-width:56px;height:30px}
.igs-image-prompt-range-row{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--igs-settings-ink-2)}
.igs-image-prompt-range-row>span{flex:1 1 auto;min-width:0}

.igs-dna-editor{margin:6px 0;min-width:0}
.igs-dna-summary{cursor:pointer;font-size:12px;color:var(--igs-settings-ink);opacity:.78;user-select:none}
.igs-dna-protocol{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;margin:4px 0;font-size:12px}
.igs-dna-ai-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:2px 0 4px;min-width:0}
.igs-dna-editor>.igs-dna-ai-bar{margin:8px 0 6px}
.igs-dna-ai-bar .igs-outfit-muted{flex:1 1 180px;min-width:0;line-height:1.45}
.igs-dna-ai-bar>.igs-dna-ai-btn,.igs-pref-actions>.igs-pref-btn{display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;height:32px;padding:0 12px;margin:0;flex:0 0 auto;white-space:nowrap;box-sizing:border-box;line-height:1}
.igs-pref-upload-btn{position:relative}
.igs-pref-file-input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;opacity:0;pointer-events:none}
.igs-pref-box{margin-top:10px;padding:10px;border:1px solid var(--igs-settings-border);border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-field);display:grid;gap:7px;min-width:0}
.igs-pref-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.igs-pref-title{font-size:12px;font-weight:600;color:var(--igs-settings-ink)}
.igs-pref-badge{font-size:11px;padding:1px 7px;border-radius:999px;background:var(--igs-settings-border);color:var(--igs-settings-ink-2)}
.igs-pref-badge.is-on{background:color-mix(in srgb,var(--igs-settings-accent) 18%,transparent);color:var(--igs-settings-accent)}
.igs-pref-hint,.igs-pref-warn{font-size:11px;line-height:1.45;color:var(--igs-settings-ink-3)}
.igs-pref-warn{color:var(--igs-settings-danger,#d9534f)}
.igs-pref-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.igs-pref-body{display:grid;gap:8px;padding-top:4px;border-top:1px dashed var(--igs-settings-border)}
.igs-pref-preview-row{display:flex;align-items:flex-start;gap:10px;min-width:0}
.igs-pref-thumb{width:56px;height:74px;border-radius:6px;object-fit:cover;flex-shrink:0;border:1px solid var(--igs-settings-border);background:var(--igs-settings-surface)}
.igs-pref-thumb.is-empty{display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--igs-settings-ink-3)}
.igs-pref-controls{flex:1;min-width:0;display:grid;gap:6px}
.igs-pref-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--igs-settings-ink);cursor:pointer;line-height:1.35}
.igs-pref-scopes{display:flex;flex-wrap:wrap;gap:10px}
.igs-pref-chips{display:flex;flex-wrap:wrap;gap:5px}
.igs-pref-chip{padding:3px 9px;font-size:11px;border-radius:999px;border:1px solid var(--igs-settings-border);background:var(--igs-settings-surface);color:var(--igs-settings-ink-2);cursor:pointer}
.igs-pref-chip.is-active{border-color:var(--igs-settings-accent);background:color-mix(in srgb,var(--igs-settings-accent) 14%,transparent);color:var(--igs-settings-accent);font-weight:600}
.igs-pref-sliders{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.igs-pref-slider{display:grid;gap:3px;font-size:11px;color:var(--igs-settings-ink-2)}
.igs-pref-slider input[type=range]{width:100%}
.igs-dna-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:6px;min-width:0}
.igs-dna-field{display:grid;gap:4px;min-width:0}
.igs-dna-field.is-wide{grid-column:1/-1}
.igs-dna-input{width:100%;box-sizing:border-box;min-height:44px;resize:vertical;line-height:1.5}
@media (max-width:640px){.igs-dna-fields{grid-template-columns:minmax(0,1fr)}}
details.igs-settings-sub>summary{cursor:pointer;font-size:12px;color:var(--igs-settings-ink);opacity:.78;user-select:none}
details.igs-settings-sub[open]>summary{margin-bottom:4px}
/* 「高级」折叠区自带底色框：不再继承 .igs-settings-sub 的左竖线、左外边距与 flex 间距（会叠成双竖线和标题下的大空白）。 */
details.igs-settings-advanced{display:block;margin-top:4px;margin-left:0;padding:0;border-left:0;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-field)}
details.igs-settings-advanced[open]{padding-bottom:12px}
details.igs-settings-advanced>summary{display:flex;align-items:center;gap:8px;padding:9px 12px;font-size:12px;font-weight:500;color:var(--igs-settings-ink-2);opacity:1;cursor:pointer;user-select:none;line-height:20px;list-style:none}
details.igs-settings-advanced[open]>summary{margin-bottom:0}
details.igs-settings-advanced>summary::-webkit-details-marker{display:none}
details.igs-settings-advanced>summary::after{content:"";flex-shrink:0;width:6px;height:6px;margin-left:auto;border-right:1.5px solid var(--igs-settings-ink-3);border-bottom:1.5px solid var(--igs-settings-ink-3);transform:rotate(-45deg);transition:transform .15s}
details.igs-settings-advanced[open]>summary::after{transform:rotate(45deg)}
details.igs-settings-advanced>:not(summary){margin-left:12px;margin-right:12px}
details.igs-settings-advanced>:not(summary){margin-top:8px}
details.igs-settings-advanced>.igs-switch,details.igs-settings-advanced>.igs-settings-field{width:calc(100% - 24px);box-sizing:border-box}
details.igs-settings-advanced>.igs-settings-inline-action{display:block;width:auto;min-width:96px}
.igs-perf-item .igs-switch{height:38px;padding:0;background:transparent}
.igs-perf-item .igs-switch:hover,.igs-perf-item .igs-switch:focus-visible,.igs-perf-item .igs-switch.is-on{background:transparent}
.igs-perf-presets.is-compact{margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--igs-settings-line,rgba(128,128,128,.18))}
.igs-key-title,.igs-key-block>.igs-settings-field>span{font-size:13px;line-height:20px;font-weight:600;letter-spacing:.04em;color:var(--igs-settings-ink)}
.igs-perf-presets.is-compact .igs-key-title{margin:0 0 6px}
.igs-key-block{grid-column:1/-1;padding:0 0 14px;border-bottom:1px solid var(--igs-settings-line,rgba(128,128,128,.18))}
.igs-perf-presets .igs-key-block{padding:0;border-bottom:0}
.igs-perf-presets.is-compact .igs-perf-preset{height:30px;font-size:12px}
.igs-perf-presets-note{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:4px;font-size:11px;line-height:1.4;color:var(--igs-settings-ink-4)}
.igs-perf-undo{border:0;background:transparent;padding:0;font:inherit;color:var(--igs-settings-ink-3);text-decoration:underline;cursor:pointer}
.igs-perf-preset-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;padding:3px;background:var(--igs-settings-field);border-radius:var(--igs-settings-radius-control)}
.igs-perf-preset{height:34px;min-width:0;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;color:var(--igs-settings-ink-3);font:inherit;font-size:13px;white-space:nowrap;cursor:pointer;transition:background-color .14s ease,color .14s ease}
.igs-perf-preset:hover,.igs-perf-preset:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-perf-preset.is-active{background:var(--igs-settings-raised);color:var(--igs-settings-ink);font-weight:600}
.igs-source-filter.igs-perf-group{padding:0;gap:0}
.igs-perf-group>details>summary{display:flex;align-items:center;gap:10px;min-width:0;padding:14px 16px;cursor:pointer;list-style:none;user-select:none}
.igs-perf-group>details>summary::-webkit-details-marker{display:none}
.igs-perf-group>details>summary::after{content:"";flex-shrink:0;width:6px;height:6px;margin:0 2px 0 auto;border-right:1.5px solid var(--igs-settings-ink-3);border-bottom:1.5px solid var(--igs-settings-ink-3);transform:rotate(-45deg);transition:transform .16s ease}
.igs-perf-group>details[open]>summary::after{transform:rotate(45deg)}
.igs-perf-group>details>summary>b{flex-shrink:0;font-size:13px;line-height:20px;font-weight:600;letter-spacing:.04em;color:var(--igs-settings-ink)}
.igs-perf-count{flex-shrink:0;padding:0 7px;border-radius:9px;background:var(--igs-settings-field);color:var(--igs-settings-ink-3);font-size:11px;line-height:18px;font-variant-numeric:tabular-nums}
.igs-perf-count.is-on{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent)}
.igs-perf-brief{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--igs-settings-ink-4)}
.igs-perf-group-body{display:flex;flex-direction:column;gap:8px;padding:0 16px 16px}
.igs-perf-group-body>.igs-settings-subhead{margin-top:6px;padding-top:10px;border-top:1px solid var(--igs-settings-line,rgba(128,128,128,.18))}
.igs-perf-group-body>.igs-settings-subhead:first-child{margin-top:0;padding-top:0;border-top:0}
.igs-text-style .igs-settings-row>.igs-settings-field:has(input[type=color]){flex:0 0 auto}
.igs-settings-group.igs-text-style-line{flex-direction:row;flex-wrap:wrap;align-items:center;column-gap:10px}
.igs-text-style-line>.igs-settings-subhead{flex:0 0 60px;margin:0}
.igs-text-style-line>.igs-settings-row{flex:1 1 0;min-width:0}
.igs-text-style-line>.igs-settings-row>.igs-settings-field>span:first-child{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.igs-text-style-line>.igs-switch,.igs-text-style-line>.igs-settings-field{flex:1 0 calc(100% - 70px);margin-left:70px}
.igs-text-style-line>.igs-custom-fonts{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:6px}
.igs-custom-fonts>.igs-settings-row:has(.igs-custom-font-upload){padding-right:52px}.igs-custom-fonts .igs-custom-font-upload{flex:1 1 auto;width:100%}
.igs-custom-fonts .igs-source-filter-note{margin:0}
.igs-system-role .igs-settings-row>.igs-settings-field:has(input[type=color]){flex:0 0 auto}
.igs-system-role .igs-settings-row>.igs-settings-field:first-child{flex:1 1 0;min-width:0}
.igs-system-role .igs-settings-row>.igs-settings-field>span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
details.igs-perf-more>summary{cursor:pointer;user-select:none}
.igs-perf-item{display:flex;flex-direction:column;gap:8px;min-width:0}
.igs-perf-item+.igs-perf-item{padding-top:8px;border-top:1px solid var(--igs-settings-line,rgba(128,128,128,.14))}
.igs-perf-item-head{display:flex;align-items:center;gap:10px;min-width:0}
.igs-perf-item-head>.igs-switch{flex:0 1 auto;min-width:0}
.igs-perf-item-head>.igs-settings-field{flex:1 1 auto;min-width:0}
@media (max-width:520px){.igs-perf-item-head:has(.igs-settings-range){flex-wrap:wrap}.igs-perf-item-head:has(.igs-settings-range)>.igs-settings-field{flex-basis:100%}}
.igs-perf-item-head>.igs-perf-item-label{flex:1 1 auto;min-width:0;height:38px;display:flex;align-items:center;padding:0 12px 0 40px;/* 40 = 开关轨道30 + 间距10（演出行内开关无内边距），无开关行的名称与有开关行左对齐 */font-size:13px;color:var(--igs-settings-ink-2)}
.igs-perf-item-icon{flex:0 0 18px;width:18px;height:18px;margin:0 16px 0 -34px;color:var(--igs-settings-ink-2)}
.igs-perf-item-hint{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-perf-item-more{flex:0 0 auto;position:relative;width:30px;height:30px;margin-left:auto;padding:0;border:0;border-radius:var(--igs-settings-radius-control);background:transparent;color:var(--igs-settings-ink-3);cursor:pointer}
.igs-perf-item-more:hover,.igs-perf-item-more.is-open{background:var(--igs-settings-field)}
.igs-perf-item-more::before{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:translate(-65%,-50%) rotate(-45deg);transition:transform .15s}
.igs-perf-item-more.is-open::before{transform:translate(-50%,-70%) rotate(45deg)}
.igs-prompt-entry-row{display:flex;align-items:center;gap:10px;width:100%;min-width:0;padding:6px 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.igs-prompt-entry+.igs-settings-subhead{margin-top:14px}
.igs-prompt-entry-name{flex:0 0 auto;font-size:13px;color:var(--igs-settings-ink-2)}
.igs-prompt-entry-chev{flex:0 0 auto;position:relative;width:14px;height:14px;color:var(--igs-settings-ink-3)}
.igs-prompt-entry-chev::before{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:translate(-65%,-50%) rotate(-45deg);transition:transform .15s}
.igs-prompt-entry-row.is-open .igs-prompt-entry-chev::before{transform:translate(-50%,-70%) rotate(45deg)}
.igs-prompt-entry-flags{display:flex;flex-wrap:wrap;gap:6px 16px}
.igs-prompt-entry textarea{min-height:120px;font-size:13px;line-height:1.5}
.igs-perf-item-body{display:flex;flex-direction:column;gap:10px;min-width:0;margin-left:6px;padding:2px 0 4px 14px;border-left:2px solid var(--igs-settings-highlight)}
/* 只有整段细项包在一层 sub 里时才去掉它的缩进（免得双重缩进）；挂在某个开关下的子项要保留缩进，才看得出从属。 */
.igs-perf-item-body>.igs-settings-sub:only-child{margin-left:0;padding-left:0;border-left:0}
.igs-perf-item-subhead{margin-top:4px;font-size:12px;font-weight:600;color:var(--igs-settings-ink-3)}
.igs-feed-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;min-width:0;padding-top:8px}
.igs-feed-card{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px 12px;border-radius:var(--igs-settings-radius-control);border:1px solid var(--igs-settings-line,rgba(128,128,128,.14));background:var(--igs-settings-field)}
.igs-feed-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
.igs-feed-name{display:flex;align-items:center;gap:8px;min-width:0;font-size:13px;font-weight:600;color:var(--igs-settings-ink)}
.igs-feed-dot{flex:0 0 auto;width:8px;height:8px;border-radius:50%;background:var(--igs-settings-accent)}
.igs-feed-card .igs-switch{flex:0 0 auto;height:30px;padding:0 8px;background:transparent}
.igs-feed-card textarea{width:100%;box-sizing:border-box;min-height:96px;resize:vertical;border:0;border-bottom:1px solid color-mix(in srgb,var(--igs-settings-ink) 16%,transparent);border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-bg,transparent);color:var(--igs-settings-ink);padding:8px 10px;font:inherit;font-size:12px;line-height:1.55;outline:none}
.igs-feed-card textarea:focus{border-bottom-color:var(--igs-settings-accent);background:var(--igs-settings-highlight)}
.igs-feed-card-foot{display:flex;justify-content:flex-end}
.igs-feed-card-foot .igs-settings-action{height:28px;padding:0 10px}
.igs-feed-card-foot .igs-settings-action:disabled{opacity:.4;cursor:default}
.igs-image-log-list{display:flex;flex-direction:column;gap:2px;max-height:420px;overflow:auto;padding:6px;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-field);font-family:ui-monospace,Consolas,monospace;font-size:12px;line-height:1.5;user-select:text}
.igs-image-log-item{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:8px;padding:3px 4px;border-radius:4px;color:var(--igs-settings-ink)}
.igs-image-log-time{opacity:.6;white-space:nowrap}
.igs-image-log-level{white-space:nowrap;font-weight:600}
.igs-image-log-msg{overflow-wrap:anywhere;white-space:pre-wrap}
.igs-image-log-item.is-success .igs-image-log-level{color:#3f9a5b}
.igs-image-log-item.is-warn .igs-image-log-level{color:#c08a1e}
.igs-image-log-item.is-error{background:rgba(214,69,69,.08)}
.igs-image-log-item.is-error .igs-image-log-level{color:#d64545}
.igs-prompt-capture-list{display:flex;flex-direction:column;gap:4px;font-size:12px}
.igs-prompt-capture-item{padding:4px 6px;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-field);color:var(--igs-settings-ink)}
.igs-prompt-capture-item summary{cursor:pointer;overflow-wrap:anywhere}
.igs-prompt-capture-text{margin:6px 0 0;max-height:360px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font-family:ui-monospace,Consolas,monospace;line-height:1.5;user-select:text}
.igs-image-log-empty{padding:10px 4px;opacity:.6}
.igs-body-format textarea[data-path="bridge.virtualRegex.replacement"]{min-height:132px}
.igs-settings-row{display:flex;gap:10px;align-items:center;min-width:0}
/* 一行几个带说明的开关：手机上一项一行，不挤成三窄条。 */
@media (max-width:640px){.igs-settings-row.igs-switch-stack{flex-direction:column;align-items:stretch;gap:6px}.igs-settings-row.igs-switch-stack>*{flex:none;width:100%}}
.igs-settings-row > *{flex:1;min-width:0}
.igs-settings-row.igs-dialog-style-options{flex-direction:column;align-items:stretch;gap:6px}
.igs-settings-row.igs-dialog-style-options>*{flex:none;width:100%;box-sizing:border-box}
.igs-settings-result{font-size:12px;color:var(--igs-settings-ink-3);line-height:1.5}
.igs-settings-result:empty,.igs-settings-preview:empty{display:none}
.igs-settings-result.is-ok{color:var(--igs-settings-ink-2)}
.igs-settings-result.is-error{color:var(--igs-settings-danger)}
.igs-settings-full{grid-column:1/-1}
.igs-settings-preview{white-space:pre-wrap;max-height:220px;overflow:auto;font-family:ui-monospace,Consolas,monospace;font-size:12px;line-height:1.55;border:0;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-paper);padding:12px;color:var(--igs-settings-ink-2)}
.igs-btn-mgr-list{display:flex;flex-direction:column;gap:0;border:0;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-paper);padding:4px 6px;overflow:hidden}
.igs-btn-mgr-row{display:flex;align-items:center;gap:8px;height:36px;min-width:0;max-width:100%;box-sizing:border-box;padding:0 8px;border-radius:0;border-bottom:1px solid var(--igs-settings-line);transition:background-color .14s ease}
.igs-btn-mgr-row:last-child{border-bottom:0}
.igs-btn-mgr-row:hover{background:var(--igs-settings-highlight)}
.igs-btn-mgr-row.is-hidden-btn{opacity:.45}
.igs-btn-mgr-legend{padding:2px 8px 6px;text-align:right;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-btn-mgr-handle{cursor:grab;touch-action:none;color:var(--igs-settings-ink-4);font-size:14px;user-select:none;width:18px;text-align:center;flex-shrink:0}
.igs-btn-mgr-handle:hover{color:var(--igs-settings-ink)}
.igs-btn-mgr-handle:active{color:var(--igs-settings-accent)}
.igs-btn-mgr-label{flex:1;font-size:12px;color:var(--igs-settings-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igs-shortcut-row{height:auto;min-height:36px;flex-wrap:wrap}
.igs-shortcut-row .igs-shortcut-keys{border:0;cursor:pointer;min-width:9em;padding:3px 6px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field);color:var(--igs-settings-ink-2);font:11px ui-monospace,Consolas,monospace;text-align:center}
.igs-shortcut-row .igs-settings-action{flex:0 0 auto;padding:0 7px;height:28px;font-size:11px}
.igs-shortcut-row.is-conflict .igs-shortcut-keys{outline:1px solid #d9534f;color:#d9534f}
.igs-shortcut-conflict{flex:1 0 100%;padding:0 0 4px;color:#d9534f;font-size:11px}
.igs-shortcut-conflict-summary{margin:4px 0;padding:6px 8px;border-radius:var(--igs-settings-radius-small);background:rgba(217,83,79,.12);color:#d9534f;font-size:12px}
.igs-btn-mgr-icon{border:0;background:transparent;color:var(--igs-settings-ink-4);cursor:pointer;padding:4px;border-radius:var(--igs-settings-radius-small);display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:color .14s ease,background-color .14s ease}
.igs-btn-mgr-icon:hover,.igs-btn-mgr-icon:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-btn-mgr-icon.is-on{color:var(--igs-settings-accent)}
.igs-add-menu{position:relative;flex-shrink:0}
.igs-add-menu[open]{z-index:30}
.igs-add-menu>summary{list-style:none}
.igs-add-menu>summary::-webkit-details-marker{display:none}
.igs-add-menu[open]>summary{background:var(--igs-settings-highlight);color:var(--igs-settings-ink)}
.igs-add-menu-list{position:absolute;right:0;top:calc(100% + 6px);z-index:30;display:flex;flex-direction:column;gap:2px;min-width:10.5em;padding:4px;border:0;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-panel);box-shadow:var(--igs-settings-shell-shadow);transform-origin:top right;animation:igs-add-menu-in .09s ease-out both}
.igs-add-menu-item{display:flex;align-items:center;border:0;background:transparent;color:var(--igs-settings-ink-2);text-align:left;white-space:nowrap;min-height:30px;padding:0 12px;border-radius:var(--igs-settings-radius-small);cursor:pointer;font:inherit;font-size:12px;letter-spacing:.02em;transition:background-color .14s ease,color .14s ease}
.igs-add-menu-item:hover,.igs-add-menu-item:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
@keyframes igs-add-menu-in{from{opacity:0;transform:translateY(-2px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.igs-add-menu-list{animation:none}}
@media (pointer:coarse){.igs-add-menu-list{gap:14px;padding:9px 4px}.igs-add-menu-item{position:relative}.igs-add-menu-item:not(.igs-folder-pick-item)::after{content:"";position:absolute;inset:-7px 0}}

.igs-btn-mgr-icon.is-on:hover{color:var(--igs-settings-on-accent);background:var(--igs-settings-accent)}
.igs-scene-url-input{flex:1;min-width:0;height:28px;border:0;border-bottom:1px solid color-mix(in srgb,var(--igs-settings-ink) 16%,transparent);background:var(--igs-settings-field);color:var(--igs-settings-ink);border-radius:var(--igs-settings-radius-control);padding:0 8px;font:inherit;font-size:11px;outline:none}
.igs-scene-url-input:focus{border-bottom-color:var(--igs-settings-accent);background:var(--igs-settings-highlight)}
.igs-scene-char-group{min-width:0;max-width:100%;box-sizing:border-box;margin-bottom:8px;border:0;border-bottom:1px solid var(--igs-settings-line);border-radius:0;padding:4px;background:transparent}
.igs-scene-time-group{margin-left:16px;max-width:calc(100% - 16px);padding-left:0;padding-right:0}
.igs-scene-thumb{width:48px;height:27px;flex-shrink:0;object-fit:cover;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-paper);cursor:zoom-in}
.igs-scene-thumb.is-empty{display:inline-block;cursor:default}
.igs-scene-badge{font-size:10px;opacity:.5;flex-shrink:0;margin-right:2px}
.igs-scene-times-toggle{flex:0 0 auto;height:24px;padding:0 8px;border:0;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field);color:var(--igs-settings-ink-3);font:inherit;font-size:11px;white-space:nowrap;cursor:pointer}
.igs-scene-times-toggle[aria-expanded="true"]{background:var(--igs-settings-highlight);color:var(--igs-settings-ink)}
.igs-scene-url-expanded{display:none}
/* 窄屏一行放不下：去掉「场景/时间」小字，地址框收进展开区，差分按钮收进 ⋯，名字至少留三四个字。 */
@media (max-width:640px){.igs-scene-badge{display:none}.igs-btn-mgr-row>.igs-scene-url-input:not(.igs-scene-url-expanded){display:none}.igs-scene-url-expanded{display:block;flex:1 0 100%;width:100%;box-sizing:border-box}.igs-scene-char-group .igs-btn-mgr-label{min-width:3.5em}.igs-sprite-slot-body:has(>.igs-scene-url-expanded){flex-wrap:wrap}}
@media (max-width:360px){.igs-scene-thumb{width:36px;height:20px}.igs-scene-char-group .igs-asset-transfer.is-spacer{display:none}.igs-scene-char-group .igs-btn-mgr-label{min-width:3em}.igs-scene-char-group .igs-btn-mgr-row{gap:4px}}
.igs-scene-weather-row{margin-left:32px;max-width:calc(100% - 32px)}
.igs-scene-char-group:last-child{border-bottom:0}
.igs-scene-empty{font-size:11px;color:var(--igs-settings-ink-4);padding:8px;text-align:center}
.igs-mood-groups{display:flex;flex-direction:column;gap:8px;min-width:0;margin-top:8px;padding-top:12px;border-top:1px solid var(--igs-settings-line)}
.igs-mood-group-total,.igs-mood-group-words{color:var(--igs-settings-ink-3);font-size:12px;font-weight:500}
.igs-mood-group-words{margin-left:auto}
.igs-mood-group .igs-mood-word-list{padding:0 8px 8px}
.igs-mood-word-list{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:2px 0}
.igs-bgm-tracks{display:flex;flex-direction:column;gap:4px;margin:6px 0}
.igs-bgm-track{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field)}
.igs-bgm-track-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.igs-bgm-track-main b{font-weight:600;font-size:12px;color:var(--igs-settings-ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.igs-bgm-track-main span{font-size:11px;color:var(--igs-settings-ink-4);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.igs-chat-contacts{display:flex;flex-direction:column;gap:8px}
.igs-chat-contact{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-highlight)}
.igs-chat-contact-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.igs-chat-contact-head b{min-width:4em;font-size:13px}
.igs-chat-contact-head input[type="color"]{width:32px;height:28px;padding:2px;border-radius:var(--igs-settings-radius-small);cursor:pointer}
.igs-chat-contact-head .igs-segmented{flex:1;min-width:180px}
.igs-chat-contact-label{font-size:11px;color:var(--igs-settings-ink-3)}
.igs-chat-prompt{min-height:180px;font-size:12px;line-height:1.55}
.igs-chat-prompt-actions{display:flex;flex-wrap:wrap;gap:8px}
.igs-mood-word-tag{display:inline-flex;align-items:center;gap:4px;font-size:12px;padding:2px 6px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-highlight);border:0;color:var(--igs-settings-ink-2)}
.igs-mood-word-del{border:0;background:transparent;color:var(--igs-settings-ink-3);cursor:pointer;font-size:14px;line-height:1;padding:0}
.igs-mood-word-del:hover{color:var(--igs-settings-danger)}
.igs-review-link,.igs-review-clear{flex:0 0 auto;border:0;background:transparent;padding:2px 4px;color:var(--igs-settings-ink-3);font:inherit;font-size:12px;line-height:18px;border-radius:var(--igs-settings-radius-small);cursor:pointer}
.igs-review-link:hover,.igs-review-link:focus-visible,.igs-review-clear:hover,.igs-review-clear:focus-visible{color:var(--igs-settings-ink);background:var(--igs-settings-raised);outline:none}
.igs-image-cg-page{display:flex;align-items:center;min-height:32px;color:var(--igs-settings-ink-3);font-size:12px}
.igs-image-cg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;min-width:0}
.igs-image-cg-grid>:not(.igs-image-cg-tile){grid-column:1/-1}
.igs-image-cg-tile{position:relative;display:flex;flex-direction:column;gap:4px;min-width:0;color:var(--igs-settings-ink-3);font-size:11px;line-height:16px}
.igs-image-cg-check{position:absolute;top:4px;left:4px;z-index:1;display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;background:rgba(0,0,0,.45)}
.igs-image-cg-check input{width:16px;height:16px;margin:0}
.igs-image-cg-view{display:flex;flex-direction:column;gap:4px;min-width:0;padding:0;border:0;background:transparent;color:inherit;font:inherit;font-size:11px;line-height:16px;text-align:left;cursor:zoom-in}
.igs-image-cg-pic{display:block;width:100%}
.igs-image-cg-tile img,.igs-image-cg-pending,.igs-image-cg-failed{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-paper)}
.igs-image-cg-failed{display:flex;align-items:center;justify-content:center;text-align:center;color:var(--igs-settings-ink-3);cursor:pointer}
.igs-sticker-grid{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}
.igs-sticker-tile{align-items:stretch;padding:6px;border:1px solid var(--igs-settings-line,rgba(128,128,128,.18));border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-paper);font:inherit;cursor:pointer;--igs-sticker-ph-bg:var(--igs-settings-highlight);--igs-sticker-ph-ink:var(--igs-settings-ink-2)}
.igs-sticker-tile .igs-sticker-thumb{display:block;width:100%;aspect-ratio:1/1;line-height:0}
.igs-sticker-tile .igs-sticker-thumb :is(img,svg){display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.igs-sticker-tile.is-off .igs-sticker-thumb{opacity:.35}
.igs-sticker-off-mark{position:absolute;top:4px;right:4px;padding:0 5px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-paper);color:var(--igs-settings-ink);border:1px solid var(--igs-settings-ink-3);font-size:10px;font-style:normal;line-height:16px}
.igs-sticker-tile:focus-visible{outline:2px solid var(--igs-settings-accent);outline-offset:2px}
.igs-sticker-tile.is-editing{border-color:var(--igs-settings-accent)}
.igs-sticker-tile .igs-sticker-thumb.is-small :is(img,svg){width:70%;height:70%;margin:15%}
.igs-sticker-edit-mark{position:absolute;top:4px;left:4px;padding:0 5px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-accent);color:var(--igs-settings-on-accent);font-size:10px;font-style:normal;line-height:16px}
.igs-sticker-set-title{margin:14px 0 4px;font-size:15px;font-weight:700;color:var(--igs-settings-ink)}
.igs-sticker-editor{display:flex;flex-direction:column;gap:8px;margin-top:8px;padding:10px;border:1px solid var(--igs-settings-line,rgba(128,128,128,.18));border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-paper)}
.igs-sticker-editor-head{display:flex;align-items:center;gap:10px;min-width:0}
.igs-sticker-editor-title{min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;font-size:12px;line-height:1.5;color:var(--igs-settings-ink-3)}
.igs-sticker-edit-mark.is-inline{position:static;display:inline-block;margin-left:6px;vertical-align:baseline}
.igs-sticker-editor .igs-sticker-thumb.is-edit{flex:none;display:block;width:64px;height:64px;padding:0;border:0;background:none;line-height:0;cursor:pointer}
.igs-sticker-editor .igs-sticker-thumb.is-edit :is(img,svg){display:block;width:100%;height:100%;object-fit:contain;border-radius:var(--igs-settings-radius-small)}
.igs-sticker-editor-label{font-size:12px;color:var(--igs-settings-ink-3)}
.igs-sticker-editor-row{display:flex;align-items:stretch;gap:8px}
.igs-sticker-editor-row>.igs-settings-field{flex:1 1 auto}
.igs-sticker-editor-row input,.igs-sticker-editor-row .igs-settings-action{height:36px;box-sizing:border-box}
.igs-sticker-editor .igs-settings-field textarea{min-height:58px;max-height:160px;resize:none;field-sizing:content;font-family:inherit;line-height:1.55}
.igs-sticker-editor-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.igs-sticker-editor-actions .igs-settings-action{width:100%;height:36px;padding:0 8px}
.igs-sticker-chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;justify-items:stretch}
.igs-sticker-chip{min-width:0;min-height:30px;padding:0 6px;border:1px solid var(--igs-settings-line,rgba(128,128,128,.18));border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-paper);color:var(--igs-settings-ink-2);font:inherit;font-size:12px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.igs-sticker-chip.is-on{border-color:var(--igs-settings-accent);background:var(--igs-settings-accent);color:var(--igs-settings-on-accent)}
.igs-sticker-chip:focus-visible{outline:2px solid var(--igs-settings-accent);outline-offset:2px}
.igs-image-cg-view:focus-visible,.igs-image-cg-delete:focus-visible{outline:2px solid var(--igs-settings-accent);outline-offset:2px}
.igs-image-cg-delete{align-self:flex-start;min-height:28px;padding:0 8px;border:0;border-radius:6px;background:rgba(220,60,60,.18);color:inherit;cursor:pointer}
.igs-image-cg-ops{display:flex;gap:4px}
.igs-image-cg-download{min-height:28px;padding:0 8px;border:0;border-radius:6px;background:var(--igs-settings-paper);color:inherit;cursor:pointer}
.igs-image-cg-download:focus-visible{outline:2px solid var(--igs-settings-accent);outline-offset:2px}
.igs-review-link.is-primary{color:var(--igs-settings-accent);font-weight:500}
.igs-review-actions .igs-review-link:hover,.igs-review-actions .igs-review-link:focus-visible{background:var(--igs-settings-highlight)}
.igs-mood-review-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-width:0;padding:2px 4px 2px 8px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-highlight);font-size:12px;color:var(--igs-settings-ink-2);white-space:nowrap}
.igs-mood-review-chip b{min-width:0;font-weight:500;overflow:hidden;text-overflow:ellipsis}
.igs-sprite-slot{min-width:0;max-width:100%;border-bottom:1px solid var(--igs-settings-line)}
.igs-sprite-slot:last-child{border-bottom:0}
.igs-sprite-slot-body{display:flex;gap:10px;min-width:0;max-width:100%;box-sizing:border-box;padding:6px 4px 10px;align-items:flex-start}
.igs-sprite-thumb{width:72px;height:72px;flex-shrink:0;object-fit:contain;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-paper);border:0;cursor:zoom-in}
.igs-sprite-thumb-empty{display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--igs-settings-ink-4);cursor:default}
.igs-sprite-thumb-broken{position:relative}
 .igs-status-avatar-row{justify-content:flex-start;gap:8px}
 .igs-status-avatar-row .igs-btn-mgr-label{flex:0 0 auto}
 .igs-status-avatar-row .igs-status-avatar-gen{flex:0 0 auto;white-space:nowrap;min-height:28px;padding:0 10px;font-size:12px}
 .igs-status-avatar-thumb{width:28px;height:28px;flex-shrink:0;border-radius:50%;object-fit:cover;background:var(--igs-settings-paper);overflow:hidden}
 .igs-status-avatar-empty{display:inline-flex;align-items:center;justify-content:center;padding:3px;color:var(--igs-settings-ink-4);cursor:default}
.igs-sprite-words{flex:1;min-width:0}
.igs-sprite-preview-overlay{position:absolute;inset:0;z-index:2147483600;background:rgba(9,10,11,.94);display:flex;align-items:center;justify-content:center;cursor:zoom-out;padding:24px;box-sizing:border-box}
.igs-sprite-preview-img{max-width:100%;max-height:100%;object-fit:contain;border-radius:var(--igs-settings-radius-control);box-shadow:none}
.igs-sprite-preview-note{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:calc(100% - 48px);padding:8px 14px;border-radius:var(--igs-settings-radius-control);background:rgba(0,0,0,.6);color:#f3f1ec;font-size:12px;line-height:1.5;text-align:center;white-space:pre-line;pointer-events:none}
.igs-asset-folder-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;margin-bottom:8px}
.igs-asset-folder-bar .igs-settings-action{flex:0 0 auto}
.igs-asset-bar-spacer{flex:1}
.igs-asset-view-toggle{display:inline-flex;gap:2px;padding:2px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field)}
.igs-asset-view-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:24px;padding:0;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;color:var(--igs-settings-ink-4);cursor:pointer}
.igs-asset-view-btn[aria-pressed="true"]{background:var(--igs-settings-raised);color:var(--igs-settings-ink)}
.igs-asset-view-btn:hover,.igs-asset-view-btn:focus-visible{color:var(--igs-settings-ink);outline:none}
.igs-asset-folder{min-width:0;border-bottom:1px solid var(--igs-settings-line);padding:4px 0 8px}
.igs-asset-folder:last-child{border-bottom:0}
.igs-asset-folder-head{display:flex;align-items:center;gap:6px;min-height:36px;min-width:0}
.igs-asset-folder-name{flex:1;min-width:0;font-size:12px;line-height:18px;font-weight:500;color:var(--igs-settings-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igs-asset-folder-count{font-size:11px;line-height:16px;color:var(--igs-settings-ink-4)}
.igs-asset-folder>.igs-asset-grid,.igs-asset-folder>.igs-scene-char-group{margin-top:4px}
.igs-asset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:12px 10px;min-width:0}
/* 角色缩略图是窄长条（抽卡式立绘卡）：看得到脸，一行也能多放几个人。 */
.igs-asset-grid.is-characters{grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:10px 8px}
.igs-asset-grid.is-characters .igs-asset-tile-thumb{aspect-ratio:9/20;object-fit:cover;object-position:50% 8%}
.igs-asset-tile.is-selectable{position:relative;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.igs-asset-tile.is-selectable .igs-asset-tile-thumb{cursor:pointer;transition:opacity .12s}
.igs-asset-tile.is-selectable:not(.is-picked) .igs-asset-tile-thumb{opacity:.72}
.igs-asset-tile-check{position:absolute;top:6px;right:6px;width:18px;height:18px;border-radius:50%;border:1.5px solid #fff;background:rgba(0,0,0,.28)}
.igs-asset-tile.is-picked .igs-asset-tile-check{background:var(--igs-settings-accent);border-color:var(--igs-settings-accent)}
.igs-asset-tile.is-picked .igs-asset-tile-check::after{content:"";position:absolute;left:5px;top:2px;width:4px;height:8px;border-right:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(45deg)}
.igs-asset-tile.is-picked .igs-asset-tile-thumb{outline:2px solid var(--igs-settings-accent);outline-offset:-2px}
.igs-asset-select-toggle.is-on{background:var(--igs-settings-accent);color:var(--igs-settings-on-accent,#fff)}
.igs-asset-select-bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;margin:4px 0 8px;padding:8px 10px;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-panel);font-size:12px;color:var(--igs-settings-ink-2)}
.igs-asset-select-bar::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--igs-settings-highlight);pointer-events:none}
.igs-asset-select-bar>span{flex:1;min-width:0}
.igs-settings-action.is-danger{color:var(--igs-settings-danger)}
.igs-settings-action[disabled]{opacity:.45;cursor:default}
.igs-cg-actions{display:flex;flex-direction:column;gap:6px}
.igs-cg-actions-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.igs-cg-actions-label{flex:0 0 32px;font-size:12px;color:var(--igs-settings-ink-4)}
.igs-asset-grid.is-scenes{grid-template-columns:repeat(auto-fill,minmax(132px,1fr))}
.igs-asset-tile{display:flex;flex-direction:column;gap:4px;min-width:0}
.igs-asset-tile-thumb{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-paper);cursor:zoom-in}
.igs-asset-tile-empty{display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--igs-settings-ink-4);cursor:default}
.igs-asset-tile-name{font-size:11px;line-height:16px;color:var(--igs-settings-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igs-asset-tile-head{display:flex;align-items:center;gap:2px;min-width:0;height:24px}
.igs-asset-grid.is-scenes .igs-asset-tile-thumb{aspect-ratio:16/9}
.igs-asset-tile-head .igs-asset-tile-name{flex:1 1 auto;min-width:0}
/* 与 .igs-settings-field select 同一套视觉；仅高度收紧到 28px 以适配 36px 列表行 */
.igs-asset-move{box-sizing:border-box;width:100%;min-width:0;height:28px;border:0;border-bottom:1px solid color-mix(in srgb,var(--igs-settings-ink) 16%,transparent);border-radius:var(--igs-settings-radius-control);background:var(--igs-settings-field);color:var(--igs-settings-ink);padding:0 10px;font:inherit;font-size:13px;line-height:1.5;outline:none;cursor:pointer;transition:background-color .14s ease,border-color .14s ease}
.igs-asset-move:focus{border-bottom-color:var(--igs-settings-accent);background:var(--igs-settings-highlight)}
.igs-asset-move option{background:var(--igs-settings-panel);color:var(--igs-settings-ink)}
.igs-btn-mgr-row .igs-asset-move{flex:0 0 96px;width:96px}

/* 外壳：左侧分类栏 + 右侧内容。窄屏时分类栏收成抽屉，点 ☰ 才从左侧滑出（只用 transform 过渡）。 */
.igs-settings-main{flex:1;min-height:0;min-width:0;display:flex;position:relative;overflow:hidden}
.igs-settings-content{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.igs-settings-nav-toggle{flex:0 0 auto;width:34px;height:34px;margin-left:-8px;padding:0;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:var(--igs-settings-radius-control);background:transparent;color:var(--igs-settings-ink-2);cursor:pointer}
.igs-settings-nav-toggle:hover,.igs-settings-nav-toggle:focus-visible{background:var(--igs-settings-field);color:var(--igs-settings-ink);outline:none}
.igs-settings-nav-toggle i{position:relative;display:block;width:16px;height:2px;background:currentColor}
.igs-settings-nav-toggle i::before,.igs-settings-nav-toggle i::after{content:"";position:absolute;left:0;width:16px;height:2px;background:currentColor}
.igs-settings-nav-toggle i::before{top:-5px}
.igs-settings-nav-toggle i::after{top:5px}
.igs-settings-nav{position:absolute;left:0;top:0;bottom:0;z-index:6;width:min(200px,72%);box-sizing:border-box;display:flex;flex-direction:column;gap:2px;padding:8px 10px 14px;overflow-y:auto;background:var(--igs-settings-shell-bg);transform:translateX(-100%);visibility:hidden;transition:transform .18s ease,visibility 0s linear .18s}
.igs-settings-nav-mask{position:absolute;left:0;top:0;right:0;bottom:0;z-index:5;background:rgba(0,0,0,.42);display:none}
#igs-unified-settings[data-igs-nav="open"] .igs-settings-nav{transform:none;visibility:visible;transition:transform .18s ease,visibility 0s}
#igs-unified-settings[data-igs-nav="open"] .igs-settings-nav-mask{display:block}
#igs-unified-settings[data-igs-quality="low"] .igs-settings-nav{transition:none}
@media (prefers-reduced-motion:reduce){.igs-settings-nav{transition:none!important}}
.igs-settings-nav-item{display:block;width:100%;box-sizing:border-box;border:0;background:transparent;color:var(--igs-settings-ink-3);padding:9px 12px;border-radius:var(--igs-settings-radius-small);font:inherit;font-size:12px;text-align:left;white-space:nowrap;cursor:pointer;transition:background-color .14s ease,color .14s ease}
.igs-settings-nav-item:hover,.igs-settings-nav-item:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-settings-nav-item.is-active{background:var(--igs-settings-raised);color:var(--igs-settings-ink);font-weight:600}
.igs-settings-nav-group{margin-top:6px;border-top:1px solid var(--igs-settings-line);padding:10px 12px 4px;font-size:10px;color:var(--igs-settings-ink-4);white-space:nowrap;user-select:none}
/* 子页条：一行扁平文字按钮，放不下就横向滚动，不换行。 */
.igs-page-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:2px;margin:0 0 12px;padding:3px;overflow-x:auto;flex-shrink:0;background:var(--igs-settings-field);border-radius:var(--igs-settings-radius-control);scrollbar-width:none}
.igs-page-tabs::-webkit-scrollbar{display:none}
.igs-page-tab{position:relative;height:32px;padding:0 8px;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;color:var(--igs-settings-ink-4);font:inherit;font-size:12px;text-align:center;white-space:nowrap;cursor:pointer;transition:color .14s ease}
.igs-page-tab:hover,.igs-page-tab:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-page-tab.is-active{background:var(--igs-settings-raised);color:var(--igs-settings-ink);font-weight:600}
.igs-page-tab-count{margin-left:5px;font-size:10px;font-weight:400;line-height:16px;color:var(--igs-settings-ink-4);font-variant-numeric:tabular-nums}
.igs-page-tab-count.is-on{color:var(--igs-settings-accent)}
/* 窄屏：胶囊挪到页名下面，等宽后「情绪与提示」不会被挤宽、不换行、不截断。 */
@media (max-width:520px){.igs-page-tab:has(.igs-page-tab-count){display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:14px}.igs-page-tab-count{margin:0;line-height:12px}}
.igs-perf-page>.igs-perf-group-body{padding-top:14px}
/* 仪表盘：档位条，然后一行一个分类（左名称、右现状、最右 ›），行间细线，不加卡片底。 */
.igs-dash{display:flex;flex-direction:column;gap:16px;min-width:0}
.igs-dash-list,.igs-dash-section{display:flex;flex-direction:column;min-width:0}
.igs-dash-row{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:12px 4px;border:0;border-bottom:1px solid var(--igs-settings-line,rgba(128,128,128,.18));background:transparent;color:var(--igs-settings-ink);font:inherit;font-size:13px;text-align:left;cursor:pointer}
.igs-dash-row:hover,.igs-dash-row:focus-visible{background:var(--igs-settings-highlight);outline:none}
.igs-dash-row-name{flex:0 0 auto}
.igs-option-fixed{margin-top:6px}
.igs-dash-recent-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;min-width:0;margin-top:6px;padding:0 4px;font-size:12px;color:var(--igs-settings-ink-3)}
.igs-dash-recent-label{margin-right:4px;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-dash-recent{padding:0;border:0;background:transparent;color:var(--igs-settings-ink-3);font:inherit;font-size:12px;cursor:pointer}
.igs-dash-recent:hover,.igs-dash-recent:focus-visible{color:var(--igs-settings-ink);text-decoration:underline;outline:none}
.igs-dash-recent-dot{color:var(--igs-settings-ink-4)}
.igs-dash-row-status{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;font-size:12px;color:var(--igs-settings-ink-4)}
.igs-dash-row-go{flex:0 0 auto;width:6px;height:6px;margin:0 3px 0 0;border-right:1.5px solid var(--igs-settings-ink-3);border-top:1.5px solid var(--igs-settings-ink-3);transform:rotate(45deg)}
.igs-dash-subhead{padding:2px 4px 6px;font-size:11px;letter-spacing:.04em;color:var(--igs-settings-ink-4)}
.igs-dash-hint{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;margin:-6px 0 -4px;padding:6px 4px;border:0;background:transparent;color:var(--igs-settings-ink-4);font:inherit;font-size:12px;text-align:left;cursor:pointer}
.igs-dash-hint:hover,.igs-dash-hint:focus-visible{color:var(--igs-settings-ink);outline:none}
.igs-play-mode-go{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;margin:-6px 0 -4px;padding:6px 4px;border:0;background:transparent;color:var(--igs-settings-ink-3);font:inherit;font-size:12px;text-align:left;cursor:pointer}
.igs-play-mode-go:hover,.igs-play-mode-go:focus-visible{color:var(--igs-settings-ink);outline:none}
/* 电脑：面板加宽，分类栏常驻在左侧，☰ 和遮罩不再出现。 */
@media (min-width:900px){
#igs-unified-settings{--igs-settings-width:min(980px,calc(var(--igs-settings-vw) - 48px))}
.igs-settings-nav-toggle,.igs-settings-nav-mask{display:none!important}
.igs-settings-nav{position:static;z-index:auto;flex:0 0 120px;width:120px;transform:none;visibility:visible;transition:none;padding:4px 8px 14px 12px}
}
@media (max-width:640px){#igs-unified-settings{--igs-settings-width:min(760px,calc(var(--igs-settings-vw) - 24px));--igs-settings-height:min(760px,calc(var(--igs-settings-vh) - 24px));padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}.igs-settings-shell{width:var(--igs-settings-width);height:var(--igs-settings-height);border-radius:var(--igs-settings-radius-shell)}.igs-settings-grid,.igs-source-filter-grid{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.igs-settings-body{padding:10px 12px 20px}.igs-source-filter{padding:12px 12px 14px}.igs-perf-group>details>summary{padding:12px}.igs-perf-group-body{padding:0 12px 14px}.igs-settings-sub{margin-left:2px;padding-left:10px}.igs-settings-grid[data-reader-pane="dialog"] .igs-gradient-veil-settings{grid-template-columns:minmax(0,1fr)}.igs-text-style .igs-settings-row{flex-wrap:wrap}.igs-text-style .igs-settings-row>*{flex:1 1 100px}}
/* 细窄手机（≤420px）：文字允许换行、控件取消固定高度与最小宽度，避免标签与按钮挤压重叠 */
@media (max-width:420px){#igs-unified-settings{--igs-settings-width:calc(var(--igs-settings-vw) - 8px);--igs-settings-height:calc(var(--igs-settings-vh) - 8px);padding:max(4px,env(safe-area-inset-top)) max(4px,env(safe-area-inset-right)) max(4px,env(safe-area-inset-bottom)) max(4px,env(safe-area-inset-left))}.igs-settings-head{gap:6px;padding:0 8px 0 12px}.igs-settings-title{letter-spacing:.02em}.igs-settings-badge{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.igs-settings-body{padding:8px 8px 18px}.igs-source-filter{padding:10px 8px 12px}.igs-perf-group-body{padding:0 8px 12px}.igs-page-tab,.igs-perf-preset{height:auto;min-height:32px;padding:5px 2px;white-space:normal;line-height:1.25;word-break:break-all}.igs-switch{height:auto;min-height:38px;padding:7px 10px;line-height:1.35}.igs-switch>span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}.igs-switch-note{display:block;margin-left:0}.igs-segmented,.igs-chat-contact-head .igs-segmented{min-width:0}.igs-settings-row{flex-wrap:wrap;gap:8px}.igs-settings-row>*{flex:1 1 120px}.igs-settings-row>.igs-settings-action,.igs-settings-row>.igs-settings-inline-action{flex:1 1 auto;min-width:0}.igs-settings-action,.igs-settings-inline-action{padding:0 8px;white-space:nowrap}.igs-settings-inline-action{min-width:72px}.igs-settings-range{gap:6px}.igs-settings-range output{min-width:3em}.igs-btn-mgr-row .igs-asset-move{flex-basis:80px;width:80px}}
/* 平板（触屏、宽高都 ≥ 700px）：面板放宽放高，不再是电脑尺寸的方框缩在屏幕中间、上下大片留白 */
@media (pointer:coarse) and (min-width:700px) and (min-height:700px){#igs-unified-settings{--igs-settings-width:min(880px,calc(var(--igs-settings-vw) - 48px));--igs-settings-height:min(1100px,calc(var(--igs-settings-vh) - 48px))}}
`.trim();

// 分区标题右侧的「重置本区」：平时淡出，悬停或聚焦时再显眼。
const SETTINGS_SECTION_RESET_STYLE_TEXT = `
#igs-unified-settings .igs-source-filter-title{display:flex;align-items:center;gap:8px}
#igs-unified-settings .igs-settings-section-reset{margin-left:auto;border:0;background:transparent;color:var(--igs-settings-ink-2);font-size:12px;font-weight:400;letter-spacing:0;padding:2px 6px;border-radius:var(--igs-settings-radius-control);opacity:.55;cursor:pointer}
#igs-unified-settings .igs-filter-toggle-row>.igs-settings-section-reset{flex:0 0 auto}
#igs-unified-settings .igs-settings-section-reset:hover,#igs-unified-settings .igs-settings-section-reset:focus-visible{opacity:1;background:var(--igs-settings-field)}
`;

// 触屏时按钮外观保持扁平长方形，只用透明伪元素把点按区上下外扩到 44px；鼠标设备不变。
const TOUCH_TARGETS = ['.igs-settings-action', '.igs-page-tab', '.igs-settings-nav-item', '.igs-settings-nav-toggle', '.igs-dash-row', '.igs-dash-hint', '.igs-play-mode-go', '.igs-perf-preset', '.igs-settings-section-reset', '.igs-settings-dialog-actions button'];
const touchSel = (suffix = '') => TOUCH_TARGETS.map((sel) => `#igs-unified-settings ${sel}${suffix}`).join(',');
const SETTINGS_TOUCH_STYLE_TEXT = `
@media (pointer:coarse){
${touchSel()}{position:relative}
${touchSel('::after')}{content:"";position:absolute;left:0;right:0;top:50%;height:max(100%,44px);transform:translateY(-50%)}
#igs-unified-settings{touch-action:manipulation}
#igs-unified-settings .igs-add-menu>summary.igs-btn-mgr-icon{position:relative}
#igs-unified-settings .igs-add-menu>summary.igs-btn-mgr-icon::after{content:"";position:absolute;left:50%;top:50%;width:max(100%,40px);height:max(100%,40px);transform:translate(-50%,-50%)}
#igs-unified-settings .igs-settings-close{position:relative}
#igs-unified-settings .igs-settings-close::after{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%)}
.igs-prompt-builtin textarea{width:100%;box-sizing:border-box;border:1px dashed color-mix(in srgb,var(--igs-settings-ink) 18%,transparent);background:transparent;color:var(--igs-settings-ink);border-radius:var(--igs-settings-radius-control);padding:6px 10px;font:12px/1.5 ui-monospace,Consolas,monospace;opacity:.8;resize:vertical}
.igs-prompt-builtin>span{display:block;font-size:12px;margin:6px 0 2px}
.igs-form-badge{display:inline-block;margin-left:4px;padding:0 4px;border-radius:4px;font-size:11px;line-height:16px;color:#fff}
.igs-form-badge.is-sex{background:#c0648c}
.igs-form-badge.is-age{background:#5f86b8}
.igs-form-badge.is-other{background:#8a6cc0}
}`;

const ORIGIN_SETTINGS_STYLE_TEXT = `
.igs-origin-world{flex:1;min-width:0;font-size:13px;color:var(--igs-settings-ink-2);overflow-wrap:anywhere}
.igs-origin-credit{margin-top:6px;padding:10px 2px 2px;font-size:11px;line-height:16px;color:var(--igs-settings-ink-4);overflow-wrap:anywhere}
.igs-origin-credit-link{color:var(--igs-settings-accent);text-decoration:none}
.igs-origin-credit-link:hover,.igs-origin-credit-link:focus-visible{text-decoration:underline}
`;

// 酒馆主题样式隔离。
// 1. 酒馆给正文、输入框加的 text-shadow 和描边会让设置器文字发虚；设置器自身不使用文字阴影，因此整棵树统一清除。
//    规则放在 cascade layer 内并加 !important：分层的 !important 优先于主题未分层的 !important。
// 2. 浏览器自动填充会把填写框改成浅蓝或浅黄，这里用内阴影铺回本主题的填写框底色。
// 3. 填写框底色和文字色的基线放在最前面，权重等于一个 class（0,1,0）。酒馆按标签名或单个 class 写的样式压不过它，
//    设置器各处的 class 规则写在后面，同权重靠顺序照常覆盖它。:not(.igs-no-field-base) 只用来补一个 class 的权重。
// 4. 主题用 !important 改填写框底色时，基线也会被压过。挂载后由 host-field-guard 实测一次，
//    确认被改才给外层挂 data-igs-field-guard，再按分层 !important 铺回底色、文字色和聚焦高亮。
const FIELD = `:is(input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file]),textarea,select)`;
const GUARDED_FIELD = `[data-igs-field-guard] #igs-unified-settings ${FIELD}`;
const SETTINGS_HOST_GUARD_STYLE_TEXT = `
@layer igs-settings-guard{
#igs-unified-settings,#igs-unified-settings :not(svg,svg *){text-shadow:none!important;-webkit-text-stroke:0!important}
#igs-unified-settings :is(input,textarea,select):is(:-webkit-autofill,:autofill){-webkit-text-fill-color:var(--igs-settings-ink)!important;caret-color:var(--igs-settings-ink)!important;box-shadow:0 0 0 1000px var(--igs-settings-field) inset!important;transition:background-color 99999s step-end}
${GUARDED_FIELD}{background-color:var(--igs-settings-field)!important}
/* 模型种类下拉故意把文字设为透明、只露图标，不铺文字色。 */
${GUARDED_FIELD}:not(.igs-settings-kind-model select){color:var(--igs-settings-ink)!important}
${GUARDED_FIELD}:focus{background-color:var(--igs-settings-highlight)!important}
}
:where(#igs-unified-settings ${FIELD}):not(.igs-no-field-base){background-color:var(--igs-settings-field);color:var(--igs-settings-ink)}
.igs-field-guard-probe,.igs-field-guard-ref{position:absolute;left:-9999px;top:0;width:8px;height:8px;padding:0;border:0;opacity:0;pointer-events:none}
.igs-field-guard-ref{background-color:var(--igs-settings-field)}
`;

export function getSettingsStyleText() {
    return `${SETTINGS_HOST_GUARD_STYLE_TEXT}\n${SETTINGS_STYLE_TEXT}\n${ORIGIN_SETTINGS_STYLE_TEXT}\n${OUTFIT_SETTINGS_STYLE_TEXT}\n${SETTINGS_NOTICE_STYLE_TEXT}\n${SETTINGS_DIALOG_STYLE_TEXT}
${FACE_PICKER_STYLE_TEXT}\n${AVATAR_CROP_PICKER_STYLE_TEXT}\n${STATUS_HUD_POSITION_STYLE_TEXT}\n${SETTINGS_SECTION_RESET_STYLE_TEXT}\n${SETTINGS_TOUCH_STYLE_TEXT}\n${STATS_HERO_CARD_STYLE_TEXT}`;
}
