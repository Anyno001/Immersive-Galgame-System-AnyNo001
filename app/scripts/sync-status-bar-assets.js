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
const css = ['tokens.css', 'concept-d.css'].map((name) => read(design, name)).join('\n') + '\n[data-w] { container: sb / inline-size; max-width: 100%; }\n';
const scripts = ['data.js', 'shell.js', 'concept-d-art.js', 'concept-d-icons.js', 'concept-d.js'].map((name) => read(design, name)).concat(read(out, 'mount.runtime.js'));

const body = '// 由 scripts/sync-status-bar-assets.js 从设计稿原文生成，不要手改。\n'
    + `export const STATUS_BAR_CSS = ${JSON.stringify(css)};\n`
    + `export const STATUS_BAR_SCRIPTS = ${JSON.stringify(scripts, null, 2)};\n`;
fs.writeFileSync(path.join(out, 'assets.js'), body);
console.log('status-bar assets', css.length, scripts.map((s) => s.length).join(','));
