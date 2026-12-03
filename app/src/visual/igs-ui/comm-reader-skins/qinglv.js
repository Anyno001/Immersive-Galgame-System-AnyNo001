// 通讯模式皮肤「qinglv」（青绿山水 · 千里飞笺）：
// 媒介：北宋《千里江山图》宋绢驿书（Lifeline 单栏长卷流，彻底零微信气泡感）。
// 配色：深石青绫锦展壁衬托中央宣和玉白素绢长幅（深底托浅纸，明暗分明高级），深夜切冷青墨夜绢；
// 编排：对方连发合为一纸尺素来笺，我方回笺同样满宽对齐左轴，以极轻玉青薄底 + 石青墨字 + 行首泥金小菱自然区分，融入长卷毫不突兀。
import {
    QINGLV_LANDSCAPE_DAY,
    QINGLV_LANDSCAPE_DUSK,
    QINGLV_LANDSCAPE_MORNING,
    QINGLV_LANDSCAPE_NIGHT,
    QINGLV_PEAK_MASK,
} from '../dialog-theme-guofeng.js';

const ON_TIME = (t) => `#igs-overlay[data-igs-comm-reader="on"][data-igs-scene-time="${t}"] #igs-comm-reader[data-skin="qinglv"]`;
const ON_NIGHT = ['night', 'late-night', 'midnight'].map(ON_TIME).join(',');

export const css = `
:root[data-skin="qinglv"]{
  /* 深石青宋画绫锦展壁 → 托起中央清润宣和玉白素绢（深底衬浅纸） */
  --bg-a:#132a39;--bg-b:#1a3848;--bg-glow:transparent;--dim:rgba(8,20,28,.12);
  --bar:#f4f0e4;--bar-line:rgba(30,78,108,.22);
  --ink:#1d2b29;--sub:#526560;
  --card:rgba(250,247,239,.92);--card-ink:#1d2b29;
  --card-dim:rgba(36,82,114,.07);--card-dim-ink:#4a6063;
  --me-card:rgba(36,88,116,.075);--me-ink:#1d4b68;
  --narr-ink:#546662;--noise-ink:#245878;--muted:#768984;
  --btn:rgba(250,247,239,.94);--btn-ink:#1d2b29;--btn-line:transparent;--btn-hover:rgba(48,118,104,.11);
  --btn-on:#1f5170;--btn-on-ink:#f8f5ec;
  --btn-off:rgba(36,82,114,.05);--btn-off-ink:#899894;--btn-off-line:transparent;
  --cast-line:rgba(36,82,114,.30);--cast-ink:#223432;
  --scene-sky:linear-gradient(180deg,#122836 0%,#1a3a4a 58%,#1d434d 100%);--scene-tower:#102430;--scene-glow:rgba(232,244,240,.14);--scene-op:1;
  --font:"Huiwen Mincho","LXGW Neo ZhiSong","Source Han Serif CN","Songti SC",serif;
  --font-sys:"LXGW WenKai","LXGW Neo XiHei","PingFang SC",sans-serif;
  --radius:2px;--card-pad:6px 18px;--card-bd:0px;
  --gap:10px;--gap-block:22px;--time-gap:16px;--edge:22px;--col-w:572px;
  --lh:1.82;--ls:.045em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;
  --opt-radius:2px;--opt-h:42px;--opt-gap:9px;--opt-pad:9px 42px;--opt-clip:none;
  /* 晴午宣和玉白素绢令牌 */
  --ql-sheet:#f6f3ea;--ql-sheet-a:rgba(246,243,234,.97);--ql-weave:rgba(46,72,72,.022);
  --ql-line:rgba(31,81,112,.38);--ql-line-soft:rgba(31,81,112,.16);
  --ql-gold:rgba(190,152,86,.52);--ql-gold-solid:#bf9854;
  --ql-qing:#1f5170;--ql-lv:#2f7d6c;--ql-seal:#b43a2a;--ql-seal-ink:#faf4e8;
  --ql-fold-bg:rgba(47,125,108,.09);--ql-fold-hover:rgba(47,125,108,.16);
  --ql-mt:${QINGLV_LANDSCAPE_DAY};
  --ql-hill-1:rgba(47,125,108,.18);--ql-hill-2:rgba(16,38,48,.34);
}

/* 清晨朝岚：深青碧晨壁衬晨露冷白绢 */
${ON_TIME('dawn')},${ON_TIME('morning')}{
  --bg-a:#14323c;--bg-b:#1d454c;--bar:#f2f6f4;
  --scene-sky:linear-gradient(180deg,#13303a 0%,#1d464d 60%,#255354 100%);
  --ql-sheet:#f4f8f6;--ql-sheet-a:rgba(244,248,246,.97);--ql-mt:${QINGLV_LANDSCAPE_MORNING};
  --card:rgba(248,251,249,.94);--me-card:rgba(42,112,110,.08);--me-ink:#1c5264;
  --ql-hill-1:rgba(92,164,150,.18);--ql-hill-2:rgba(15,40,46,.32);
}

/* 暮色落霞：深黛蓝暮壁衬浅杏清绢（冷深衬暖浅，绝不发土黄） */
${ON_TIME('dusk')}{
  --bg-a:#1a2738;--bg-b:#243547;--bar:#f7efe3;
  --scene-sky:linear-gradient(180deg,#192638 0%,#26384a 58%,#334452 100%);
  --ql-sheet:#f8f0e4;--ql-sheet-a:rgba(248,240,228,.97);--ql-mt:${QINGLV_LANDSCAPE_DUSK};
  --card:rgba(251,245,235,.94);--me-card:rgba(40,82,110,.08);--me-ink:#224c68;
  --ql-gold:rgba(202,148,74,.56);--ql-gold-solid:#ca944a;
  --ql-hill-1:rgba(202,148,74,.14);--ql-hill-2:rgba(18,30,44,.38);
}

/* 深夜月岚：冷深墨蓝夜壁衬冷青夜墨绢（彻底去灰去泥） */
${ON_NIGHT}{
  --bg-a:#09121a;--bg-b:#0e1c27;--dim:rgba(4,9,14,.18);
  --bar:#0f1c26;--bar-line:rgba(114,178,184,.26);
  --ink:#edf3f0;--sub:#9ab4ae;
  --card:rgba(17,31,42,.92);--card-ink:#edf3f0;
  --card-dim:rgba(111,194,172,.10);--card-dim-ink:#b7cac4;
  --me-card:rgba(111,194,172,.10);--me-ink:#d4f0e7;
  --narr-ink:#b5c9c3;--noise-ink:#7ec0d8;--muted:#7e9894;
  --btn:rgba(18,33,45,.92);--btn-ink:#edf3f0;--btn-hover:rgba(30,58,70,.95);
  --btn-on:#2a607e;--btn-on-ink:#ffffff;
  --btn-off:rgba(16,28,38,.70);--btn-off-ink:#617a77;
  --cast-line:rgba(114,178,184,.34);--cast-ink:#d8e6e1;
  --scene-sky:linear-gradient(180deg,#081119 0%,#0f202d 60%,#152b39 100%);
  --ql-sheet:#101d28;--ql-sheet-a:rgba(16,29,40,.96);--ql-weave:rgba(164,214,206,.026);
  --ql-line:rgba(114,178,184,.38);--ql-line-soft:rgba(114,178,184,.18);
  --ql-gold:rgba(219,185,120,.44);--ql-gold-solid:#dbb978;
  --ql-qing:#82c3dc;--ql-lv:#6fc2ac;--ql-seal:#c84836;
  --ql-fold-bg:rgba(111,194,172,.12);--ql-fold-hover:rgba(111,194,172,.20);
  --ql-mt:${QINGLV_LANDSCAPE_NIGHT};
  --ql-hill-1:rgba(79,148,173,.14);--ql-hill-2:rgba(6,13,20,.48);
}

/* 舞台深石青绫壁远山（纯净无模糊） */
:root[data-skin="qinglv"] .scene{inset:0;filter:none;background:var(--scene-sky)}
:root[data-skin="qinglv"] .scene .t1,:root[data-skin="qinglv"] .scene .t2,:root[data-skin="qinglv"] .scene .w{display:none}
:root[data-skin="qinglv"] .scene::before{
  content:"";position:absolute;left:0;right:0;bottom:0;height:36%;background:var(--ql-hill-1);
  clip-path:polygon(0 64%,10% 50%,22% 58%,35% 32%,48% 48%,60% 24%,74% 46%,87% 30%,100% 48%,100% 100%,0 100%);
}
:root[data-skin="qinglv"] .scene::after{
  content:"";position:absolute;left:0;right:0;bottom:0;height:21%;background:var(--ql-hill-2);
  clip-path:polygon(0 54%,16% 36%,32% 54%,46% 38%,64% 58%,78% 30%,92% 46%,100% 42%,100% 100%,0 100%);
}

/* 中央纵向宣和素绢长幅：深壁托浅绢 + 左右细石青外丝 + 内5px泥金丝 + 右下淡远峰水印 */
:root[data-skin="qinglv"] .app{
  position:relative;height:calc(100% - 20px);margin:10px auto;width:min(calc(100% - 20px),var(--col-w));
  border-radius:3px;overflow:hidden;
  background:
    var(--ql-mt) right bottom 54px/320px 88px no-repeat,
    linear-gradient(180deg,var(--ql-gold),var(--ql-gold)) 6px 14px/1px calc(100% - 28px) no-repeat,
    linear-gradient(180deg,var(--ql-gold),var(--ql-gold)) calc(100% - 6px) 14px/1px calc(100% - 28px) no-repeat,
    repeating-linear-gradient(0deg,var(--ql-weave) 0 1px,transparent 1px 5px),
    var(--ql-sheet-a);
  box-shadow:inset 1px 0 0 var(--ql-line),inset -1px 0 0 var(--ql-line),0 18px 46px rgba(6,16,24,.36);
}
@media (max-width:640px){
  :root[data-skin="qinglv"] .app{height:100%;margin:0 auto;width:100%;border-radius:0;box-shadow:none;}
}

:root[data-skin="qinglv"] .list{padding:48px 0 40px}
:root[data-skin="qinglv"] .list .card,:root[data-skin="qinglv"] .narr,:root[data-skin="qinglv"] .noise .raw,:root[data-skin="qinglv"] .cast p{text-wrap:pretty}

/* 发信人署名：明朝体石青名款 + 微缩青绿双峰 */
:root[data-skin="qinglv"] .who{
  position:relative;margin:8px 0 -6px;padding-left:20px;
  font-family:var(--font);font-size:13px;letter-spacing:.18em;color:var(--ql-qing);
}
:root[data-skin="qinglv"] .who::before{
  content:"";position:absolute;left:0;top:50%;width:14px;height:8px;margin-top:-4px;
  background:var(--ql-lv);-webkit-mask:${QINGLV_PEAK_MASK} center/contain no-repeat;mask:${QINGLV_PEAK_MASK} center/contain no-repeat;
}
:root[data-skin="qinglv"] .recall{letter-spacing:.14em;color:var(--muted)}

/* 对方来信：满宽连发合段成一纸尺素（段首一道极细石青→石绿渐隐眉线，直接落字绢面） */
:root[data-skin="qinglv"] .list .card:not(.me):not(.busy):not(.photo){
  align-self:stretch;width:auto;max-width:none;margin:0;padding:5px 16px 5px 14px;
  background:transparent;color:var(--card-ink);border-radius:0;
}
:root[data-skin="qinglv"] .list .card:not(.me):not(.busy):not(.photo) + .card:not(.me):not(.busy):not(.photo){
  margin-top:calc(var(--gap) * -0.82);padding-top:2px;
}
:root[data-skin="qinglv"] .list .card:not(.me):not(.busy):not(.photo):not(.card:not(.me):not(.busy):not(.photo) + .card){
  padding-top:12px;margin-top:2px;
}
:root[data-skin="qinglv"] .list .card:not(.me):not(.busy):not(.photo):not(.card:not(.me):not(.busy):not(.photo) + .card)::before{
  content:"";position:absolute;left:14px;right:26%;top:3px;height:1px;pointer-events:none;
  background:linear-gradient(90deg,var(--ql-qing) 0%,var(--ql-lv) 40%,transparent 100%);opacity:.46;
}

/* 我方回笺：同样满宽对齐左轴（绝不做突兀微信右气泡/大红章），以柔和玉青薄底 + 石青墨字 + 行首泥金小菱自然成批注回笺 */
:root[data-skin="qinglv"] .list .card.me:not(.busy){
  align-self:stretch;width:auto;max-width:none;margin:6px 6px;padding:10px 16px 10px 30px;
  border-radius:2px;background:var(--me-card);color:var(--me-ink);
  box-shadow:inset 0 1px 0 var(--ql-line-soft),inset 0 -1px 0 var(--ql-line-soft);
}
:root[data-skin="qinglv"] .list .card.me:not(.busy)::before{
  content:"";position:absolute;left:13px;top:19px;width:6px;height:6px;
  transform:rotate(45deg);background:var(--ql-gold-solid);opacity:.88;pointer-events:none;
}
:root[data-skin="qinglv"] .list .card.me:not(.busy) + .card.me:not(.busy){
  margin-top:calc(var(--gap) * -1 - 2px);padding-top:2px;
  box-shadow:inset 0 -1px 0 var(--ql-line-soft);
}
:root[data-skin="qinglv"] .list .card.me:not(.busy) + .card.me:not(.busy)::before{display:none}
:root[data-skin="qinglv"] .list .card.me:not(.busy):has(+ .card.me:not(.busy)){
  box-shadow:inset 0 1px 0 var(--ql-line-soft);
}

/* 照片来笺：宣和细金装裱画幅 */
:root[data-skin="qinglv"] .list .card.photo{
  margin:6px 6px;padding:8px 8px 10px;border-radius:2px;
  background:var(--card);box-shadow:inset 0 1px 0 var(--ql-line),inset 0 -1px 0 var(--ql-line),0 6px 18px rgba(18,38,44,.08);
}
:root[data-skin="qinglv"] .card.photo .pic{border-radius:1px}
:root[data-skin="qinglv"] .card.photo .cap{padding:8px 4px 0;font-family:var(--font-sys);font-size:13.5px;color:var(--sub)}

/* 古时辰时间节点：两侧渐隐石青丝 */
:root[data-skin="qinglv"] .time{gap:10px;color:var(--ql-qing);letter-spacing:.2em}
:root[data-skin="qinglv"] .time::before,:root[data-skin="qinglv"] .time::after{
  height:1px;opacity:1;background:linear-gradient(90deg,transparent,var(--ql-line),transparent);
}

/* 忙碌条 */
:root[data-skin="qinglv"] .list .card.busy{
  padding:5px 16px;border-radius:2px;background:var(--card-dim);color:var(--card-dim-ink);
  box-shadow:inset 0 1px 0 var(--ql-line-soft),inset 0 -1px 0 var(--ql-line-soft);letter-spacing:.14em;
}

/* 旁白、江岚杂音、未寄草稿（无描边浅青绿底键） */
:root[data-skin="qinglv"] .narr{padding:2px 14px;color:var(--narr-ink);font-family:var(--font-sys)}
:root[data-skin="qinglv"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0 14px}
:root[data-skin="qinglv"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="qinglv"] .noise>button svg,:root[data-skin="qinglv"] .hes button i{display:none}
:root[data-skin="qinglv"] .noise>button,:root[data-skin="qinglv"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:28px;padding:3px 12px;border-radius:2px;
  background:var(--ql-fold-bg);color:var(--noise-ink);font-size:12px;letter-spacing:.1em;transition:background .16s;
}
:root[data-skin="qinglv"] .noise>button::before,:root[data-skin="qinglv"] .hes button::before{
  content:"";width:12px;height:7px;flex:none;background:var(--ql-lv);
  -webkit-mask:${QINGLV_PEAK_MASK} center/contain no-repeat;mask:${QINGLV_PEAK_MASK} center/contain no-repeat;
}
:root[data-skin="qinglv"] .noise>button::after,:root[data-skin="qinglv"] .hes button::after{
  content:"▾";font-size:10px;line-height:1;opacity:.75;transition:transform .2s;
}
:root[data-skin="qinglv"] .noise.open>button::after,:root[data-skin="qinglv"] .hes.open button::after{transform:rotate(180deg);opacity:1}
:root[data-skin="qinglv"] .noise>button:hover,:root[data-skin="qinglv"] .hes button:hover{background:var(--ql-fold-hover)}
:root[data-skin="qinglv"] .noise .raw{padding:6px 4px 2px;color:var(--narr-ink)}
:root[data-skin="qinglv"] .hes .raw{padding:6px 4px 2px;color:var(--muted);text-decoration-color:var(--ql-line)}

/* 场景播报「千里所见」：宣和绢幅双细丝剧场段 */
:root[data-skin="qinglv"] .cast{
  margin:10px 6px;padding:14px 18px;border:0;border-radius:2px;
  background:linear-gradient(90deg,transparent,var(--ql-line) 14%,var(--ql-line) 86%,transparent) top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--ql-line) 14%,var(--ql-line) 86%,transparent) bottom/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--ql-gold) 22%,var(--ql-gold) 78%,transparent) 0 4px/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--ql-gold) 22%,var(--ql-gold) 78%,transparent) 0 calc(100% - 4px)/100% 1px no-repeat,
    var(--card);
}
:root[data-skin="qinglv"] .cast b{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;
  margin-bottom:8px;color:var(--ql-qing);letter-spacing:.28em;font-family:var(--font);font-size:12px;
}
:root[data-skin="qinglv"] .cast b::before,:root[data-skin="qinglv"] .cast b::after{
  content:"";width:13px;height:7px;background:var(--ql-lv);
  -webkit-mask:${QINGLV_PEAK_MASK} center/contain no-repeat;mask:${QINGLV_PEAK_MASK} center/contain no-repeat;
}
:root[data-skin="qinglv"] .cast p{font-size:13.5px;line-height:1.82;color:var(--cast-ink)}

/* 正在输入：石青、石绿、泥金三微菱依次呼吸 */
:root[data-skin="qinglv"] .list .card:has(.dots){background:none!important;padding:4px 14px!important}
:root[data-skin="qinglv"] .list .card:has(.dots)::before{display:none!important}
:root[data-skin="qinglv"] .dots{gap:9px;padding:4px 0}
:root[data-skin="qinglv"] .dots i{width:6px;height:6px;border-radius:0;transform:rotate(45deg);background:var(--ql-qing)}
:root[data-skin="qinglv"] .dots i:nth-child(2){background:var(--ql-lv)}
:root[data-skin="qinglv"] .dots i:nth-child(3){background:var(--ql-gold-solid)}

/* 回复选项：宣和细绢题笺条，选中翻转为石青底月白字并落朱砂「寄」印 */
:root[data-skin="qinglv"] .choices{flex-direction:column;align-items:stretch;gap:9px;padding:0 6px}
:root[data-skin="qinglv"] .opt{
  position:relative;border:0;text-align:left;letter-spacing:.08em;font-family:var(--font);
  background:
    linear-gradient(90deg,transparent,var(--ql-line) 10%,var(--ql-line) 90%,transparent) top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--ql-line) 10%,var(--ql-line) 90%,transparent) bottom/100% 1px no-repeat,
    var(--btn);
  color:var(--btn-ink);transition:background .18s,color .18s;
}
:root[data-skin="qinglv"] .opt::before{
  content:"";position:absolute;left:14px;top:50%;width:5px;height:5px;margin-top:-2.5px;
  transform:rotate(45deg);background:var(--ql-gold-solid);opacity:.82;pointer-events:none;
}
:root[data-skin="qinglv"] .choices.live .opt:hover{
  background:
    linear-gradient(90deg,transparent,var(--ql-lv) 10%,var(--ql-lv) 90%,transparent) top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--ql-lv) 10%,var(--ql-lv) 90%,transparent) bottom/100% 1px no-repeat,
    var(--btn-hover);
  color:var(--ql-qing);
}
:root[data-skin="qinglv"] .opt.on{
  background:
    linear-gradient(90deg,transparent,var(--ql-gold) 10%,var(--ql-gold) 90%,transparent) top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--ql-gold) 10%,var(--ql-gold) 90%,transparent) bottom/100% 1px no-repeat,
    var(--btn-on);
  color:var(--btn-on-ink);
}
:root[data-skin="qinglv"] .opt.on::after{
  content:"寄";position:absolute;right:12px;top:50%;width:18px;height:18px;margin-top:-9px;
  display:grid;place-items:center;border-radius:1.5px;background:var(--ql-seal);color:var(--ql-seal-ink);
  font-family:var(--font);font-size:10.5px;line-height:1;letter-spacing:0;
}
:root[data-skin="qinglv"] .choices.done .opt:not(.on){background:var(--btn-off);color:var(--btn-off-ink);opacity:.64}
`;

const NUM = ['', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const ZHI = ['子', '丑', '丑', '寅', '寅', '卯', '卯', '辰', '辰', '巳', '巳', '午', '午', '未', '未', '申', '申', '酉', '酉', '戌', '戌', '亥', '亥', '子'];

export const text = {
    scene: '千里所见',
    busy: (t) => {
        const s = String(t || '').trim();
        return s ? `江舟渡水中 · ${s}` : '驿马疾行，暂未回笺';
    },
    time: (t) => {
        const m = String(t).match(/^(\d+)小时后$/);
        if (m) {
            const h = +m[1];
            const n = Math.floor(h / 2);
            const half = h % 2;
            if (!n) return '半个时辰后';
            return `${NUM[n] || n}个${half ? '多' : ''}时辰后`;
        }
        const d = String(t).match(/^今天(\d+):(\d+)$/);
        if (d) return `今日${ZHI[+d[1]]}时`;
        return t;
    },
    noise1: '江岚微重，墨迹略濡',
    noise2: '远岸摇橹声断续传来',
    draft: '纸上洇开半行，又折起未寄',
    recall: '来笺折角抹去，未曾寄出',
};
