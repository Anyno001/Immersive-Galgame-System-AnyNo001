import { readSceneMapLayout } from '../../scene/scene-map-layout.js';
import { checkMap, ensureCheckedSceneMap, placeKey } from '../../scene/scene-map-validate.js';
import { paintSceneMap, paintSketchMap, sceneMapFrame } from '../map-gen/scene-map-canvas.js';
import { getSceneWorldviewTheme, resolveSceneMapWorldview } from '../map-gen/scene-map-themes.js';
import { dressCheckedSceneMap, dressSceneLayout, populateAndSettleActors } from '../map-gen/scene-map-dresser.js';
import { generateNearSceneLayout } from '../map-gen/scene-map-architect.js';
import { WORLDVIEW_SCRIBE_MAPS } from '../map-gen/scene-map-showcases.js';
import { centerMapCamera, panMapCamera, zoomMapCamera } from './map-viewport.js';
import { recordPageHeadHtml } from './record-page-shell.js';
import { RECORD_ICONS } from './record-icons.js';
import { applyWeatherFx, cancelWeatherFx, normalizeWeatherFxSettings, resolveWeatherFxTime } from './weather-fx-runtime.js';

const LAYERS = Object.freeze({ landmarks: '地名', objects: '物件', notes: '注记', actors: '人物', grid: '网格' });
const DEFAULT_LAYERS = Object.freeze({ landmarks: true, objects: true, notes: true, actors: true, grid: false });
const POSE_LABELS = Object.freeze({ sit: '坐', lie: '卧', hide: '隐蔽', down: '倒地' });
const SVG_NS = 'http://www.w3.org/2000/svg';

const ZH_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
function zhNumeral(n) {
    if (n <= 10) return ZH_DIGITS[n] || String(n);
    if (n < 20) return `十${n === 10 ? '' : ZH_DIGITS[n - 10]}`;
    const tens = Math.floor(n / 10), rem = n % 10;
    return `${ZH_DIGITS[tens]}十${rem ? ZH_DIGITS[rem] : ''}`;
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// 四方世界式时辰天象盘（Volvelle Sky Dial）：随昼、昏、夜切换天色与日月星辰
function buildSkyDialSvg(timeBucket, weatherText = '') {
    const isNight = timeBucket === 'night' || timeBucket === 'minight';
    const isDusk = timeBucket === 'dusk' || timeBucket === 'dawn';
    const skyTop = isNight ? '#131d38' : isDusk ? '#4c2c4e' : '#3a7bd5';
    const skyBot = isNight ? '#24365c' : isDusk ? '#d9824c' : '#8ec5fc';
    const isRain = /雨|雷/.test(weatherText);
    const isSnow = /雪/.test(weatherText);

    const celestial = isNight
        ? `<path d="M25.5 11.5a6.2 6.2 0 1 0 5.2 9.4 5.1 5.1 0 1 1-5.2-9.4Z" fill="#f6dfb0"/>` +
          `<circle cx="15.5" cy="14.5" r="1" fill="#fff4d6"/><circle cx="18.5" cy="10.8" r="0.8" fill="#f6dfb0"/>`
        : isDusk
            ? `<circle cx="22" cy="21" r="5.2" fill="#ffd27d" opacity=".95"/>` +
              `<circle cx="22" cy="21" r="7.4" fill="#ffb36b" opacity=".28"/>`
            : `<circle cx="22" cy="15.5" r="4.6" fill="#fff2b2"/>` +
              `<circle cx="22" cy="15.5" r="6.8" fill="#ffe082" opacity=".32"/>`;

    const weatherOverlay = isRain
        ? `<g stroke="#bae6fd" stroke-width="1.1" stroke-linecap="round" opacity=".8"><line x1="15" y1="22" x2="13.8" y2="25.5"/><line x1="21" y1="21.5" x2="19.8" y2="25"/><line x1="27" y1="22" x2="25.8" y2="25.5"/></g>`
        : isSnow
            ? `<g fill="#ffffff" opacity=".88"><circle cx="15" cy="22.5" r="1.1"/><circle cx="22" cy="24" r="1.2"/><circle cx="28" cy="22" r="1"/></g>`
            : '';

    return `<svg class="igs-scene-dial-svg" viewBox="0 0 44 44" aria-hidden="true">` +
        `<defs>` +
            `<linearGradient id="igs-dial-sky-${isNight ? 'n' : isDusk ? 'd' : 's'}" x1="0" y1="0" x2="0" y2="1">` +
                `<stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBot}"/>` +
            `</linearGradient>` +
            `<clipPath id="igs-dial-clip"><circle cx="22" cy="22" r="15.5"/></clipPath>` +
        `</defs>` +
        `<circle cx="22" cy="22" r="20.5" fill="#181b22" stroke="#c9a25a" stroke-width="1.5"/>` +
        `<circle cx="22" cy="22" r="17.6" fill="none" stroke="rgba(242,212,155,.36)" stroke-width="0.8" stroke-dasharray="1.6 2.9"/>` +
        `<g clip-path="url(#igs-dial-clip)">` +
            `<rect x="6" y="6" width="32" height="32" fill="url(#igs-dial-sky-${isNight ? 'n' : isDusk ? 'd' : 's'})"/>` +
            celestial +
            weatherOverlay +
            `<path d="M5 33 Q14 26.5 22 30 T39 29 L39 39 L5 39 Z" fill="#1e2430" opacity=".82"/>` +
            `<path d="M5 35 Q16 30.5 27 33.5 T39 32 L39 39 L5 39 Z" fill="#12161f" stroke="rgba(216,181,106,.55)" stroke-width="0.7"/>` +
        `</g>` +
        `<circle cx="22" cy="22" r="15.5" fill="none" stroke="#d8b56a" stroke-width="1.2"/>` +
        `<circle cx="22" cy="3.2" r="1.3" fill="#e9c882"/><circle cx="22" cy="40.8" r="1.1" fill="#b8924e"/>` +
        `<circle cx="3.2" cy="22" r="1.1" fill="#b8924e"/><circle cx="40.8" cy="22" r="1.1" fill="#b8924e"/>` +
    `</svg>`;
}

const COMPASS_SVG = `<svg class="igs-scene-compass" viewBox="0 0 28 28" aria-hidden="true">` +
    `<circle cx="14" cy="15" r="8.5" fill="none" stroke="currentColor" stroke-width="1" opacity=".45"/>` +
    `<path d="M14 4.5 L16.6 15 L14 13.2 Z" fill="var(--igs-rp-warm,#f2d49b)"/>` +
    `<path d="M14 4.5 L11.4 15 L14 13.2 Z" fill="none" stroke="var(--igs-rp-warm,#f2d49b)" stroke-width="0.9"/>` +
    `<path d="M14 25.5 L16.2 15 L14 16.8 L11.8 15 Z" fill="currentColor" opacity=".38"/>` +
    `<path d="M4.5 15 L14 12.8 L12.4 15 L14 17.2 Z M23.5 15 L14 12.8 L15.6 15 L14 17.2 Z" fill="currentColor" opacity=".28"/>` +
`</svg>`;

function formatTimeDisplay(rawTime, timeBucket) {
    const clean = String(rawTime || '').trim();
    const labels = {
        dawn: '拂晓', morning: '清晨', day: '白昼', noon: '正午',
        afternoon: '午后', dusk: '黄昏', sunset: '日暮', evening: '傍晚',
        night: '夜晚', midnight: '深夜', minight: '深夜',
    };
    if (clean) return labels[clean.toLowerCase()] || clean;
    return labels[timeBucket] || '白昼';
}

function formatWeatherDisplay(rawWeather) {
    const clean = String(rawWeather || '').trim();
    if (!clean) return '';
    const labels = {
        clear: '晴', sunny: '晴', cloudy: '多云', overcast: '阴',
        rain: '小雨', storm: '暴雨', thunder: '雷雨', snow: '飞雪',
        sakura: '落樱', fog: '薄雾', mist: '薄雾', wind: '微风', dust: '沙尘',
    };
    return labels[clean.toLowerCase()] || clean;
}

function splitPlaceHierarchy(rawName, regionCrumb = '') {
    const clean = String(rawName || '').trim();
    const parts = clean.split(/\s*[·・\-—/]\s*/).filter(Boolean);
    if (parts.length >= 2) {
        const leaf = parts[parts.length - 1];
        const prefix = [regionCrumb, ...parts.slice(0, -1)].filter(Boolean);
        return { title: leaf, crumb: [...new Set(prefix)].join(' · ') };
    }
    return { title: clean || '未名之地', crumb: regionCrumb };
}

function summarizeSceneLine(desc, narration) {
    const source = String(narration || desc || '')
        .replace(/^\s*[（(]第\s*\d+\s*楼[）)]\s*/g, '')
        .replace(/#+\s*(?:[【\[][^】\]]*[】\]])?/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!source) return '';
    const sentences = source.split(/(?<=[。！？；!?])/).map(s => s.trim()).filter(Boolean);
    const picked = sentences.find(s => s.length >= 6 && s.length <= 44) || sentences[0] || source;
    return picked.length > 44 ? `${picked.slice(0, 43)}…` : picked;
}

export function createSceneMapPage(doc, { avatarFor, getChatId, sceneMapRuntime } = {}) {
    const element = doc.createElement('section');
    element.className = 'igs-rp-page igs-map-window igs-scene-page';
    const resolveRuntime = () => (typeof sceneMapRuntime === 'function' ? sceneMapRuntime() : sceneMapRuntime || null);

    const toolBtn = (act, label, icon, extra = '') =>
        `<button type="button" data-scene-act="${act}" aria-label="${label}" title="${label}"${extra}>${icon}</button>`;
    const toolsHtml = `<div class="igs-map-tools">` +
        toolBtn('zoom-out', '缩小', RECORD_ICONS.zoomOut, ' class="igs-map-zoom"') +
        toolBtn('zoom-in', '放大', RECORD_ICONS.zoomIn, ' class="igs-map-zoom"') +
        toolBtn('reset-view', '归位', RECORD_ICONS.locate, ' class="igs-scene-hide-narrow"') +
        `<button type="button" class="igs-scene-mode-pill igs-scene-hide-narrow" data-scene-act="toggle-scribe-mode" data-scene-mode-btn hidden title="切换每轮后台自动测绘 / 仅点开地图时按需测绘">自动测绘</button>` +
        toolBtn('reroll', '重新勘绘当前近景平面', RECORD_ICONS.shuffle, ' data-scene-reroll-btn') +
        `<button type="button" class="igs-map-scene-entry" data-map-act="places-view" data-scene-places-btn title="切换到区域大地图">${RECORD_ICONS.map}<span>大地图</span></button></div>`;

    const mobileZoomHtml = `<div class="igs-scene-mobile-zoom" role="group" aria-label="缩放视口">` +
        toolBtn('zoom-in', '放大', RECORD_ICONS.zoomIn) +
        toolBtn('zoom-out', '缩小', RECORD_ICONS.zoomOut) +
        toolBtn('reset-view', '回到所在', RECORD_ICONS.locate) +
        `</div>`;

    element.innerHTML =
        recordPageHeadHtml('近景地图', { closeAttr: 'data-map-act', backAriaLabel: '关闭地图', trailing: toolsHtml }) +
        `<div class="igs-map-top"><p class="igs-map-status" data-scene-banner role="status" aria-live="polite"></p></div>` +
        `<div class="igs-rp-body igs-map-body">` +
            `<div class="igs-scene-main">` +
                `<div class="igs-scene-viewport" tabindex="0" role="region" aria-label="近景平面视口，支持单指拖动、双指缩放、双击放大与方向键平移">` +
                    `<div class="igs-scene-sheet">` +
                        `<canvas class="igs-scene-canvas" data-scene-canvas="terrain" aria-hidden="true"></canvas>` +
                        `<canvas class="igs-scene-canvas" data-scene-canvas="grid" aria-hidden="true"></canvas>` +
                        `<canvas class="igs-scene-canvas" data-scene-canvas="objects" aria-hidden="true"></canvas>` +
                        `<canvas class="igs-scene-canvas" data-scene-canvas="walls" aria-hidden="true"></canvas>` +
                        `<canvas class="igs-scene-canvas" data-scene-canvas="lighting" aria-hidden="true"></canvas>` +
                        `<svg class="igs-scene-leaders" aria-hidden="true"></svg>` +
                        `<div class="igs-scene-markers"></div>` +
                    `</div>` +
                `</div>` +
            `</div>` +
            `<aside class="igs-scene-hud" data-scene-hud aria-label="当前场景与在场人物"></aside>` +
            mobileZoomHtml +
            `<footer class="igs-scene-foot" data-scene-foot aria-label="比例尺与图层"></footer>` +
        `</div>`;

    const viewport = element.querySelector('.igs-scene-viewport');
    const sheet = element.querySelector('.igs-scene-sheet');
    const leadersSvg = element.querySelector('.igs-scene-leaders');
    const markers = element.querySelector('.igs-scene-markers');
    const bannerEl = element.querySelector('[data-scene-banner]');
    const hudEl = element.querySelector('[data-scene-hud]');
    const footEl = element.querySelector('[data-scene-foot]');
    const rerollBtn = element.querySelector('[data-scene-reroll-btn]');
    const modeBtn = element.querySelector('[data-scene-mode-btn]');
    const placesBtn = element.querySelector('[data-scene-places-btn]');
    const canvases = Object.fromEntries(Array.from(element.querySelectorAll('[data-scene-canvas]'), c => [c.dataset.sceneCanvas, c]));

    const weatherEl = doc.createElement('div');
    weatherEl.className = 'igs-map-weather';
    weatherEl.setAttribute('aria-hidden', 'true');
    viewport.appendChild(weatherEl);

    const layers = { ...DEFAULT_LAYERS };
    const autoRequestedPlaces = new Set();
    let ctxState = {
        location: null,
        currentId: null,
        siblings: [],
        regionCrumb: '',
        hasPlacesMap: true,
        sceneName: '',
        liveScene: null,
        worldview: '',
        time: '',
        weather: '',
        weatherFx: null,
        hostMessage: '',
    };
    let salt = 0;
    let mobileLayersOpen = false;
    let focusedActor = '';
    let activeFloorLayer = '';
    let lastPlaceKeyForLayer = '';
    let drawKey = '';
    let frame = null;
    let activeLayout = null;
    let activeTheme = null;
    let activeActors = [];
    let allSceneActors = [];
    let activeFloorTabs = [];
    let activeTimeBucket = '';
    let activeSketchMeta = null;
    let lastSurveyPayload = null;
    let lastHudMeta = null;
    let camera = null;
    let baseK = 0.25;
    let viewportWidth = 0;
    let viewportHeight = 0;

    let unsubRuntime = null;
    const attachRuntime = () => {
        const rt = resolveRuntime();
        if (!rt || unsubRuntime || typeof rt.subscribe !== 'function') return;
        unsubRuntime = rt.subscribe(() => {
            drawKey = '';
            render();
        });
    };

    const isNarrow = () => (viewportWidth || viewport.clientWidth || 1280) < 720;

    function updateScaleReadout() {
        if (!camera || !frame) return;
        const scaleEl = footEl.querySelector('[data-scene-scale-text]');
        const ruleEl = footEl.querySelector('.igs-scene-scale-rule');
        if (!scaleEl) return;
        const pxPerCell = Math.max(8, frame.cell * camera.k);
        const cells = Math.max(1, Math.min(8, Math.round(54 / pxPerCell)));
        if (ruleEl) ruleEl.style.width = `${Math.round(Math.max(36, Math.min(84, cells * pxPerCell)))}px`;
        const wv = activeTheme?.id || 'modern';
        const metric = wv === 'modern' || wv === 'scifi' || wv === 'apocalypse' || wv === 'horror';
        scaleEl.textContent = metric ? `${cells * 1.5 % 1 === 0 ? cells * 1.5 : Math.round(cells * 1.5)} 米` : `${cells * 5} 尺`;
    }

    function updateMarkerScale() {
        if (!camera) return;
        const narrow = isNarrow();
        const factor = narrow ? 0.82 : 1;
        const inv = camera.k > 0 ? Math.min(2.6, Math.max(0.58, (1 / camera.k) * factor)) : 1;
        sheet.style.setProperty('--scene-inv-scale', inv.toFixed(3));
        updateScaleReadout();
    }

    function applyCamera() {
        if (!camera) return;
        sheet.style.transform = `translate(${camera.tx}px, ${camera.ty}px) scale(${camera.k})`;
        updateMarkerScale();
    }

    // 自适应装框：桌面端避开左上 HUD 名牌区完整呈现制图羊皮纸，手机竖屏居中铺开整张图纸，无需缩放即可看清全局
    function fit(focusPoint = null) {
        if (!frame) return;
        const rect = viewport.getBoundingClientRect?.() || { width: 0, height: 0 };
        const width = rect.width || viewport.clientWidth || 1280;
        const height = rect.height || viewport.clientHeight || 800;
        if (!width || !height) return;
        viewportWidth = width;
        viewportHeight = height;

        const narrow = width < 720;
        const cx = focusPoint
            ? frame.x + focusPoint.x * frame.cell
            : (Number.isFinite(frame.boxX) ? frame.boxX + frame.gridWidth * 0.5 : frame.width * 0.5);
        const cy = focusPoint
            ? frame.y + focusPoint.y * frame.cell
            : (Number.isFinite(frame.boxY) ? frame.boxY + frame.gridHeight * 0.5 : frame.height * 0.5);

        if (narrow) {
            const topPad = 112;
            const bottomPad = 58;
            const availW = Math.max(240, width - 16);
            const availH = Math.max(220, height - topPad - bottomPad);
            const k = Math.min(availW / Math.max(400, frame.gridWidth + 44), availH / Math.max(320, frame.gridHeight + 44));
            baseK = Math.max(0.16, k * 0.78);
            const tx = width * 0.5 - cx * k;
            const ty = (topPad + availH * 0.5) - cy * k;
            camera = { k, tx, ty };
        } else {
            const leftPad = 236, rightPad = 28, topPad = 48, bottomPad = 56;
            const availW = Math.max(360, width - leftPad - rightPad);
            const availH = Math.max(260, height - topPad - bottomPad);
            const k = Math.min(availW / Math.max(480, frame.gridWidth + 48), availH / Math.max(360, frame.gridHeight + 48));
            baseK = Math.max(0.2, k * 0.78);
            const tx = (leftPad + availW * 0.5) - cx * k;
            const ty = (topPad + availH * 0.5) - cy * k;
            camera = { k, tx, ty };
        }
        applyCamera();
    }

    function zoom(factor, px = viewportWidth / 2, py = viewportHeight / 2) {
        if (!camera) return;
        camera = zoomMapCamera(camera, factor, px, py, baseK);
        applyCamera();
    }

    function focusOnActor(name) {
        const targetInAll = allSceneActors.find(a => a.name === name);
        if (targetInAll && activeFloorTabs.length > 1 && targetInAll.layer !== activeFloorLayer) {
            activeFloorLayer = targetInAll.layer;
            focusedActor = '';
            drawKey = '';
            render();
        }
        const actor = activeActors.find(a => a.name === name);
        if (!actor || !camera || !frame) return;
        focusedActor = focusedActor === name ? '' : name;
        for (const pin of markers.querySelectorAll('.igs-scene-mark-actors')) {
            pin.classList.toggle('is-focused', pin.dataset.actorName === focusedActor);
        }
        for (const btn of hudEl.querySelectorAll('[data-scene-focus-actor]')) {
            btn.setAttribute('aria-pressed', String(btn.dataset.sceneFocusActor === focusedActor));
        }
        if (focusedActor && viewportWidth && viewportHeight) {
            const wx = frame.x + actor.x * frame.cell;
            const wy = frame.y + actor.y * frame.cell;
            camera = centerMapCamera(camera, viewportWidth, viewportHeight, frame.width, frame.height, wx, wy);
            applyCamera();
        }
    }

    function repaintCanvases() {
        if (activeSketchMeta) {
            frame = paintSketchMap(canvases, activeSketchMeta);
        } else if (activeLayout) {
            frame = paintSceneMap(canvases, activeLayout, {
                time: activeTimeBucket,
                salt,
                worldview: activeTheme?.id || 'modern',
                layers,
                actors: activeActors,
                activeLayer: activeFloorLayer,
            });
        }
        if (frame) {
            sheet.style.width = `${frame.width}px`;
            sheet.style.height = `${frame.height}px`;
        }
    }

    function updateLayers(redrawCanvas = false) {
        if (redrawCanvas) repaintCanvases();
        for (const btn of element.querySelectorAll('[data-scene-layer]')) {
            btn.setAttribute('aria-pressed', String(Boolean(layers[btn.dataset.sceneLayer])));
        }
        for (const pin of markers.children) {
            pin.hidden = !layers[pin.dataset.sceneMarker];
        }
        if (leadersSvg) leadersSvg.hidden = !layers.actors;
        canvases.grid.hidden = !layers.grid;
        canvases.objects.hidden = !layers.objects;
    }

    function renderGameplayHud(meta) {
        if (!meta) return;
        lastHudMeta = meta;
        const { placeTitle, placeCrumb, summaryLine, theme, timeDisplay, weatherDisplay, timeBucket, canTravel, rtStatus } = meta;
        const narrow = isNarrow();

        const metaParts = [
            placeCrumb || theme.label,
            timeDisplay,
            weatherDisplay,
        ].filter(Boolean);

        const rosterSource = allSceneActors.length ? allSceneActors : activeActors;
        const orderedCast = [
            ...rosterSource.filter(a => !a.hero),
            ...rosterSource.filter(a => a.hero),
        ];

        const floorLabelOf = layerId => activeFloorTabs.find(t => t.id === layerId)?.name || '';

        const castItemsHtml = orderedCast.map(actor => {
            const url = !actor.hero ? (avatarFor?.(actor.name) || '') : '';
            const mono = actor.hero ? '★' : escapeHtml(Array.from(actor.name)[0] || '·');
            const faceInner = url
                ? `<img src="${escapeHtml(url)}" alt="" draggable="false" referrerpolicy="no-referrer">`
                : `<b class="igs-scene-coin-mono">${mono}</b>`;
            const baseRole = actor.hero ? '主角' : actor.foe ? '敌对' : '在场';
            const poseTag = POSE_LABELS[actor.pose] || '';
            const otherFloor = activeFloorTabs.length > 1 && actor.layer !== activeFloorLayer ? floorLabelOf(actor.layer) : '';
            const roleText = [otherFloor, baseRole, poseTag].filter(Boolean).join(' · ');
            const stateCls = `${actor.hero ? ' is-hero' : ''}${actor.foe ? ' is-foe' : ''}`;
            const numHtml = actor.numeral ? `<span class="igs-scene-cast-num">${escapeHtml(actor.numeral)}</span>` : `<span class="igs-scene-cast-num is-star">★</span>`;
            return `<li class="igs-scene-cast-item${stateCls}">` +
                `<button type="button" class="igs-scene-cast-btn" data-scene-focus-actor="${escapeHtml(actor.name)}" aria-pressed="${focusedActor === actor.name ? 'true' : 'false'}" title="点击定位：${escapeHtml(actor.name)}">` +
                    `<span class="igs-scene-coin"><span class="igs-scene-coin-face">${faceInner}</span></span>` +
                    `<span class="igs-scene-cast-tab">` +
                        numHtml +
                        `<span class="igs-scene-cast-name">${escapeHtml(actor.name)}</span>` +
                        `<span class="igs-scene-cast-role">${escapeHtml(roleText)}</span>` +
                    `</span>` +
                `</button>` +
            `</li>`;
        }).join('');

        const travelBtn = canTravel
            ? `<button type="button" class="igs-scene-travel-pill" data-map-act="travel">前往此地</button>`
            : '';

        hudEl.classList.toggle('is-narrow', narrow);
        hudEl.innerHTML =
            `<div class="igs-scene-plaque-wrap">` +
                `<div class="igs-scene-dial">${buildSkyDialSvg(timeBucket, weatherDisplay)}</div>` +
                `<div class="igs-scene-plaque">` +
                    `<p class="igs-scene-plaque-meta">${metaParts.map(p => `<span>${escapeHtml(p)}</span>`).join('<i aria-hidden="true">·</i>')}</p>` +
                    `<div class="igs-scene-plaque-head">` +
                        `<h3 class="igs-scene-plaque-title">${escapeHtml(placeTitle)}</h3>` +
                        travelBtn +
                    `</div>` +
                    (summaryLine && !narrow ? `<p class="igs-scene-plaque-desc" title="${escapeHtml(summaryLine)}">${escapeHtml(summaryLine)}</p>` : '') +
                `</div>` +
            `</div>` +
            (orderedCast.length ? `<ol class="igs-scene-roster${narrow ? ' is-rail' : ''}" aria-label="在场人物">${castItemsHtml}</ol>` : '');

        const floorChips = activeFloorTabs.length > 1
            ? activeFloorTabs.map(fl =>
                `<button type="button" class="igs-scene-layer-chip is-floor" data-scene-floor="${escapeHtml(fl.id)}" aria-pressed="${fl.id === activeFloorLayer ? 'true' : 'false'}">${escapeHtml(fl.name)}</button>`
            ).join('')
            : '';

        const layerChips = Object.entries(LAYERS).map(([key, label]) =>
            `<button type="button" class="igs-scene-layer-chip" data-scene-layer="${key}" aria-pressed="${layers[key] ? 'true' : 'false'}">${label}</button>`
        ).join('');

        const mobileModeChip = rtStatus
            ? `<button type="button" class="igs-scene-layer-chip" data-scene-act="toggle-scribe-mode">${rtStatus.mode === 'on-demand' ? '按需测绘' : rtStatus.mode === 'off' ? '测绘已关' : '自动测绘'}</button>`
            : '';

        if (narrow) {
            footEl.innerHTML =
                (mobileLayersOpen ? `<div class="igs-scene-mobile-layers" role="group" aria-label="图层与测绘开关">${floorChips}${layerChips}${mobileModeChip}</div>` : '') +
                `<div class="igs-scene-foot-bar is-mobile">` +
                    `<div class="igs-scene-scale-box">${COMPASS_SVG}<span class="igs-scene-scale-rule" aria-hidden="true"><i></i><i></i></span><span class="igs-scene-scale-val" data-scene-scale-text>6 米</span></div>` +
                    `<span class="igs-scene-foot-hint">${rtStatus?.busy ? '正在勘绘平面…' : '拖动平移 · 双指缩放'}</span>` +
                    `<button type="button" class="igs-scene-layer-toggle" data-scene-act="toggle-mobile-layers" aria-expanded="${mobileLayersOpen ? 'true' : 'false'}">图层</button>` +
                `</div>`;
        } else {
            const floorGroupHtml = floorChips
                ? `<div class="igs-scene-layer-row is-floors" role="group" aria-label="楼层切换">${floorChips}</div><span class="igs-scene-foot-sep" aria-hidden="true"></span>`
                : '';
            footEl.innerHTML =
                `<div class="igs-scene-foot-bar">` +
                    `<div class="igs-scene-scale-box" title="指北针与测绘比例尺">` +
                        `${COMPASS_SVG}` +
                        `<span class="igs-scene-north">北</span>` +
                        `<span class="igs-scene-scale-rule" aria-hidden="true"><i></i><i></i><i></i><i></i></span>` +
                        `<span class="igs-scene-scale-val" data-scene-scale-text>6 米</span>` +
                    `</div>` +
                    `<span class="igs-scene-foot-sep" aria-hidden="true"></span>` +
                    floorGroupHtml +
                    `<div class="igs-scene-layer-row" role="group" aria-label="图层开关">${layerChips}</div>` +
                `</div>`;
        }
        updateScaleReadout();
    }

    // 四方世界式棋子同室防重叠松弛（settle）：2048 画布下姓名牌与圆章约占 144 画布像素，相邻并坐角色在同室内微幅错开（主角锚定不动），偏离原格超 0.28 格时绘出铁胆圆点虚线引线
    function settleActorTokens(actors, checked, frameObj, layer = '') {
        if (!checked?.derived || !frameObj || actors.length <= 1) return actors;
        const { w: W, h: H, owner } = checked.derived;
        const own = owner[layer] || [];
        const minSep = Math.min(1.85, Math.max(1.34, 144 / Math.max(64, frameObj.cell)));
        const pts = actors.map(a => ({ ...a }));

        const inSameRoomOrMap = (ai, x, y, ax, ay) => {
            if (x < 0.45 || y < 0.45 || x > W - 0.45 || y > H - 0.45) return false;
            if (Math.hypot(x - ax, y - ay) > 1.45) return false;
            const cx = Math.floor(x), cy = Math.floor(y);
            const cellOwner = own[cy * W + cx];
            if (ai >= 0) return cellOwner === ai;
            return cellOwner >= 0;
        };

        for (let iter = 0; iter < 24; iter++) {
            for (let i = 0; i < pts.length; i++) {
                for (let j = i + 1; j < pts.length; j++) {
                    const A = pts[i], B = pts[j];
                    let dx = B.x - A.x, dy = B.y - A.y;
                    let dist = Math.hypot(dx, dy);
                    if (dist >= minSep - 1e-3) continue;
                    if (dist < 0.001) {
                        const ang = (i * 1.7 + j * 2.3) % (Math.PI * 2);
                        dx = Math.cos(ang);
                        dy = Math.sin(ang);
                        dist = 1;
                    } else {
                        dx /= dist;
                        dy /= dist;
                    }
                    const push = (minSep - dist) * 0.65;
                    const wA = A.hero ? 0 : (B.hero ? 1 : 0.5);
                    const wB = 1 - wA;
                    if (wA > 0) {
                        const axNext = A.x - dx * push * wA;
                        const ayNext = A.y - dy * push * wA;
                        if (inSameRoomOrMap(A.areaIdx, axNext, ayNext, A.anchorX, A.anchorY)) {
                            A.x = axNext;
                            A.y = ayNext;
                        }
                    }
                    if (wB > 0) {
                        const bxNext = B.x + dx * push * wB;
                        const byNext = B.y + dy * push * wB;
                        if (inSameRoomOrMap(B.areaIdx, bxNext, byNext, B.anchorX, B.anchorY)) {
                            B.x = bxNext;
                            B.y = byNext;
                        }
                    }
                }
            }
        }
        return pts;
    }

    // 仅在 DOM 标记层放置可交互点击的人物圆章棋子；房间地名、构件引线标签与红铅笔注记全部由 Places 积分图直接手书于图纸
    function paintActorTokens(actors) {
        markers.replaceChildren();
        leadersSvg.replaceChildren();
        if (!frame) return;

        leadersSvg.setAttribute('viewBox', `0 0 ${frame.width} ${frame.height}`);
        const isDark = activeTheme?.scheme === 'dark';
        const ringStroke = isDark ? 'rgba(226, 232, 240, 0.86)' : 'rgba(38, 27, 20, 0.86)';
        const haloStroke = isDark ? 'rgba(11, 18, 32, 0.82)' : 'rgba(238, 229, 210, 0.88)';

        for (const actor of actors) {
            const px = frame.x + actor.x * frame.cell;
            const py = frame.y + actor.y * frame.cell;
            const ax = frame.x + (actor.anchorX ?? actor.x) * frame.cell;
            const ay = frame.y + (actor.anchorY ?? actor.y) * frame.cell;

            if (Math.hypot(actor.x - (actor.anchorX ?? actor.x), actor.y - (actor.anchorY ?? actor.y)) > 0.28 && doc.createElementNS) {
                const g = doc.createElementNS(SVG_NS, 'g');
                g.setAttribute('class', 'igs-scene-actor-leader');
                const r = Math.max(5.5, frame.cell * 0.075);

                const haloLine = doc.createElementNS(SVG_NS, 'line');
                haloLine.setAttribute('x1', ax.toFixed(1));
                haloLine.setAttribute('y1', ay.toFixed(1));
                haloLine.setAttribute('x2', px.toFixed(1));
                haloLine.setAttribute('y2', py.toFixed(1));
                haloLine.setAttribute('stroke', haloStroke);
                haloLine.setAttribute('stroke-width', '5');
                haloLine.setAttribute('stroke-linecap', 'round');

                const dashLine = doc.createElementNS(SVG_NS, 'line');
                dashLine.setAttribute('x1', ax.toFixed(1));
                dashLine.setAttribute('y1', ay.toFixed(1));
                dashLine.setAttribute('x2', px.toFixed(1));
                dashLine.setAttribute('y2', py.toFixed(1));
                dashLine.setAttribute('stroke', ringStroke);
                dashLine.setAttribute('stroke-width', '2.2');
                dashLine.setAttribute('stroke-dasharray', '5 4');
                dashLine.setAttribute('stroke-linecap', 'round');

                const cellRing = doc.createElementNS(SVG_NS, 'circle');
                cellRing.setAttribute('cx', ax.toFixed(1));
                cellRing.setAttribute('cy', ay.toFixed(1));
                cellRing.setAttribute('r', r.toFixed(1));
                cellRing.setAttribute('fill', haloStroke);
                cellRing.setAttribute('stroke', ringStroke);
                cellRing.setAttribute('stroke-width', '2.2');

                g.append(haloLine, dashLine, cellRing);
                leadersSvg.append(g);
            }

            const pin = doc.createElement('button');
            pin.type = 'button';
            pin.className = `igs-scene-mark igs-scene-mark-actors${actor.hero ? ' is-hero' : ''}${actor.foe ? ' is-foe' : ''}${focusedActor === actor.name ? ' is-focused' : ''}`;
            pin.style.left = `${px}px`;
            pin.style.top = `${py}px`;
            pin.dataset.sceneMarker = 'actors';
            pin.dataset.actorName = actor.name;
            pin.setAttribute('aria-label', `定位人物：${actor.name}`);

            const disc = doc.createElement('span');
            disc.className = 'igs-scene-token-disc';

            const face = doc.createElement('span');
            face.className = 'igs-scene-portrait';
            face.textContent = actor.hero ? '★' : Array.from(actor.name)[0] || '·';
            const url = !actor.hero ? (avatarFor?.(actor.name) || '') : '';
            if (url) {
                const img = doc.createElement('img');
                img.alt = '';
                img.referrerPolicy = 'no-referrer';
                img.addEventListener('load', () => face.append(img), { once: true });
                img.src = url;
            }
            disc.append(face);

            if (actor.facing) {
                const dirEl = doc.createElement('i');
                dirEl.className = 'igs-scene-token-dir';
                dirEl.dataset.dir = actor.facing;
                dirEl.setAttribute('aria-hidden', 'true');
                disc.append(dirEl);
            }

            if (!actor.hero && actor.numeral) {
                const badge = doc.createElement('span');
                badge.className = 'igs-scene-token-num';
                badge.textContent = actor.numeral;
                pin.append(disc, badge);
            } else {
                pin.append(disc);
            }
            const text = doc.createElement('span');
            text.className = 'igs-scene-mark-text';
            text.textContent = actor.name;
            pin.append(text);
            markers.append(pin);
        }
    }

    function actorsFromCheckedMap(checked, foeSet, heroLabel) {
        const raw = (checked?.map?.actors || []).filter(a => !a.hidden && a.name);
        const areas = checked?.map?.areas || [];
        const fallbackLayer = checked?.derived?.layers?.[0] || '';
        let numIdx = 1;
        return raw.map(a => {
            const hero = a.side === 'player' || a.name === heroLabel;
            const foe = a.side === 'foe' || foeSet.has(a.name);
            const areaIdx = areas.findIndex(ar => ar.id === a.area);
            const layer = areaIdx >= 0 ? (areas[areaIdx].layer || '') : fallbackLayer;
            const ax = a.at[0] + 0.5;
            const ay = a.at[1] + 0.5;
            return {
                name: a.name,
                x: ax,
                y: ay,
                anchorX: ax,
                anchorY: ay,
                areaIdx,
                layer,
                facing: a.facing || 's',
                pose: a.pose || 'stand',
                hero,
                foe,
                numeral: hero ? '' : zhNumeral(numIdx++),
            };
        });
    }

    function render() {
        attachRuntime();
        const rt = resolveRuntime();
        const rtStatus = rt && typeof rt.getStatus === 'function' ? rt.getStatus() : null;

        const loc = ctxState.location;
        const live = ctxState.liveScene || null;
        const viewingCurrentScene = !loc || !ctxState.currentId || loc.id === ctxState.currentId
            || (ctxState.sceneName && loc.name === ctxState.sceneName);

        const inlineParsed = viewingCurrentScene && live?.inlineLayout
            ? { status: 'ready', layout: live.inlineLayout }
            : { status: 'empty' };
        const tableParsed = readSceneMapLayout(loc?.sceneLayout);
        const parsed = inlineParsed.status === 'ready' ? inlineParsed : tableParsed;

        const rawViewName = (viewingCurrentScene && ctxState.sceneName && (!loc?.name || ctxState.sceneName.includes(loc.name)))
            ? ctxState.sceneName
            : (loc?.name || ctxState.sceneName || '当前所在');
        const locDesc = String(loc?.description || '').trim();
        const liveNarration = viewingCurrentScene ? String(live?.narration || '').trim() : '';
        const combinedStoryText = [locDesc, liveNarration].filter(Boolean).join('\n');

        const texts = [
            rawViewName,
            combinedStoryText,
            ctxState.regionCrumb,
            ...(Array.isArray(ctxState.siblings) ? ctxState.siblings.flatMap(s => [s?.name, s?.description]) : []),
        ];
        const effectiveWorldview = resolveSceneMapWorldview({
            worldview: (parsed.status === 'ready' && parsed.layout.worldview) || ctxState.worldview,
            texts,
        });
        const theme = getSceneWorldviewTheme(effectiveWorldview);
        activeTheme = theme;

        element.dataset.sceneScheme = theme.scheme;
        element.style.setProperty('--scene-canvas-bg', theme.canvasBg);
        element.style.setProperty('--scene-accent', theme.accent);
        element.style.setProperty('--scene-note-bg', theme.noteBg);
        element.style.setProperty('--scene-note-ink', theme.noteInk);
        element.style.setProperty('--scene-note-border', theme.noteBorder);

        const chatId = (() => { try { return String(getChatId?.() || ''); } catch { return ''; } })();

        // 查找副模型实时测绘缓存（提前读取以便合并已勘绘出的同场角色名单，防止阅读器停在标题子页时漏掉已绘角色）
        const storedEntry = rt && typeof rt.getStoredMap === 'function' ? rt.getStoredMap(rawViewName, { chatId }) : null;
        const storedActors = Array.isArray(storedEntry?.map?.actors) ? storedEntry.map.actors : [];
        const storedAllyNames = storedActors.filter(a => a && !a.hidden && a.side !== 'player' && a.side !== 'foe').map(a => a.name);
        const storedFoeNames = storedActors.filter(a => a && !a.hidden && a.side === 'foe').map(a => a.name);

        const tableChars = Array.isArray(loc?.characters) ? loc.characters : [];
        const liveChars = viewingCurrentScene && Array.isArray(live?.present) ? live.present : [];
        const foeChars = viewingCurrentScene && Array.isArray(live?.foes) ? live.foes : [];
        const heroLabel = String(live?.heroName || storedActors.find(a => a?.side === 'player')?.name || '').trim() || '你';
        const mergedCharacters = [...new Set(
            [...liveChars, ...foeChars, ...storedAllyNames, ...storedFoeNames, ...tableChars]
                .map(s => String(s || '').trim())
                .filter(s => s && s !== heroLabel),
        )];
        const foeSet = new Set([...foeChars, ...storedFoeNames].map(s => String(s || '').trim()).filter(Boolean));

        const roster = [{ name: heroLabel, side: 'player' }];
        for (const cName of mergedCharacters) {
            if (cName !== heroLabel && !roster.some(r => r.name === cName)) {
                roster.push({ name: cName, side: foeSet.has(cName) ? 'foe' : 'ally' });
            }
        }

        lastSurveyPayload = {
            chatId,
            placeName: rawViewName,
            regionName: ctxState.regionCrumb || '',
            timeText: ctxState.time || '',
            weatherText: ctxState.weather || '',
            present: mergedCharacters.filter(n => !foeSet.has(n)),
            foes: [...foeSet],
            storyText: liveNarration || locDesc,
            placeDescription: locDesc,
            tableSceneLayout: loc?.sceneLayout || '',
            worldview: effectiveWorldview,
        };

        // 更新顶栏测绘模式按钮状态
        if (modeBtn) {
            modeBtn.hidden = !rtStatus;
            if (rtStatus) {
                const modeLabel = rtStatus.mode === 'on-demand' ? '按需测绘' : rtStatus.mode === 'off' ? '测绘已关' : '自动测绘';
                modeBtn.textContent = modeLabel;
                modeBtn.dataset.scribeMode = rtStatus.mode;
                modeBtn.title = rtStatus.mode === 'auto'
                    ? '当前：每轮 AI 回复后后台自动静默测绘（点击切换为「仅点开地图时按需绘制」省额度）'
                    : rtStatus.mode === 'on-demand'
                        ? '当前：仅点开地图时按需绘制（点击切换为「每轮回复后后台自动绘制」）'
                        : '当前已关闭副模型实时测绘（点击重新开启自动测绘）';
            }
        }

        // 按需绘制模式下，点开尚无存图的场所时自动发起一次实时勘绘
        if (rt && rtStatus && rtStatus.mode === 'on-demand' && !storedEntry && parsed.status !== 'ready' && !rtStatus.busy) {
            const reqKey = `${chatId}|${rawViewName}`;
            if (!autoRequestedPlaces.has(reqKey)) {
                autoRequestedPlaces.add(reqKey);
                void rt.surveyScene(lastSurveyPayload);
            }
        }

        const timeBucket = resolveWeatherFxTime(ctxState.time) || ctxState.time || '';
        activeTimeBucket = timeBucket;
        let bannerText = '';
        if (rtStatus?.busy) {
            bannerText = rtStatus.phase === 'updating' ? '测绘书记正在增量更新现场站位与变化…' : '测绘书记正在实时勘绘当前空间平面…';
        } else if (rtStatus?.phase === 'error' && rtStatus.error && !storedEntry) {
            bannerText = `副模型测绘未完成（${rtStatus.error}）· 已展示推演平面`;
        } else if (tableParsed.status === 'invalid' && !storedEntry) {
            bannerText = '场景布局格式有误 · 已按当前剧情测绘平面';
        }

        if (rerollBtn) {
            rerollBtn.hidden = false;
            rerollBtn.disabled = Boolean(rtStatus?.busy);
            rerollBtn.title = rt && rtStatus?.mode !== 'off' ? '调用副模型重新勘绘当前空间平面' : '切换局部平面构图';
        }
        if (placesBtn) placesBtn.hidden = false;
        bannerEl.textContent = [ctxState.hostMessage, bannerText].filter(Boolean).join(' · ');

        // 决定本次渲染的数据源：
        // 1) 副模型实时测绘结果 storedEntry；
        // 2) 内联 <SceneMap> 或数据库「场景布局」JSON；
        // 3) 若副模型正在实时勘绘尚无存图的新地点，先展示四方世界同款「勘绘中」羊皮速写纸；
        // 4) 标杆展示场景或离线环境回退至原生多边形推演图。
        const showcaseCandidate = WORLDVIEW_SCRIBE_MAPS[effectiveWorldview];
        const isShowcaseMatch = showcaseCandidate && showcaseCandidate.place.name === rawViewName;

        let checkedScene = null;
        let sketchOnly = false;

        if (storedEntry?.map) {
            checkedScene = checkMap(storedEntry.map, {
                roster,
                hero: heroLabel,
                mode: 'delta',
                fillMissingRoster: true,
                preserveExistingActors: true,
            });
        } else if (parsed.status === 'ready') {
            checkedScene = parsed.layout.sceneMap
                ? checkMap(parsed.layout.sceneMap.map, { roster, hero: heroLabel, mode: 'delta', fillMissingRoster: true })
                : ensureCheckedSceneMap(parsed.layout, { roster, hero: heroLabel, placeName: rawViewName, fillMissingRoster: true });
        } else if (isShowcaseMatch) {
            checkedScene = checkMap(showcaseCandidate, { roster, hero: heroLabel, mode: 'delta', fillMissingRoster: true });
        } else if (rtStatus?.busy) {
            sketchOnly = true;
        } else {
            const seed = `${chatId}|${loc?.id || rawViewName}|${effectiveWorldview}|${salt}`;
            const base = generateNearSceneLayout({
                name: rawViewName,
                description: combinedStoryText,
                worldview: effectiveWorldview,
                salt,
                seedKey: `${chatId}|${loc?.id || rawViewName}`,
            }).layout;
            const dressed = dressSceneLayout(base, { worldview: effectiveWorldview, placeName: rawViewName, seed, enableDressing: true });
            const settled = populateAndSettleActors(dressed.layout, dressed.grid, {
                characters: mergedCharacters,
                foes: foeSet,
                includeHero: !dressed.layout.actors.some(a => a.hero),
                heroLabel,
                seed,
            });
            checkedScene = ensureCheckedSceneMap({ ...dressed.layout, actors: settled, name: rawViewName }, {
                roster,
                hero: heroLabel,
                placeName: rawViewName,
                fillMissingRoster: true,
            });
        }

        if (checkedScene && !sketchOnly && !checkedScene.dressing) {
            checkedScene = dressCheckedSceneMap(checkedScene, {
                worldview: effectiveWorldview,
                placeKey: storedEntry?.placeKey || placeKey(rawViewName),
                previousDressing: storedEntry?.dressing || null,
            });
        }

        const curPlaceKey = storedEntry?.placeKey || placeKey(rawViewName) || rawViewName;
        if (curPlaceKey !== lastPlaceKeyForLayer) {
            lastPlaceKeyForLayer = curPlaceKey;
            activeFloorLayer = '';
        }

        const derivedLayers = checkedScene?.derived?.layers || [''];
        if (derivedLayers.length > 1) {
            const rawLayers = checkedScene?.map?.layers || [];
            activeFloorTabs = derivedLayers.map((id, i) => {
                const hit = rawLayers.find(l => l.id === id);
                return { id, name: hit?.name || `${i + 1}F`, elev: hit?.elev ?? i };
            });
            if (!derivedLayers.includes(activeFloorLayer)) {
                const heroAct = (checkedScene?.map?.actors || []).find(a => a.side === 'player' || a.name === heroLabel);
                const heroArea = (checkedScene?.map?.areas || []).find(ar => ar.id === heroAct?.area);
                activeFloorLayer = (heroArea && derivedLayers.includes(heroArea.layer)) ? heroArea.layer : derivedLayers[0];
            }
        } else {
            activeFloorTabs = [];
            activeFloorLayer = derivedLayers[0] || '';
        }

        const nextDrawKey = JSON.stringify([
            chatId, rawViewName, effectiveWorldview, timeBucket, salt, sketchOnly,
            activeFloorLayer,
            storedEntry?.updatedAt || 0,
            checkedScene?.map || null,
            mergedCharacters, [...foeSet], heroLabel,
        ]);

        if (drawKey !== nextDrawKey) {
            drawKey = nextDrawKey;
            if (sketchOnly) {
                let numIdx = 1;
                allSceneActors = roster.map((r, i) => ({
                    name: r.name,
                    x: 9 + (i - (roster.length - 1) / 2) * 2.2,
                    y: r.side === 'player' ? 8.2 : 5.6,
                    anchorX: 9 + (i - (roster.length - 1) / 2) * 2.2,
                    anchorY: r.side === 'player' ? 8.2 : 5.6,
                    layer: '',
                    facing: 's',
                    pose: 'stand',
                    hero: r.side === 'player',
                    foe: r.side === 'foe',
                    numeral: r.side === 'player' ? '' : zhNumeral(numIdx++),
                }));
                activeActors = allSceneActors;
                activeLayout = null;
                activeSketchMeta = {
                    worldview: effectiveWorldview,
                    title: rawViewName,
                    subtitle: ctxState.regionCrumb || theme.subtitle,
                    statusNote: '正在勘绘现场平面…',
                    actors: activeActors,
                };
            } else {
                activeSketchMeta = null;
                activeLayout = {
                    name: rawViewName,
                    worldview: effectiveWorldview,
                    cover: checkedScene?.map?.place?.cover || 'indoor',
                    areas: checkedScene?.map?.areas || [],
                    sceneMap: checkedScene,
                };
                allSceneActors = actorsFromCheckedMap(checkedScene, foeSet, heroLabel);
                const onThisFloor = derivedLayers.length > 1
                    ? allSceneActors.filter(a => a.layer === activeFloorLayer)
                    : allSceneActors;
                const prelimFrame = sceneMapFrame(checkedScene);
                activeActors = settleActorTokens(onThisFloor, checkedScene, prelimFrame, activeFloorLayer);
            }

            repaintCanvases();
            paintActorTokens(activeActors);
            updateLayers(false);
            fit();
        }

        const hasOutdoor = activeLayout && (activeLayout.cover === 'outdoor' || activeLayout.areas.some(a => a.cover === 'outdoor'));
        if (hasOutdoor && ctxState.weather) {
            applyWeatherFx(weatherEl, {
                weather: ctxState.weather,
                time: ctxState.time,
                location: rawViewName,
                settings: normalizeWeatherFxSettings(ctxState.weatherFx),
            });
        } else {
            cancelWeatherFx(weatherEl);
        }

        const canTravel = Boolean(
            loc?.id && loc?.name && loc?.rowId
            && ctxState.currentId && loc.id !== ctxState.currentId
            && !(loc.issues || []).includes('地点ID重复')
        );
        const { title: placeTitle, crumb: placeCrumb } = splitPlaceHierarchy(rawViewName, ctxState.regionCrumb);
        const summaryLine = summarizeSceneLine(locDesc, liveNarration);
        renderGameplayHud({
            placeTitle,
            placeCrumb,
            summaryLine,
            theme,
            timeDisplay: formatTimeDisplay(ctxState.time, timeBucket),
            weatherDisplay: formatWeatherDisplay(ctxState.weather),
            timeBucket,
            canTravel,
            rtStatus,
        });
    }

    element.addEventListener('click', event => {
        const actorPin = event.target.closest?.('.igs-scene-mark-actors');
        if (actorPin) {
            event.preventDefault();
            event.stopPropagation();
            focusOnActor(actorPin.dataset.actorName || '');
            return;
        }
        const focusBtn = event.target.closest?.('[data-scene-focus-actor]');
        if (focusBtn) {
            event.preventDefault();
            event.stopPropagation();
            focusOnActor(focusBtn.dataset.sceneFocusActor || '');
            return;
        }
        const floorBtn = event.target.closest?.('[data-scene-floor]');
        if (floorBtn) {
            event.preventDefault();
            event.stopPropagation();
            const nextFloor = floorBtn.dataset.sceneFloor || '';
            if (nextFloor !== activeFloorLayer) {
                activeFloorLayer = nextFloor;
                focusedActor = '';
                drawKey = '';
                render();
            }
            return;
        }
        const layerBtn = event.target.closest?.('[data-scene-layer]');
        if (layerBtn) {
            event.preventDefault();
            event.stopPropagation();
            const key = layerBtn.dataset.sceneLayer;
            if (key in layers) {
                layers[key] = !layers[key];
                const needsCanvasRedraw = key === 'landmarks' || key === 'notes' || key === 'objects';
                updateLayers(needsCanvasRedraw);
                renderGameplayHud(lastHudMeta);
            }
            return;
        }
        const actBtn = event.target.closest?.('[data-scene-act]');
        if (!actBtn) return;
        event.preventDefault();
        event.stopPropagation();
        const act = actBtn.dataset.sceneAct;

        if (act === 'toggle-mobile-layers') { mobileLayersOpen = !mobileLayersOpen; renderGameplayHud(lastHudMeta); return; }
        if (act === 'zoom-in') { zoom(1.32); return; }
        if (act === 'zoom-out') { zoom(1 / 1.32); return; }
        if (act === 'reset-view') { focusedActor = ''; fit(); renderGameplayHud(lastHudMeta); return; }
        if (act === 'toggle-scribe-mode') {
            const rt = resolveRuntime();
            if (rt && typeof rt.setMode === 'function') {
                const cur = rt.getStatus().mode;
                const next = cur === 'auto' ? 'on-demand' : 'auto';
                void rt.setMode(next);
            }
            return;
        }
        if (act === 'reroll') {
            const rt = resolveRuntime();
            if (rt && rt.getStatus().mode !== 'off' && lastSurveyPayload) {
                void rt.surveyScene({ ...lastSurveyPayload, force: true });
                return;
            }
            salt += 1;
            render();
        }
    });

    const viewportPoint = event => {
        const box = viewport.getBoundingClientRect();
        return [event.clientX - box.left, event.clientY - box.top];
    };
    viewport.addEventListener('wheel', event => {
        event.preventDefault();
        zoom(event.deltaY < 0 ? 1.18 : 1 / 1.18, ...viewportPoint(event));
    }, { passive: false });
    viewport.addEventListener('dblclick', event => zoom(1.42, ...viewportPoint(event)));
    viewport.addEventListener('keydown', event => {
        const dirs = { ArrowLeft: [42, 0], ArrowRight: [-42, 0], ArrowUp: [0, 42], ArrowDown: [0, -42] };
        const offset = dirs[event.key];
        if (!camera || !offset) return;
        event.preventDefault();
        event.stopPropagation();
        camera = panMapCamera(camera, ...offset);
        applyCamera();
    });

    const pointers = new Map();
    viewport.addEventListener('pointerdown', event => {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        if (event.target.closest?.('.igs-scene-mark-actors') || pointers.size >= 2) return;
        viewport.setPointerCapture?.(event.pointerId);
        pointers.set(event.pointerId, viewportPoint(event));
        viewport.classList.add('is-dragging');
        if (mobileLayersOpen) { mobileLayersOpen = false; renderGameplayHud(lastHudMeta); }
    });
    viewport.addEventListener('pointermove', event => {
        const prev = pointers.get(event.pointerId);
        if (!prev || !camera) return;
        const next = viewportPoint(event);
        const other = [...pointers].find(([pid]) => pid !== event.pointerId)?.[1];
        pointers.set(event.pointerId, next);
        if (!other) {
            camera = panMapCamera(camera, next[0] - prev[0], next[1] - prev[1]);
            applyCamera();
            return;
        }
        const d0 = Math.hypot(prev[0] - other[0], prev[1] - other[1]);
        const d1 = Math.hypot(next[0] - other[0], next[1] - other[1]);
        if (d0 > 0 && d1 > 0) zoom(d1 / d0, (next[0] + other[0]) / 2, (next[1] + other[1]) / 2);
    });
    const release = event => {
        pointers.delete(event.pointerId);
        viewport.classList.toggle('is-dragging', pointers.size > 0);
    };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(name, release);

    const ResizeObserver = doc.defaultView?.ResizeObserver;
    const observer = ResizeObserver && new ResizeObserver(() => {
        const { width, height } = viewport.getBoundingClientRect();
        if (Math.abs(width - viewportWidth) > 1 || Math.abs(height - viewportHeight) > 1) {
            fit();
            renderGameplayHud(lastHudMeta);
        }
    });
    observer?.observe(viewport);

    function setContext(next = {}) {
        ctxState = { ...ctxState, ...next };
        render();
    }

    return {
        element,
        setContext,
        setLocation(next, sceneName = '') {
            setContext({ location: next || { name: sceneName || '' }, sceneName });
        },
        close() {
            unsubRuntime?.();
            unsubRuntime = null;
            cancelWeatherFx(weatherEl);
            observer?.disconnect();
            element.remove();
        },
    };
}
