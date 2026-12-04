// 把设计稿（docs/status-bar-design/v2）的 CSS 与脚本原文，连同 mount.runtime.js，生成成 app/src/visual/status-bar/assets.js。
// 设计稿改了就重跑：node scripts/sync-status-bar-assets.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const design = path.join(here, '..', '..', 'docs', 'status-bar-design', 'v2');
const out = path.join(here, '..', 'src', 'visual', 'status-bar');
const read = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n');

// shell.css 里只有这一条与状态栏有关：给外层一个容器，设计稿里的 @container 才生效
const CONTAINER_RULE = '\n[data-w] { container: sb / inline-size; max-width: 100%; }\n';
const mountScript = read(out, 'mount.runtime.js');

const STYLE_SPECS = {
    floral: {
        css: ['tokens.css', 'concept-d.css'],
        scripts: ['data.js', 'shell.js', 'concept-d-art.js', 'concept-d-icons.js', 'concept-d.js'],
    },
    'poster-ginza': {
        css: ['tokens.css', 'poster-ginza.css'],
        scripts: ['data.js', 'shell.js', 'poster-ginza.js'],
    },
    'poster-vogue': {
        css: ['tokens.css', 'poster-vogue.css'],
        scripts: ['data.js', 'shell.js', 'poster-vogue.js'],
    },
    'poster-jp': {
        css: ['tokens.css', 'poster-jp.css'],
        scripts: ['data.js', 'shell.js', 'poster-jp.js'],
    },
    'poster-literary': {
        css: ['tokens.css', 'poster-literary.css'],
        scripts: ['data.js', 'shell.js', 'poster-literary.js'],
    },
    poster: {
        css: ['tokens.css', 'poster-cover.css'],
        scripts: ['data.js', 'shell.js', 'poster-cover.js'],
    },
};

const styles = {};
for (const [id, spec] of Object.entries(STYLE_SPECS)) {
    styles[id] = {
        css: spec.css.map((name) => read(design, name)).join('\n') + CONTAINER_RULE,
        scripts: spec.scripts.map((name) => read(design, name)).concat(mountScript),
    };
}

const body = '// 由 scripts/sync-status-bar-assets.js 从设计稿原文生成，不要手改。\n'
    + `export const STATUS_BAR_STYLES = ${JSON.stringify(styles, null, 2)};\n`
    + 'export const STATUS_BAR_CSS = STATUS_BAR_STYLES.floral.css;\n'
    + 'export const STATUS_BAR_SCRIPTS = STATUS_BAR_STYLES.floral.scripts;\n';

fs.writeFileSync(path.join(out, 'assets.js'), body);
for (const [id, item] of Object.entries(styles)) {
    console.log(`status-bar[${id}]`, 'css:', item.css.length, 'scripts:', item.scripts.map((s) => s.length).join(','));
}
