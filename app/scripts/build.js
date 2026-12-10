import fs from 'node:fs';
import path from 'node:path';
import { contentHash, findTruncatedFontTables, fontSliceName, JSDELIVR_FILE_LIMIT_BYTES, readSliceManifest, renderSliceFontFaces, SPLIT_FONT_MIN_BYTES } from './font-slices.js';
import { externalizeSkinAssets, verifySkinAssets } from './skin-assets.js';
import { bundleWaitStageGames, verifyWaitGamesBundle } from './wait-games-bundle.js';

const appRoot = path.resolve(import.meta.dirname, '..');
const srcRoot = path.join(appRoot, 'src');
const distRoot = path.join(appRoot, 'dist');
const entryFile = path.join(srcRoot, 'index.js');

fs.mkdirSync(distRoot, { recursive: true });
// 仓库在机械盘上：素材没变就不整读校验、不重拷、不重编码；校验过的文件按「大小:修改时间」记在 .cache/build-stamps.json。
const stampFile = path.join(appRoot, '.cache', 'build-stamps.json');
const stamps = readStamps();

const packageJson = JSON.parse(fs.readFileSync(path.join(appRoot, 'package.json'), 'utf8'));
const waitGamesModule = await bundleWaitStageGames(appRoot);
const graph = buildModuleGraph(entryFile, new Map([[waitGamesModule.file, waitGamesModule]]));
const compiled = renderBundle(graph, moduleId(entryFile));
// 地图底图：源码里以相对路径引用的图片（内置 map-demo 与 assets/map-styles 下的自带款式）统一改写为 ./maps/<文件名> 并随 bundle 发布。
const MAP_ASSET_DIRS = {
    'fixtures/record-pages/assets': path.join(appRoot, 'fixtures', 'record-pages', 'assets'),
    'assets/map-styles': path.join(srcRoot, 'visual', 'igs-ui', 'assets', 'map-styles'),
};
const MAP_ASSET_RE = /(?:\.\.?\/)+(fixtures\/record-pages\/assets|assets\/map-styles)\/([\w.-]+\.(?:png|webp|jpe?g))/g;
const mapAssets = new Map();
const mapped = compiled.replace(MAP_ASSET_RE, (_match, dir, file) => {
    mapAssets.set(file, path.join(MAP_ASSET_DIRS[dir], file));
    return `./maps/${file}`;
});
if (!mapAssets.has('map-demo-clean-night.png')) throw new Error('Map image path is missing from bundle.');
// 默认背景素材包：源码以 new URL('../../assets/backgrounds/<文件名>', import.meta.url) 引用，统一改写为 ./backgrounds/<文件名> 并复制到 dist/backgrounds/。
const BACKGROUND_ASSET_RE = /(?:\.\.?\/)+assets\/backgrounds\/([\w.-]+\.webp)/g;
const backgroundSourceDir = path.join(appRoot, 'assets', 'backgrounds');
const backgroundAssets = new Set();
const withBackgrounds = mapped.replace(BACKGROUND_ASSET_RE, (_match, file) => {
    backgroundAssets.add(file);
    return `./backgrounds/${file}`;
});
if (!backgroundAssets.size) throw new Error('Default background pack images are missing from bundle.');
// 默认曲目素材包：同背景素材包，new URL('../../assets/bgm/<文件名>', import.meta.url) 改写为 ./bgm/<文件名>，复制到 dist/bgm/。
const BGM_ASSET_RE = /(?:\.\.?\/)+assets\/bgm\/([\w.-]+\.(?:mp3|ogg))/g;
const bgmSourceDir = path.join(appRoot, 'assets', 'bgm');
const bgmAssets = new Set();
const withBgm = withBackgrounds.replace(BGM_ASSET_RE, (_match, file) => {
    bgmAssets.add(file);
    return `./bgm/${file}`;
});
if (!bgmAssets.size) throw new Error('Default BGM pack tracks are missing from bundle.');
// 内置语气音：同曲目素材包，new URL('../../assets/voice/<文件名>', import.meta.url) 改写为 ./voice/<文件名>，复制到 dist/voice/。
const VOICE_ASSET_RE = /(?:\.\.?\/)+assets\/voice\/([\w.-]+\.mp3)/g;
const voiceSourceDir = path.join(appRoot, 'assets', 'voice');
const voiceAssets = new Set();
const withVoice = withBgm.replace(VOICE_ASSET_RE, (_match, file) => {
    voiceAssets.add(file);
    return `./voice/${file}`;
});
if (!voiceAssets.size) throw new Error('Voice bark clips are missing from bundle.');
// 战斗敌人图集：同背景素材包，new URL('../../../assets/combat-enemy-atlas/<文件名>', import.meta.url) 改写为 ./enemy-atlas/<文件名>，复制到 dist/enemy-atlas/。
const ENEMY_ATLAS_ASSET_RE = /(?:\.\.?\/)+assets\/combat-enemy-atlas\/([\w.-]+\.webp)/g;
const enemyAtlasSourceDir = path.join(appRoot, 'assets', 'combat-enemy-atlas');
const enemyAtlasAssets = new Set();
const withEnemyAtlas = withVoice.replace(ENEMY_ATLAS_ASSET_RE, (_match, file) => {
    enemyAtlasAssets.add(file);
    return `./enemy-atlas/${file}`;
});
if (!enemyAtlasAssets.size) throw new Error('Combat enemy atlas images are missing from bundle.');
// 战斗主题特效纹理：new URL('../../../assets/combat-vfx/<套组>/<文件名>', import.meta.url) 改写为 ./combat-vfx/<套组>/<文件名>，复制到 dist/combat-vfx/。
const COMBAT_VFX_ASSET_RE = /(?:\.\.?\/)+assets\/combat-vfx\/([a-z0-9-]+\/[\w.-]+\.webp)/g;
const combatVfxSourceDir = path.join(appRoot, 'assets', 'combat-vfx');
const combatVfxAssets = new Set();
const withCombatVfx = withEnemyAtlas.replace(COMBAT_VFX_ASSET_RE, (_match, rel) => {
    combatVfxAssets.add(rel);
    return `./combat-vfx/${rel}`;
});
if (!combatVfxAssets.size) throw new Error('Combat VFX textures are missing from bundle.');
// 内置表情包：源码以 new URL('../../assets/stickers/<套组>/', import.meta.url) 引用目录，改写为 ./stickers/<套组>/，整个套组目录复制到 dist/stickers/<套组>/。
const STICKER_SETS_DIRS = ['daimao', 'nga'];
const STICKER_ASSET_RE = /(?:\.\.?\/)+assets\/stickers\/(daimao|nga)\//g;
const stickerSourceDir = path.join(appRoot, 'assets', 'stickers');
const stickerSetsUsed = new Set();
const withStickers = withCombatVfx.replace(STICKER_ASSET_RE, (_match, dir) => {
    stickerSetsUsed.add(dir);
    return `./stickers/${dir}/`;
});
if (stickerSetsUsed.size !== STICKER_SETS_DIRS.length) throw new Error('Sticker set directories are missing from bundle.');
const skinAssets = await externalizeSkinAssets(withStickers, { srcRoot, distRoot, cache: stamps });
const bundle = inlineTypewriterAudio(skinAssets.bundle);

const roundedFontWeights = [300, 400, 500, 700];
const dialogFontAssets = [
    { family: 'IGS-MaShanZheng', file: 'MaShanZheng-Regular.woff2', weight: 400, style: 'normal', format: 'woff2' },
    { family: 'IGS-ZhiMangXing', file: 'ZhiMangXing-Regular.woff2', weight: 400, style: 'normal', format: 'woff2' },
    // 古风主界面标题。
    { family: 'IGS-PangMen', file: 'PangMenZhengDao-CuShu.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'LXGW WenKai', file: 'LXGWWenKai-Regular.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'LXGW WenKai', file: 'LXGWWenKai-Light.ttf', weight: 300, style: 'normal', format: 'truetype' },
    { family: 'LXGW WenKai Lite', file: 'LXGWWenKaiLite-Regular.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'LXGW Neo ZhiSong', file: 'LXGWNeoZhiSong.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'LXGW Neo XiHei', file: 'LXGWNeoXiHei.ttf', weight: 400, style: 'normal', format: 'truetype' },
    // 该文件是 Medium 字重，但按默认正文的 400 入口注册，确保未显式设置字重时也实际命中 Medium 字形。
    { family: 'Source Han Sans CN', file: 'SourceHanSansCN-Medium.otf', weight: 400, style: 'normal', format: 'opentype' },
    { family: 'Huiwen Mincho', file: 'HuiwenMincho.otf', weight: 400, style: 'normal', format: 'opentype' },
    { family: 'Tsanger YuYang', file: 'TsangerYuYangT-W05.woff2', weight: 400, style: 'normal', format: 'woff2' },
    { family: 'Smiley Sans', file: 'SmileySans-Oblique.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'ZCOOL KuaiLe', file: 'ZCOOLKuaiLe-Regular.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'Yozai', file: 'Yozai-Regular.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'ChillRoundF', file: 'ChillRoundFRegular.otf', weight: 400, style: 'normal', format: 'opentype' },
    { family: 'ChillRoundF', file: 'ChillRoundFBold.otf', weight: 700, style: 'normal', format: 'opentype' },
    { family: 'Cinzel', file: 'Cinzel-Variable.ttf', weight: '100 900', style: 'normal', format: 'truetype' },
    { family: 'Great Vibes', file: 'GreatVibes-Regular.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'Pinyon Script', file: 'PinyonScript-Regular.ttf', weight: 400, style: 'normal', format: 'truetype' },
    { family: 'Quicksand', file: 'Quicksand-Variable.ttf', weight: '300 700', style: 'normal', format: 'truetype' },
    { family: 'Caveat', file: 'Caveat-Variable.ttf', weight: '400 700', style: 'normal', format: 'truetype' },
    { family: 'IM Fell English SC', file: 'IMFellEnglishSC-Regular.ttf', weight: 400, style: 'normal', format: 'truetype' },
    // 主界面英文标注用的窄体，只截了西文字符。
    { family: 'IGS Oswald', file: 'Oswald-Variable.woff2', weight: '200 700', style: 'normal', format: 'woff2' },
];
const classicFontAssets = [
    { family: 'Source Han Serif CN', file: 'SourceHanSerifCN-Regular.otf', weight: 400, style: 'normal', format: 'opentype' },
    { family: 'Cormorant Garamond', file: 'CormorantGaramond-Regular.woff2', weight: 400, style: 'normal', format: 'woff2' },
    { family: 'Cormorant Garamond', file: 'CormorantGaramond-Italic.woff2', weight: 400, style: 'italic', format: 'woff2' },
];
const fontSliceManifestDir = path.join(srcRoot, 'visual', 'igs-ui', 'assets', 'font-slices');
const bundledFontAssets = [
    ...roundedFontWeights.map((weight) => ({ family: 'IGS Rounded', file: `nowar-rounded-bliz-${weight}.ttf`, weight, style: 'normal', format: 'truetype' })),
    ...dialogFontAssets,
    ...classicFontAssets,
];
const slicedFonts = new Map();
for (const asset of bundledFontAssets) {
    const sliceManifest = readSliceManifest(fontSliceManifestDir, asset.file);
    if (sliceManifest) slicedFonts.set(asset.file, { manifest: sliceManifest, css: renderSliceFontFaces(asset, sliceManifest.slices) });
}
// 服务已按 unicode-range 切片的字体沿用原始分片地址；本地包不能指向尚未发布的新仓库字体文件。
const hostedFontStylesheets = ['https://fontsapi.zeoseven.com/88/main/result.css'];
const css = [
    ...hostedFontStylesheets.map((url) => `@import url("${url}");`),
    ...[...slicedFonts].map(([file, sliced]) => `@import url("./fonts/${fontSliceName(file)}/font.css?v=${contentHash(sliced.css)}");`),
    ...bundledFontAssets.filter(({ file }) => !slicedFonts.has(file)).map(({ family, file, weight, style, format }) => `@font-face { font-family: "${family}"; font-style: ${style}; font-weight: ${weight}; font-display: swap; src: url("./fonts/${file}") format("${format}"); }`),
    '.igs-stage { position: relative; width: 100%; height: 100%; min-height: 320px; overflow: hidden; background: #0b0d12; }',
    '.igs-background-layer, .igs-generated-layer, .igs-effect-layer, .igs-character-layer, .igs-avatar-layer, .igs-dialogue-layer, .igs-hud-layer, .igs-choice-layer, .igs-system-layer { position: absolute; inset: 0; }',
    '.igs-dialogue-layer { left: 0; right: 0; bottom: 0; width: 100%; min-height: 96px; padding: 24px; }',
    '.igs-toolbar { display: flex; gap: 8px; padding: 6px; border-radius: 8px; }',
    '',
].join('\n');

const manifest = {
    name: 'Immersive Galgame System',
    version: packageJson.version,
    entry: 'igs.bundle.js',
    style: 'igs.bundle.css',
};

const fontSourceDir = path.join(srcRoot, 'visual', 'igs-ui', 'assets', 'fonts');
const fontTargetDir = path.join(distRoot, 'fonts');
const fontLicenseFiles = [
    'MaShanZheng-OFL.txt', 'ZhiMangXing-OFL.txt', 'PangMenZhengDao-LICENSE.txt',
    'OFL.txt', 'SourceHanSerifCN-LICENSE.txt', 'SourceHanSansCN-LICENSE.txt',
    'Cormorant-OFL.txt', 'Cormorant-OFL-FAQ.txt', 'LXGW-OFL.txt', 'Yozai-OFL.txt',
    'HuiwenMincho-CC0.txt', 'TsangerYuYangT-MIT.txt', 'SmileySans-OFL.txt',
    'Cinzel-OFL.txt', 'ZCOOLKuaiLe-OFL.txt', 'GreatVibes-OFL.txt', 'PinyonScript-OFL.txt',
    'Quicksand-OFL.txt', 'Caveat-OFL.txt', 'IMFellEnglish-OFL.txt', 'ChillRoundF-OFL.txt', 'Oswald-OFL.txt',
    'MaokenZhuyuanTi-OFL.txt',
];
fs.mkdirSync(fontTargetDir, { recursive: true });
for (const weight of roundedFontWeights) {
    const name = `nowar-rounded-bliz-${weight}.ttf`;
    const source = path.join(fontSourceDir, name);
    if (!fs.existsSync(source) || readHead(source, 4).toString('hex') !== '00010000') {
        throw new Error(`Bundled font is missing or invalid: ${source}`);
    }
    publishFont(source, name);
}
for (const asset of dialogFontAssets) {
    const source = path.join(fontSourceDir, asset.file);
    if (!fs.existsSync(source)) throw new Error(`Bundled dialog font is missing: ${source}`);
    const signature = readHead(source, 4).toString('ascii');
    if (!['OTTO', 'wOF2', '\0\x01\0\0'].includes(signature)) throw new Error(`Bundled dialog font is invalid: ${source}`);
    publishFont(source, asset.file);
}
for (const asset of classicFontAssets) {
    const source = path.join(fontSourceDir, asset.file);
    if (!fs.existsSync(source)) {
        throw new Error(`Bundled classic font is missing or invalid: ${source}`);
    }
    const signature = readHead(source, 4).toString('ascii');
    if (!['OTTO', 'wOF2', '\0\x01\0\0'].includes(signature)) throw new Error(`Bundled classic font is missing or invalid: ${source}`);
    publishFont(source, asset.file);
}
for (const licenseName of fontLicenseFiles) {
    const source = path.join(fontSourceDir, licenseName);
    if (!fs.existsSync(source)) throw new Error(`Bundled font license is missing: ${source}`);
    copyIfChanged(source, path.join(fontTargetDir, licenseName));
}
// 地图页的既有城市美术随 bundle 一起发布；白天沿用现有 map-demo-day.png。
const mapSourceDir = path.join(appRoot, 'fixtures', 'record-pages', 'assets');
const mapTargetDir = path.join(distRoot, 'maps');
fs.mkdirSync(mapTargetDir, { recursive: true });
for (const variant of ['dawn', 'day', 'dusk', 'night', 'minight']) {
    const sourceName = variant === 'day' ? 'map-demo-day.png' : `map-demo-clean-${variant}.png`;
    const source = path.join(mapSourceDir, sourceName);
    if (!fs.existsSync(source) || readHead(source, 8).toString('hex') !== '89504e470d0a1a0a') {
        throw new Error(`Bundled map image is missing or invalid: ${source}`);
    }
    copyIfChanged(source, path.join(mapTargetDir, sourceName));
}
for (const [file, source] of mapAssets) {
    if (!fs.existsSync(source)) throw new Error(`Bundled map image is missing: ${source}`);
    copyIfChanged(source, path.join(mapTargetDir, file));
}
// 默认背景素材包：只复制 bundle 实际引用的 webp，并校验文件签名与 jsDelivr 单文件上限。
const backgroundTargetDir = path.join(distRoot, 'backgrounds');
fs.mkdirSync(backgroundTargetDir, { recursive: true });
pruneDir(backgroundTargetDir, backgroundAssets);
for (const file of backgroundAssets) {
    const source = path.join(backgroundSourceDir, file);
    if (!fs.existsSync(source)) throw new Error(`Default background image is missing: ${source}`);
    const head = readHead(source, 12);
    if (head.toString('latin1', 0, 4) !== 'RIFF' || head.toString('latin1', 8, 12) !== 'WEBP') throw new Error(`Default background image is not webp: ${source}`);
    if (fs.statSync(source).size > JSDELIVR_FILE_LIMIT_BYTES) throw new Error(`Default background image exceeds the jsDelivr file limit: ${source}`);
    copyIfChanged(source, path.join(backgroundTargetDir, file));
}
// 战斗敌人图集：只复制 bundle 实际引用的 webp，校验签名与 jsDelivr 单文件上限。
const enemyAtlasTargetDir = path.join(distRoot, 'enemy-atlas');
fs.mkdirSync(enemyAtlasTargetDir, { recursive: true });
pruneDir(enemyAtlasTargetDir, enemyAtlasAssets);
for (const file of enemyAtlasAssets) {
    const source = path.join(enemyAtlasSourceDir, file);
    if (!fs.existsSync(source)) throw new Error(`Combat enemy atlas image is missing: ${source}`);
    const head = readHead(source, 12);
    if (head.toString('latin1', 0, 4) !== 'RIFF' || head.toString('latin1', 8, 12) !== 'WEBP') throw new Error(`Combat enemy atlas image is not webp: ${source}`);
    if (fs.statSync(source).size > JSDELIVR_FILE_LIMIT_BYTES) throw new Error(`Combat enemy atlas image exceeds the jsDelivr file limit: ${source}`);
    copyIfChanged(source, path.join(enemyAtlasTargetDir, file));
}
// 战斗主题特效纹理：按套组目录复制到 dist/combat-vfx/<套组>/<文件名>，校验 webp 签名与 jsDelivr 单文件上限。
const combatVfxTargetDir = path.join(distRoot, 'combat-vfx');
fs.mkdirSync(combatVfxTargetDir, { recursive: true });
const combatVfxExpected = new Map();
for (const rel of combatVfxAssets) {
    const [pack, file] = rel.split('/');
    if (!combatVfxExpected.has(pack)) combatVfxExpected.set(pack, new Set());
    combatVfxExpected.get(pack).add(file);
    const source = path.join(combatVfxSourceDir, pack, file);
    if (!fs.existsSync(source)) throw new Error(`Combat VFX texture is missing: ${source}`);
    const head = readHead(source, 12);
    if (head.toString('latin1', 0, 4) !== 'RIFF' || head.toString('latin1', 8, 12) !== 'WEBP') throw new Error(`Combat VFX texture is not webp: ${source}`);
    if (fs.statSync(source).size > JSDELIVR_FILE_LIMIT_BYTES) throw new Error(`Combat VFX texture exceeds the jsDelivr file limit: ${source}`);
    const targetPackDir = path.join(combatVfxTargetDir, pack);
    fs.mkdirSync(targetPackDir, { recursive: true });
    copyIfChanged(source, path.join(targetPackDir, file));
}
pruneDir(combatVfxTargetDir, new Set(combatVfxExpected.keys()));
for (const [pack, files] of combatVfxExpected) pruneDir(path.join(combatVfxTargetDir, pack), files);
// 内置表情包：整套目录复制（webp / png 图 + 来源.md），校验文件签名与 jsDelivr 单文件上限；图片不进 bundle。
const stickerTargetRoot = path.join(distRoot, 'stickers');
fs.mkdirSync(stickerTargetRoot, { recursive: true });
pruneDir(stickerTargetRoot, new Set(STICKER_SETS_DIRS));
for (const dir of STICKER_SETS_DIRS) {
    const sourceDir = path.join(stickerSourceDir, dir);
    const targetDir = path.join(stickerTargetRoot, dir);
    const files = fs.readdirSync(sourceDir).filter((file) => /\.(?:webp|png)$/i.test(file) || file === '来源.md');
    if (!files.some((file) => !file.endsWith('.md'))) throw new Error(`Sticker set has no images: ${sourceDir}`);
    fs.mkdirSync(targetDir, { recursive: true });
    pruneDir(targetDir, new Set(files));
    for (const file of files) {
        const source = path.join(sourceDir, file);
        if (!file.endsWith('.md')) {
            const head = readHead(source, 12);
            const webp = head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP';
            const png = head[0] === 0x89 && head.toString('latin1', 1, 4) === 'PNG';
            if (!(file.endsWith('.webp') ? webp : png)) throw new Error(`Sticker image has a wrong signature: ${source}`);
            if (fs.statSync(source).size > JSDELIVR_FILE_LIMIT_BYTES) throw new Error(`Sticker image exceeds the jsDelivr file limit: ${source}`);
        }
        copyIfChanged(source, path.join(targetDir, file));
    }
}
// 默认曲目：只复制 bundle 实际引用的音频，并校验文件签名（mp3 带 ID3 头或帧同步、ogg 为 OggS）与 jsDelivr 单文件上限。
const bgmTargetDir = path.join(distRoot, 'bgm');
fs.mkdirSync(bgmTargetDir, { recursive: true });
pruneDir(bgmTargetDir, new Set([...bgmAssets, 'CREDITS.md']));
for (const file of bgmAssets) {
    const source = path.join(bgmSourceDir, file);
    if (!fs.existsSync(source)) throw new Error(`Default BGM track is missing: ${source}`);
    const head = readHead(source, 4);
    const valid = file.endsWith('.ogg')
        ? head.toString('latin1') === 'OggS'
        : head.toString('latin1', 0, 3) === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
    if (!valid) throw new Error(`Default BGM track is not a valid audio file: ${source}`);
    if (fs.statSync(source).size > JSDELIVR_FILE_LIMIT_BYTES) throw new Error(`Default BGM track exceeds the jsDelivr file limit: ${source}`);
    copyIfChanged(source, path.join(bgmTargetDir, file));
}
copyIfChanged(path.join(bgmSourceDir, 'CREDITS.md'), path.join(bgmTargetDir, 'CREDITS.md'));
// 语气音：只复制 bundle 实际引用的 mp3，校验签名与 jsDelivr 单文件上限。
const voiceTargetDir = path.join(distRoot, 'voice');
fs.mkdirSync(voiceTargetDir, { recursive: true });
pruneDir(voiceTargetDir, new Set([...voiceAssets, 'CREDITS.md']));
for (const file of voiceAssets) {
    const source = path.join(voiceSourceDir, file);
    if (!fs.existsSync(source)) throw new Error(`Voice bark clip is missing: ${source}`);
    const head = readHead(source, 4);
    if (!(head.toString('latin1', 0, 3) === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0))) throw new Error(`Voice bark clip is not a valid mp3: ${source}`);
    if (fs.statSync(source).size > JSDELIVR_FILE_LIMIT_BYTES) throw new Error(`Voice bark clip exceeds the jsDelivr file limit: ${source}`);
    copyIfChanged(source, path.join(voiceTargetDir, file));
}
copyIfChanged(path.join(voiceSourceDir, 'CREDITS.md'), path.join(voiceTargetDir, 'CREDITS.md'));
fs.copyFileSync(path.join(srcRoot, 'vendor', 'fflate.LICENSE.txt'), path.join(distRoot, 'fflate.LICENSE.txt'));
fs.copyFileSync(path.join(srcRoot, 'vendor', 'ArtCNN.LICENSE.txt'), path.join(distRoot, 'ArtCNN.LICENSE.txt'));
// IGS 数值系统适配版表格模板（§8C）：由 scripts/build-stats-template.mjs 生成到 docs/templates/，随发布包放进 dist/templates/ 供设置器下载。
// 缺文件、坏 JSON、或不是适配版（没有标记）时直接失败，不发布原版模板。
{
    const { STATS_TEMPLATE_FILE, STATS_TEMPLATE_MARK } = await import('../src/data/shujuku/stats-template-adapt.js');
    const statsTemplateSource = path.join(appRoot, '..', 'docs', 'templates', STATS_TEMPLATE_FILE);
    if (!fs.existsSync(statsTemplateSource)) throw new Error(`Stats table template is missing (run node scripts/build-stats-template.mjs): ${statsTemplateSource}`);
    const statsTemplateText = fs.readFileSync(statsTemplateSource, 'utf8');
    JSON.parse(statsTemplateText);
    if (!statsTemplateText.includes(STATS_TEMPLATE_MARK)) throw new Error(`Stats table template is not the IGS adapted version: ${statsTemplateSource}`);
    const statsTemplateDir = path.join(distRoot, 'templates');
    fs.mkdirSync(statsTemplateDir, { recursive: true });
    fs.copyFileSync(statsTemplateSource, path.join(statsTemplateDir, STATS_TEMPLATE_FILE));
}
fs.writeFileSync(path.join(distRoot, 'igs.bundle.debug.js'), bundle, 'utf8');
fs.writeFileSync(path.join(distRoot, 'igs.bundle.js'), await minifyBundle(bundle), 'utf8');
fs.writeFileSync(path.join(distRoot, 'igs.bundle.css'), css, 'utf8');
fs.writeFileSync(path.join(distRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
if (bundle.includes('__IGS_TYPEWRITER_AUDIO__')) {
    throw new Error('Build output contains unresolved asset placeholders.');
}
verifySkinAssets(bundle, distRoot);

for (const name of ['igs.bundle.js', 'igs.bundle.debug.js', 'igs.bundle.css', 'manifest.json']) {
    const file = path.join(distRoot, name);
    if (!fs.existsSync(file) || fs.statSync(file).size === 0) {
        throw new Error(`Build output is missing or empty: ${name}`);
    }
}

const builtBundle = fs.readFileSync(path.join(distRoot, 'igs.bundle.js'), 'utf8');
verifyWaitGamesBundle(builtBundle);
if (/^\s*import\s/m.test(builtBundle) || builtBundle.includes("from '../src/index.js'")) {
    throw new Error('Build output must be self-contained and must not import app/src modules at runtime.');
}

fs.mkdirSync(path.dirname(stampFile), { recursive: true });
fs.writeFileSync(stampFile, `${JSON.stringify(stamps, null, 1)}\n`, 'utf8');

console.log('build:generated (download and startup not verified)');

function readStamps() {
    try {
        return JSON.parse(fs.readFileSync(stampFile, 'utf8'));
    } catch {
        return {};
    }
}

function fileStamp(file) {
    const stat = fs.statSync(file);
    return `${stat.size}:${Math.floor(stat.mtimeMs)}`;
}

function readHead(file, bytes) {
    const fd = fs.openSync(file, 'r');
    try {
        const head = Buffer.alloc(bytes);
        return head.subarray(0, fs.readSync(fd, head, 0, bytes, 0));
    } finally {
        fs.closeSync(fd);
    }
}

function copyIfChanged(source, target) {
    if (fs.existsSync(target)) {
        const from = fs.statSync(source);
        const to = fs.statSync(target);
        if (from.size === to.size && to.mtimeMs >= from.mtimeMs) return;
    }
    fs.copyFileSync(source, target);
}

function pruneDir(dir, keep) {
    for (const name of fs.readdirSync(dir)) {
        if (!keep.has(name)) fs.rmSync(path.join(dir, name), { recursive: true, force: true });
    }
}

function buildModuleGraph(rootFile, prebundled = new Map()) {
    const modules = new Map();
    visit(rootFile);
    return modules;

    function visit(file) {
        const absolute = path.resolve(file);
        const id = moduleId(absolute);
        if (modules.has(id)) return;
        if (prebundled.has(absolute)) {
            modules.set(id, { ...prebundled.get(absolute), id });
            return;
        }
        const source = fs.readFileSync(absolute, 'utf8').replace(/\r\n?/g, '\n');
        const dependencies = extractDependencies(source).map((request) => resolveLocalModule(absolute, request));
        modules.set(id, { id, file: absolute, source, dependencies });
        for (const dependency of dependencies) {
            visit(dependency.file);
        }
    }
}

function renderBundle(graph, entryId) {
    const transformed = [];
    let entryExports = [];
    for (const module of graph.values()) {
        const result = module.prebundled ? { code: module.source, exportNames: [] } : transformModule(module);
        if (module.id === entryId) entryExports = result.exportNames;
        transformed.push([
            `__igsRegister(${JSON.stringify(module.id)}, function(module, exports, require) {`,
            result.code,
            '});',
        ].join('\n'));
    }

    const exportNames = Array.from(new Set(entryExports)).filter((name) => name !== 'default').sort();
    const publicConstants = exportNames
        .map((name) => `const ${name} = __igsEntry[${JSON.stringify(name)}];`)
        .join('\n');
    const publicExport = exportNames.length ? `export { ${exportNames.join(', ')} };\n` : '';

    return [
        '// Generated by app/scripts/build.js. Do not edit this file directly.',
        `// IGS version: ${packageJson.version}`,
        'const __igsModules = new Map();',
        'const __igsCache = new Map();',
        'function __igsRegister(id, factory) { __igsModules.set(id, factory); }',
        'function __igsDefine(target, name, getter) { Object.defineProperty(target, name, { enumerable: true, get: getter }); }',
        'function __igsReExport(target, source, pairs) { for (const pair of pairs) __igsDefine(target, pair[1], () => source[pair[0]]); }',
        'function __igsRequire(id) {',
        '    if (__igsCache.has(id)) return __igsCache.get(id).exports;',
        '    const factory = __igsModules.get(id);',
        '    if (!factory) throw new Error(`IGS module not found: ${id}`);',
        '    const module = { exports: {} };',
        '    __igsCache.set(id, module);',
        '    factory(module, module.exports, __igsRequire);',
        '    return module.exports;',
        '}',
        ...transformed,
        `const __igsEntry = __igsRequire(${JSON.stringify(entryId)});`,
        publicConstants,
        'const __igsGlobalObject = globalThis.window || globalThis;',
        'if (__igsGlobalObject && __igsGlobalObject.IGS_AUTO_BOOTSTRAP !== false && !__igsGlobalObject.IGS && typeof bootstrapIGS === "function") {',
        '    const __igsExternalOptions = __igsGlobalObject.IGS_BOOTSTRAP_OPTIONS && typeof __igsGlobalObject.IGS_BOOTSTRAP_OPTIONS === "object"',
        '        ? __igsGlobalObject.IGS_BOOTSTRAP_OPTIONS',
        '        : null;',
        '    bootstrapIGS(__igsExternalOptions ? { ...__igsExternalOptions, global: __igsGlobalObject } : { global: __igsGlobalObject });',
        '}',
        publicExport + 'export default __igsEntry;',
        '',
    ].join('\n');
}

function publishFont(source, name) {
    const sliced = slicedFonts.get(name);
    // 截断检查和分片过期检查都要整读字体（合计两百多 MB），文件没变且分片清单没变时沿用上次结论。
    const stampKey = `font:${name}`;
    const stamp = `${fileStamp(source)}:${sliced ? sliced.manifest.sourceSha256 : ''}`;
    if (stamps[stampKey] !== stamp) {
        const bytes = fs.readFileSync(source);
        const truncated = findTruncatedFontTables(bytes);
        if (truncated.length) throw new Error(`Bundled font is truncated (${truncated.join(', ')}); re-download it: ${source}`);
        if (sliced && contentHash(bytes, 64) !== sliced.manifest.sourceSha256) throw new Error(`Font slices are stale; run \`npm run build:fonts ${name}\`.`);
        stamps[stampKey] = stamp;
    }
    if (!sliced) {
        if (fs.statSync(source).size >= SPLIT_FONT_MIN_BYTES) throw new Error(`Bundled font must be sliced; run \`npm run build:fonts ${name}\`: ${source}`);
        copyIfChanged(source, path.join(fontTargetDir, name));
        return;
    }
    const sliceDir = path.join(fontTargetDir, fontSliceName(name));
    for (const slice of sliced.manifest.slices) {
        if (!fs.existsSync(path.join(sliceDir, slice.file))) throw new Error(`Font slice is missing; run \`npm run build:fonts ${name}\`: ${slice.file}`);
    }
    fs.writeFileSync(path.join(sliceDir, 'font.css'), sliced.css, 'utf8');
    fs.rmSync(path.join(fontTargetDir, name), { force: true });
}

async function minifyBundle(source) {
    let esbuild;
    try {
        esbuild = await import('esbuild');
    } catch (error) {
        throw new Error('Build needs the esbuild dev dependency; run `pnpm install` in app/ first.');
    }
    const result = await esbuild.transform(source, { minify: true, format: 'esm', legalComments: 'eof', charset: 'utf8' });
    const header = source.split('\n').slice(0, 2).join('\n');
    return `${header}\n${result.code}`;
}

function inlineTypewriterAudio(bundle) {
    const names = ['dududu.ogg', 'keyboard.ogg'];
    let result = bundle;
    for (const name of names) {
        const placeholder = `__IGS_TYPEWRITER_AUDIO__${name}__`;
        if (!result.includes(placeholder)) throw new Error(`Typewriter audio placeholder is missing: ${name}`);
        const file = path.join(srcRoot, 'visual', 'igs-ui', 'assets', 'audio', `typewriter-${name}`);
        if (!fs.existsSync(file)) throw new Error(`Typewriter audio asset is missing: ${file}`);
        const bytes = fs.readFileSync(file);
        if (bytes.length < 60 || bytes.subarray(0, 4).toString('ascii') !== 'OggS') {
            throw new Error(`Typewriter audio asset is invalid: ${file}`);
        }
        result = result.replaceAll(placeholder, `data:audio/ogg;base64,${bytes.toString('base64')}`);
    }
    return result;
}

function transformModule(module) {
    const exportNames = [];
    const localExportNames = [];
    let importCounter = 0;
    let code = module.source;

    code = code.replace(/^\s*import\s+['"]([^'"]+)['"];\s*$/gm, (_match, request) => {
        const resolved = resolveLocalModule(module.file, request);
        return `require(${JSON.stringify(resolved.id)});`;
    });

    code = code.replace(/^\s*import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"];\s*$/gm, (_match, clause, request) => {
        const resolved = resolveLocalModule(module.file, request);
        return renderImportClause(clause, resolved.id);
    });

    code = code.replace(/^\s*export\s+\{([\s\S]*?)\}\s+from\s+['"]([^'"]+)['"];\s*$/gm, (_match, specifierText, request) => {
        const resolved = resolveLocalModule(module.file, request);
        const pairs = parseSpecifierPairs(specifierText);
        for (const pair of pairs) exportNames.push(pair.exported);
        importCounter += 1;
        return `const __igsReExportSource${importCounter} = require(${JSON.stringify(resolved.id)});\n__igsReExport(exports, __igsReExportSource${importCounter}, ${JSON.stringify(pairs.map((pair) => [pair.imported, pair.exported]))});`;
    });

    code = code.replace(/^\s*export\s+(async\s+function|function|class)\s+([A-Za-z_$][\w$]*)/gm, (_match, kind, name) => {
        exportNames.push(name);
        localExportNames.push(name);
        return `${kind} ${name}`;
    });

    code = code.replace(/^\s*export\s+(const|let|var)\s+([A-Za-z_$][\w$]*)/gm, (_match, kind, name) => {
        exportNames.push(name);
        localExportNames.push(name);
        return `${kind} ${name}`;
    });

    code = code.replace(/^\s*export\s+\{([\s\S]*?)\};\s*$/gm, (_match, specifierText) => {
        const pairs = parseSpecifierPairs(specifierText);
        for (const pair of pairs) exportNames.push(pair.exported);
        return pairs.map((pair) => `__igsDefine(exports, ${JSON.stringify(pair.exported)}, () => ${pair.imported});`).join('\n');
    });

    const localExports = Array.from(new Set(localExportNames));
    if (localExports.length) {
        code += `\n${localExports.map((name) => `__igsDefine(exports, ${JSON.stringify(name)}, () => ${name});`).join('\n')}`;
    }

    if (/^\s*(import|export)\s/m.test(code)) {
        throw new Error(`Unsupported module syntax remains in ${path.relative(appRoot, module.file)}`);
    }

    return { code, exportNames: Array.from(new Set(exportNames)) };
}

function renderImportClause(clause, targetId) {
    const normalized = String(clause || '').trim();
    if (!normalized) return `require(${JSON.stringify(targetId)});`;
    if (normalized.startsWith('{')) {
        return `const { ${renderDestructuring(parseSpecifierPairs(normalized.slice(1, -1)))} } = require(${JSON.stringify(targetId)});`;
    }
    if (normalized.startsWith('* as ')) {
        const name = normalized.slice(5).trim();
        return `const ${name} = require(${JSON.stringify(targetId)});`;
    }
    const commaIndex = normalized.indexOf(',');
    if (commaIndex >= 0) {
        const defaultName = normalized.slice(0, commaIndex).trim();
        const namedClause = normalized.slice(commaIndex + 1).trim();
        const lines = [`const ${defaultName} = require(${JSON.stringify(targetId)}).default;`];
        if (namedClause.startsWith('{')) {
            lines.push(`const { ${renderDestructuring(parseSpecifierPairs(namedClause.slice(1, -1)))} } = require(${JSON.stringify(targetId)});`);
        }
        return lines.join('\n');
    }
    return `const ${normalized} = require(${JSON.stringify(targetId)}).default;`;
}

function renderDestructuring(pairs) {
    return pairs.map((pair) => pair.imported === pair.exported ? pair.imported : `${pair.imported}: ${pair.exported}`).join(', ');
}

function parseSpecifierPairs(text) {
    return String(text || '')
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
            const pieces = part.split(/\s+as\s+/);
            const imported = pieces[0].trim();
            const exported = (pieces[1] || pieces[0]).trim();
            return { imported, exported };
        });
}

function extractDependencies(source) {
    const dependencies = [];
    collect(/^\s*import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"];\s*$/gm);
    collect(/^\s*import\s+['"]([^'"]+)['"];\s*$/gm);
    collect(/^\s*export\s+\{[\s\S]*?\}\s+from\s+['"]([^'"]+)['"];\s*$/gm);
    return dependencies;

    function collect(regex) {
        let match = regex.exec(source);
        while (match) {
            dependencies.push(match[1]);
            match = regex.exec(source);
        }
    }
}

function resolveLocalModule(fromFile, request) {
    if (!request.startsWith('.')) {
        throw new Error(`Build does not support external dependency ${request} in ${path.relative(appRoot, fromFile)}`);
    }
    const resolved = path.resolve(path.dirname(fromFile), request);
    if (!resolved.startsWith(srcRoot)) {
        throw new Error(`Build dependency escapes src/: ${request} in ${path.relative(appRoot, fromFile)}`);
    }
    return { file: resolved, id: moduleId(resolved) };
}

function moduleId(file) {
    return path.relative(appRoot, file).replace(/\\/g, '/');
}
