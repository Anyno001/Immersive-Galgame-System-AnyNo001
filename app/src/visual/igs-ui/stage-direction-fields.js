import { esc } from './reader-value-utils.js';
import { checkbox, field, rangeInput, segmentedInput, selectInput } from './settings-fields.js';
import { collapsible, featureRow, perfItem, renderWordListField } from './fx-settings-fields.js';
import {
    CG_INTERLUDE_LABELS,
    CG_INTERLUDE_STYLES,
    SCENE_TRANSITION_LABELS,
    SCENE_TRANSITION_STYLES,
    SPRITE_ACTION_KINDS,
    SPRITE_ACTION_LABELS,
} from './stage-direction-settings.js';
import { normalizeStageDirectionSettings } from './stage-direction-runtime.js';
import { AMBIENT_KINDS, AMBIENT_LABELS, normalizeAmbientSoundSettings, normalizeBgmSettings } from './scene-audio.js';
import { normalizeTextFxSettings } from './text-fx.js';
import { isPackKind } from '../../scene/fx-packs.js';
import { BILINGUAL_DISPLAYS, BILINGUAL_DISPLAY_LABELS, BILINGUAL_LAYOUTS, BILINGUAL_LAYOUT_LABELS, isBilingualRuby, normalizeBilingualSettings } from './bilingual-text.js';
import { CLICK_WAIT_MARK_LABELS, normalizeClickWaitMarkSettings } from './click-wait-mark.js';
import { normalizeWaitStageSettings } from './wait-stage.js';
import { DAILY_FX_LABELS, normalizeDailyFxSettings } from './fx-daily-model.js';
import { DAILY_FX_KINDS } from '../../scene/daily-fx-directives.js';
import { FX_WORLDVIEW_ONLY } from '../../scene/fx-era.js';
import { normalizeUiSoundSettings } from './ui-sfx.js';
import { normalizeAudioMasterSettings } from './audio-bus.js';
import { BGM_MOOD_LABELS, BGM_PACK_LABELS, BGM_PACKS } from './bgm-library.js';
import { isDefaultBgmTrack } from '../../bgm/merge-default-bgm.js';

const P = 'readerSettings';
const encSeg = (value) => encodeURIComponent(String(value == null ? '' : value));

const grid = (body) => `<div class="igs-source-filter-grid">${body}</div>`;

function renderStageFields(s, more) {
    const transition = featureRow(more, 'transition', `${P}.sceneTransition.enabled`, s.sceneTransition.enabled, '背景与立绘转场', '换场过渡', grid(
        field(`${P}.sceneTransition.style`, '换地点转场', selectInput(`${P}.sceneTransition.style`, s.sceneTransition.style, SCENE_TRANSITION_STYLES.map((id) => [id, SCENE_TRANSITION_LABELS[id]])))
        + field(`${P}.sceneTransition.speed`, '转场速度', segmentedInput(`${P}.sceneTransition.speed`, s.sceneTransition.speed, [['fast', '快'], ['medium', '中'], ['slow', '慢']], '转场速度'))));
    const tint = featureRow(more, 'tint', `${P}.timeTint.enabled`, s.timeTint.enabled, '环境滤镜', '按时段与天气调色', field(`${P}.timeTint.strength`, '调色强度', segmentedInput(`${P}.timeTint.strength`, s.timeTint.strength, [['light', '弱'], ['medium', '中'], ['strong', '强']], '调色强度'))
        + checkbox(`${P}.timeTint.night`, s.timeTint.night, '夜间压暗'));
    const motion = featureRow(more, 'sprite-motion', `${P}.spriteMotion.enabled`, s.spriteMotion.enabled, '立绘活动', '呼吸、轻弹、登退场', grid(
        checkbox(`${P}.spriteMotion.breathing`, s.spriteMotion.breathing, '待机呼吸')
        + checkbox(`${P}.spriteMotion.speakBounce`, s.spriteMotion.speakBounce, '说话轻弹')
        + checkbox(`${P}.spriteMotion.enterExit`, s.spriteMotion.enterExit, '登场 / 退场')
        + checkbox(`${P}.spriteMotion.castBreathing`, s.spriteMotion.castBreathing, '同屏角色呼吸')
        + checkbox(`${P}.spriteMotion.castLean`, s.spriteMotion.castLean, '同屏角色看向说话人')));
    const actions = featureRow(more, 'sprite-actions', `${P}.spriteActions.enabled`, s.spriteActions.enabled, '情绪动作', '按情绪跳、抖', SPRITE_ACTION_KINDS.map((kind) => renderWordListField(`spriteActions.${kind}`, SPRITE_ACTION_LABELS[kind], s.spriteActions[kind])).join(''));
    const camera = featureRow(more, 'camera', `${P}.camera.enabled`, s.camera.enabled, '镜头语言', '推镜、特写', grid(
        checkbox(`${P}.camera.kenBurns`, s.camera.kenBurns, '背景缓慢推镜')
        + checkbox(`${P}.camera.parallax`, s.camera.parallax, '鼠标视差（电脑端）')
        + checkbox(`${P}.camera.closeUp`, s.camera.closeUp, '情绪特写')
        + checkbox(`${P}.camera.impact`, s.camera.impact, '情绪冲击推近（带音效）')
        + checkbox(`${P}.camera.aiShots`, s.camera.aiShots, 'AI 镜头指令'))
        + (s.camera.closeUp ? renderWordListField('camera.closeUpEmotions', '特写触发情绪', s.camera.closeUpEmotions) : '')
        + (s.camera.impact ? renderWordListField('camera.impactEmotions', '冲击触发情绪', s.camera.impactEmotions) : ''));
    const cast = featureRow(more, 'stage-cast', `${P}.stageCast.enabled`, s.stageCast.enabled, '多角色同屏（实验）', '电脑3人、手机2人', checkbox(`${P}.stageCast.alignHeads`, s.stageCast.alignHeads, '底部贴齐立绘（需透明底立绘）')
        + checkbox(`${P}.stageCast.romanceDuo`, s.stageCast.romanceDuo, '亲密演出时保留同屏角色')
        + checkbox(`${P}.stageCast.castReact`, s.stageCast.castReact, '同屏角色反应')
        + '<small class="igs-perf-item-hint">同屏角色靠近、拉开等走位，需同时开启「立绘转身与走位」</small>');
    const turn = featureRow(more, 'sprite-turn', `${P}.stageCast.castStage`, s.stageCast.castStage, '立绘转身与走位', '支持单人背对、回眸、转身离开等动作', checkbox(`${P}.stageCast.backHint`, s.stageCast.backHint, '背影时对话框旁提示'));
    const cgOn = CG_INTERLUDE_STYLES.some((id) => s.cgEntrance.styles[id]);
    const nsfwOn = s.cgEntrance.nsfw !== 'off';
    const cgEntrance = perfItem(more, 'cg-interlude', `<button type="button" class="igs-switch${cgOn ? ' is-on' : ''}" data-action="cg-entrance-all:${cgOn ? 'off' : 'on'}" aria-pressed="${cgOn ? 'true' : 'false'}"><i></i><span>过场 CG 出场</span></button>`, { on: cgOn, hint: cgOn ? '从勾选效果中随机播放' : '未勾选时关闭', detail: grid(
        CG_INTERLUDE_STYLES.map((id) => checkbox(`${P}.cgEntrance.styles.${id}`, s.cgEntrance.styles[id], CG_INTERLUDE_LABELS[id])).join('')) })
        + perfItem(more, 'cg-nsfw', `<button type="button" class="igs-switch${nsfwOn ? ' is-on' : ''}" data-segment-path="${P}.cgEntrance.nsfw" data-segment-value="${nsfwOn ? 'off' : 'medium'}" aria-pressed="${nsfwOn ? 'true' : 'false'}"><i></i><span>NSFW 渐显</span></button>`,
            { on: nsfwOn, hint: 'CG 由模糊渐显为清晰', detail: segmentedInput(`${P}.cgEntrance.nsfw`, s.cgEntrance.nsfw, [['fast', '快'], ['medium', '中'], ['slow', '慢']], '渐显速度') });
    return { transition, tint, motion, actions, camera, cast, turn, cgEntrance };
}

function renderTextFields(textFx, clickWait, waitStage, more) {
    const tfx = featureRow(more, 'text-fx', `${P}.textFx.enabled`, textFx.enabled, '行内文字效果', '抖动、吼叫等字效');
    const glyphs = Object.entries(CLICK_WAIT_MARK_LABELS);
    const clickWaitMark = featureRow(more, 'click-wait', `${P}.clickWaitMark.enabled`, clickWait.enabled, '提示符号', '宽屏在句末，竖屏在旁白段首', field(`${P}.clickWaitMark.glyph`, '符号样式', selectInput(`${P}.clickWaitMark.glyph`, clickWait.glyph, glyphs)));
    const wait = featureRow(more, 'wait-stage', `${P}.waitStage.enabled`, waitStage.enabled, '等待过场', '等待回复时轮播角色台词', grid(
        checkbox(`${P}.waitStage.voice`, waitStage.voice, '回放角色台词时带一声语气音'))
        + field(`${P}.waitStage.lineSeconds`, '每句停留', segmentedInput(`${P}.waitStage.lineSeconds`, String(waitStage.lineSeconds), [['4', '4秒'], ['6', '6秒'], ['8', '8秒'], ['12', '12秒']], '每句停留')))
        + featureRow(more, 'wait-games', `${P}.waitStage.games`, waitStage.games, '小游戏')
        + featureRow(more, 'wait-cg', `${P}.waitStage.cgEnabled`, waitStage.cgEnabled, '过场等待CG', '等待回复时展示轻松可爱番外图',
            field(`${P}.waitStage.cgPromptMode`, '写词方式', segmentedInput(`${P}.waitStage.cgPromptMode`, waitStage.cgPromptMode, [['builtin', '内置世界观词库'], ['llm', '备用模型现编']], '写词方式'))
            + field(`${P}.waitStage.cgFrequency`, '生成频率', segmentedInput(`${P}.waitStage.cgFrequency`, String(waitStage.cgFrequency), [['1', '每轮'], ['2', '每2轮'], ['5', '每5轮'], ['0', '仅手动']], '生成频率'))
            + field(`${P}.waitStage.cgMaxCount`, '本卡图集上限', segmentedInput(`${P}.waitStage.cgMaxCount`, String(waitStage.cgMaxCount), [['8', '8张'], ['12', '12张'], ['20', '20张'], ['0', '不限']], '本卡图集上限'))
            + field(`${P}.waitStage.cgCastMode`, '出镜角色', selectInput(`${P}.waitStage.cgCastMode`, waitStage.cgCastMode, [
                ['auto', '随机 1～2 人（优先 user + 当前在场）'],
                ['pair', '双人互动（user + 当前在场）'],
                ['solo', '单人（当前在场角色）'],
            ]))
            + '<button type="button" class="igs-settings-action" data-action="open-wait-cg-gallery">在 CG 库中查看与管理本卡过场图</button>');
    return { textFx: tfx, clickWaitMark, waitStage: wait };
}

function renderBilingualField(bilingual, more) {
    const displays = BILINGUAL_DISPLAYS.map((id) => [id, BILINGUAL_DISPLAY_LABELS[id]]);
    const layouts = BILINGUAL_LAYOUTS.map((id) => [id, BILINGUAL_LAYOUT_LABELS[id]]);
    return featureRow(more, 'bilingual', `${P}.bilingual.enabled`, bilingual.enabled, '双语台词', '外语台词配译文', field(`${P}.bilingual.display`, '显示方式', segmentedInput(`${P}.bilingual.display`, bilingual.display, displays, '显示方式'))
        + (isBilingualRuby(bilingual.display) ? field(`${P}.bilingual.layout`, '注音排版', segmentedInput(`${P}.bilingual.layout`, bilingual.layout, layouts, '注音排版')) : '')
        + '<div class="igs-source-filter-note">旁白直接以译文语言书写；电脑端按 T 键临时切换显示。</div>');
}

function trackSummary(track) {
    const parts = [];
    if (track.moods) parts.push(track.moods.map((mood) => BGM_MOOD_LABELS[mood]).join('、'));
    if (track.keywords.length) parts.push(`地点：${track.keywords.join('、')}`);
    if (track.credit) parts.push(track.credit);
    return parts.length ? parts.map(esc).join(' · ') : '默认曲（没有匹配时播放）';
}

function renderTrackRow(track) {
    const keywords = trackSummary(track);
    return `<div class="igs-bgm-track"><div class="igs-bgm-track-main"><b>${esc(track.name)}</b><span>${keywords}</span></div>`
        + `<button type="button" class="igs-btn-mgr-icon" data-action="bgm-track-edit:${encSeg(track.id)}" title="编辑">编辑</button>`
        + `<button type="button" class="igs-btn-mgr-icon" data-action="bgm-track-remove:${encSeg(track.id)}" title="删除">×</button></div>`;
}

// 默认曲目折叠成一行摘要，展开才逐首列出；自己加的曲目始终逐行显示。
function renderBgmTracks(bgm, more, ownPack = '') {
    const own = bgm.tracks.filter((track) => !isDefaultBgmTrack(track));
    const pack = bgm.tracks.filter(isDefaultBgmTrack);
    const counts = BGM_PACKS.map((id) => [id, BGM_PACK_LABELS[id], pack.filter((track) => track.packs && track.packs.includes(id)).length])
        .filter(([, , count]) => count).map(([id, label, count]) => `${label} ${count}${id === ownPack ? '' : '（补充）'}`).join(' · ');
    const packBlock = pack.length
        ? more('bgm-pack-tracks', `默认曲目${pack.length}首（${counts}）`, `<div class="igs-bgm-tracks">${pack.map(renderTrackRow).join('')}</div>`
            + '<button type="button" class="igs-settings-action" data-action="bgm-pack-remove">移除全部默认曲目</button>'
            + '<div class="igs-source-filter-note">音乐来自魔王魂（maou.audio）与 OpenGameArt，按各自授权再分发；曲名与作者可在地点栏的音乐按钮中查看。</div>')
        : '';
    const ownBlock = own.length ? `<div class="igs-bgm-tracks">${own.map(renderTrackRow).join('')}</div>` : (pack.length ? '' : '<div class="igs-scene-empty">还没有曲目</div>');
    return packBlock + ownBlock;
}

function renderSoundFields(bgm, ambient, ui, master, more, ownPack = '') {
    const bgmBody = featureRow(more, 'bgm', `${P}.bgm.enabled`, bgm.enabled, '背景音乐', '按情绪与地点选曲', field(`${P}.bgm.volume`, '音乐音量', rangeInput(`${P}.bgm.volume`, bgm.volume, '音乐音量'))
        + checkbox(`${P}.bgm.moodTag`, bgm.moodTag, 'AI 标注配乐情绪')
        + renderBgmTracks(bgm, more)
        + grid('<button type="button" class="igs-settings-action" data-action="bgm-pack-download">下载默认曲目</button>'
            + '<button type="button" class="igs-settings-action" data-action="bgm-track-upload">上传本地音频</button>'
            + '<button type="button" class="igs-settings-action" data-action="bgm-track-add">添加音频直链</button>')
        + '<div class="igs-source-filter-note">自行添加的曲目可勾选情绪或填写地点关键词（命中时优先播放）；点击地点栏的音乐按钮可查看曲名或切换曲目。</div>');
    const ambientBody = featureRow(more, 'ambient-kinds', `${P}.ambientSound.enabled`, ambient.enabled, '环境音', '鸟鸣、雨声、人声', field(`${P}.ambientSound.volume`, '环境音量', rangeInput(`${P}.ambientSound.volume`, ambient.volume, '环境音量'))
        + grid(AMBIENT_KINDS.map((kind) => checkbox(`${P}.ambientSound.${kind}`, ambient[kind], AMBIENT_LABELS[kind])).join('')));
    const uiBody = featureRow(more, 'ui-sound', `${P}.uiSound.enabled`, ui.enabled, '界面音效', '', field(`${P}.uiSound.volume`, '界面音量', rangeInput(`${P}.uiSound.volume`, ui.volume, '界面音量')));
    const masterBody = perfItem(more, 'audio-master', field(`${P}.audioMaster.volume`, '总音量', rangeInput(`${P}.audioMaster.volume`, master.volume, '总音量'))
        + checkbox(`${P}.audioMaster.background`, master.background, '切到其他页面或程序时继续播放'));
    return { master: masterBody, bgm: bgmBody, ambient: ambientBody, ui: uiBody };
}

// 其他世界观的专属日常（古风抚琴、魔法施咒等）不列出；已存的勾选保留，切回对应世界观时照常显示。
function dailyKindsFor(worldview) {
    const foreign = new Set(Object.entries(FX_WORLDVIEW_ONLY)
        .filter(([owner]) => owner !== worldview)
        .flatMap(([, table]) => table.dailyFx || []));
    return DAILY_FX_KINDS.filter((kind) => !foreign.has(kind) && !isPackKind(kind));
}

function renderDailyField(daily, more, worldview) {
    return featureRow(more, 'daily-kinds', `${P}.dailyFx.enabled`, daily.enabled, '日常演出', '做饭、拍照等小场面', grid(dailyKindsFor(worldview).map((kind) => checkbox(`${P}.dailyFx.${kind}`, daily[kind], DAILY_FX_LABELS[kind])).join('')
        + checkbox(`${P}.dailyFx.petals`, daily.petals, '樱花、落叶飘落')
        + checkbox(`${P}.dailyFx.vehicleLight`, daily.vehicleLight, '车窗光影')
        + checkbox(`${P}.dailyFx.bathSteam`, daily.bathSteam, '浴室水汽')
        + checkbox(`${P}.dailyFx.placeLight`, daily.placeLight, '室内窗光、水下等地点光影')
        + checkbox(`${P}.dailyFx.photoAlbum`, daily.photoAlbum, '拍照存入 CG 库')));
}

// 舞台调度、文字演出、日常演出与场景声音的设置片段，由「演出」页按分类重新编排；持久化路径不变。
export function renderStageDirectionFields(reader, more = collapsible, { worldview = 'modern' } = {}) {
    const src = reader && typeof reader === 'object' ? reader : {};
    return {
        ...renderStageFields(normalizeStageDirectionSettings(src), more),
        ...renderTextFields(normalizeTextFxSettings(src.textFx), normalizeClickWaitMarkSettings(src.clickWaitMark), normalizeWaitStageSettings(src.waitStage), more),
        bilingual: renderBilingualField(normalizeBilingualSettings(src.bilingual), more),
        daily: renderDailyField(normalizeDailyFxSettings(src.dailyFx), more, worldview),
        ...renderSoundFields(normalizeBgmSettings(src.bgm), normalizeAmbientSoundSettings(src.ambientSound), normalizeUiSoundSettings(src.uiSound), normalizeAudioMasterSettings(src.audioMaster), more),
    };
}
