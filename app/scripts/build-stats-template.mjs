// 生成 IGS 数值系统适配版 shujuku 模板（§8C）。只读基准模板，不改原件。
// 用法（在 app/ 下）：node scripts/build-stats-template.mjs [基准模板路径]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATS_TEMPLATE_FILE, adaptStatsTemplate } from '../src/data/shujuku/stats-template-adapt.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(process.argv[2] || path.join(here, '../../../参考文件/TavernDB_template_恋爱Gal_一键开关(1).json'));
const outDir = path.resolve(here, '../../docs/templates');
const target = path.join(outDir, STATS_TEMPLATE_FILE);

if (!fs.existsSync(source)) {
    console.error(`基准模板不存在：${source}`);
    process.exit(1);
}
const adapted = adaptStatsTemplate(JSON.parse(fs.readFileSync(source, 'utf8')));
// 场景图只读取同次填表产生的附加列，模板生成时保留用户基准模板。
const places = adapted.sheet_chang_jing_di_dian_biao;
if (places && !places.content[0].includes('场景布局')) {
    const previousDdl = '  y_real TEXT -- y\n';
    if (!places.sourceData.ddl.includes(previousDdl)) throw new Error('地点表 DDL 缺少场景布局的追加位置');
    places.sourceData.ddl = places.sourceData.ddl.replace(previousDdl, '  y_real TEXT, -- y\n  scene_layout TEXT -- 场景布局\n');
    places.content[0].push('场景布局');
    for (const row of places.content.slice(1)) row.push('');
    places.sourceData.note += "\n\n【场景布局】由 IGS 近景地图实时测绘模块自动写入与更新，填表时请保留原单元格内容（新建行留空即可），无需手动拼写 JSON。";
}
fs.mkdirSync(outDir, { recursive: true });
const text = JSON.stringify(adapted);
fs.writeFileSync(target, text, 'utf8');
console.log(`wrote ${path.relative(process.cwd(), target)} bytes=${Buffer.byteLength(text)}`);
