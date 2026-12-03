// 通讯模式皮肤「magic」的样式，原样取自效果图 skins/magic.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* 西文用 Cormorant，只接管拉丁字母、数字和角分号；省略号、破折号、中文引号留给宋体，保证「……」是中文字形 */
/* ========== 魔法·墨夜（第三轮）：媒介是星镜。整屏一面半透明墨色玻璃（C），字从镜面深处显影 ========== */
:root[data-skin="magic"]{
  --gold:#d4b98a;--gold-hi:#f1e3c2;
  --glass-a:rgba(12,12,22,.72);--glass-b:rgba(8,8,13,.80);
  --bg-a:#09090d;--bg-b:#08080b;--bg-glow:transparent;--dim:rgba(0,0,0,.18);
  --bar:#0e0e15;--bar-line:transparent;--ink:#efedf6;--sub:#aaa6bf;
  --card:transparent;--card-ink:#efedf6;--card-dim:transparent;--card-dim-ink:#a9a5be;
  --narr-ink:#c3c0d4;--noise-ink:#aaa6bf;--muted:#aaa6bf;
  --btn:rgba(2,2,5,.55);--btn-ink:#ece9f5;--btn-line:transparent;--btn-hover:rgba(58,55,80,.9);
  --btn-on:var(--gold);--btn-on-ink:#14121b;
  --btn-off:rgba(30,29,42,.45);--btn-off-ink:#8b879f;--btn-off-line:transparent;
  --flash:rgba(212,185,138,.28);
  --font:"Cormorant Garamond","LXGW Neo ZhiSong",serif;
  --font-sys:"Cormorant Garamond","LXGW Neo ZhiSong",serif;
  --radius:0;--card-pad:2px 0 2px 24px;--card-bd:0px;
  --gap:5px;--gap-block:24px;--time-gap:18px;--edge:40px;
  --lh:1.8;--ls:.03em;--fs:16px;--fs-s:14.5px;--fs-sys:12.5px;
  --cast-line:transparent;--cast-ink:#e6e3f0;
  --scene-sky:#0b0b11;--scene-tower:#040406;--scene-glow:#8f8aa3;--scene-op:1;
  --col-w:560px;
  --opt-radius:0;--opt-h:42px;--opt-gap:10px;--opt-pad:9px 16px;--opt-clip:none;
}
:root[data-skin="magic"] body{background:var(--bg-b);font-variant-numeric:lining-nums}
/* 背景：不模糊，边缘清楚的剪影，整体压暗降饱和 */
:root[data-skin="magic"] .stage{background:var(--bg-b)}
:root[data-skin="magic"] .scene{filter:none}
:root[data-skin="magic"] .scene .w{opacity:.3;width:3.2%;height:5%;right:20.4%}

/* 整面镜子：.app 本身就是镜框，消息、选项、输入框都在镜面里 */
:root[data-skin="magic"] .app{padding:calc(var(--arch,36px) + 16px) 0 32px}
:root[data-skin="magic"] .scroll{padding:0 var(--edge);-webkit-mask:linear-gradient(180deg,transparent 0,#000 18px);mask:linear-gradient(180deg,transparent 0,#000 18px)}
:root[data-skin="magic"] .list{padding:22px 0 14px}
/* 主左对齐线：镜面边距 + 24px。正文、旁白、杂音标题、选项组、输入文字都落在这条线上；四芒星与雾痕挂在线左侧 */
:root[data-skin="magic"] .list .card,:root[data-skin="magic"] .narr,:root[data-skin="magic"] .noise .raw,:root[data-skin="magic"] .cast p{text-wrap:pretty}

/* —— 消息：镜面上逐行显影，没有底也没有框，行首一颗四芒星 —— */
:root[data-skin="magic"] .list .card{background:none;color:var(--card-ink);padding:var(--card-pad);animation:magic-dev 1.5s ease-out both}
:root[data-skin="magic"] .list > :not(.card) + .card{margin-top:10px}
:root[data-skin="magic"] .list .card + :not(.card){margin-top:10px}
@keyframes magic-dev{
  0%{color:#2c2b38;text-shadow:none}
  45%{color:#bdb6cf;text-shadow:0 0 1px rgba(241,227,194,.0),0 0 10px rgba(212,185,138,.35)}
  100%{color:var(--card-ink);text-shadow:none}
}
:root[data-skin="magic"] .list .card.photo{padding:4px 0 2px 24px}
:root[data-skin="magic"] .card.photo .cap{padding:8px 0 2px;font-size:var(--fs)}
:root[data-skin="magic"] .pic{border-radius:0;background:linear-gradient(170deg,#24233a 0%,#2f2a45 60%,#40354e 100%)}
:root[data-skin="magic"] .pic::before{background:#0d0d15}
:root[data-skin="magic"] .pic::after{background:#e9dfc6;width:7%}

/* —— 忙碌：对方的镜面暗了下去 —— */
:root[data-skin="magic"] .list .card.busy{align-self:center;display:flex;align-items:center;gap:10px;padding:6px 4px;margin:12px 0;color:var(--card-dim-ink);font-size:var(--fs-sys);letter-spacing:.16em;animation:magic-dim 1.6s ease-out both}
@keyframes magic-dim{from{color:var(--ink)}to{color:var(--card-dim-ink)}}

/* —— 时间条：星轨 —— */
:root[data-skin="magic"] .time{color:var(--muted);letter-spacing:.16em;gap:12px}
:root[data-skin="magic"] .time::before,:root[data-skin="magic"] .time::after{height:7px;opacity:1}
:root[data-skin="magic"] .recall{color:#c9c5da;letter-spacing:.14em}

/* —— 旁白 / 杂音（镜面起雾）/ 草稿 —— */
:root[data-skin="magic"] .narr{padding:2px 0 2px 24px;color:var(--narr-ink);letter-spacing:.02em}
:root[data-skin="magic"] .noise{padding:2px 8px}
:root[data-skin="magic"] .noise>button{color:var(--noise-ink);letter-spacing:.14em;gap:8px}
:root[data-skin="magic"] .noise svg{color:var(--noise-ink)}
:root[data-skin="magic"] .noise .raw{padding:4px 0 6px 24px;color:var(--narr-ink);letter-spacing:.02em}
:root[data-skin="magic"] .noise.opts .raw{padding-left:0}
:root[data-skin="magic"] .hes button{border-radius:0;letter-spacing:.12em}
:root[data-skin="magic"] .hes button:hover{background:rgba(255,255,255,.04)}

/* —— 场景播报：镜中映像，镜面里再亮一格 —— */
:root[data-skin="magic"] .cast{border:0;padding:16px 18px 18px;margin:16px 0;background:rgba(236,232,250,.045)}
:root[data-skin="magic"] .cast b{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:10px;color:var(--muted);letter-spacing:.3em;font-size:12.5px}
:root[data-skin="magic"] .cast p{font-size:16px;color:var(--cast-ink)}

/* —— 选项：镜面上的小签，金色只给选中 —— */
:root[data-skin="magic"] .choices{justify-content:center;padding-left:0}
:root[data-skin="magic"] .opt{position:relative;border:0;background:rgba(48,46,66,.78);color:var(--btn-ink);font-size:15px;letter-spacing:.06em;min-width:104px;transition:background .2s,color .2s}
:root[data-skin="magic"] .choices.live .opt:hover{background:var(--btn-hover);color:#fff}
:root[data-skin="magic"] .opt.on{font-weight:600}

/* —— 底部：仍在镜面里，不另起底栏 —— */
:root[data-skin="magic"] .foot{background:none;border-top:0;padding:8px var(--edge) 0}
:root[data-skin="magic"] .input{gap:10px}
:root[data-skin="magic"] .input div{border-radius:0;height:42px;padding:0 14px 0 24px;color:var(--sub);letter-spacing:.06em}
:root[data-skin="magic"] .draft.has{color:var(--ink)}
:root[data-skin="magic"] .send{border-radius:0;width:42px;height:42px;background:var(--gold);color:#14121b}
:root[data-skin="magic"] .send:hover{background:var(--gold-hi)}
:root[data-skin="magic"] .gear{top:calc(var(--arch,36px) + 14px);right:30px;width:30px;height:30px;border-radius:0;background:rgba(2,2,5,.5);color:var(--sub)}
:root[data-skin="magic"] .gear:hover,:root[data-skin="magic"] .gear[aria-expanded="true"]{background:rgba(58,55,80,.9);color:var(--ink)}
:root[data-skin="magic"] .menu{top:calc(var(--arch,36px) + 52px);right:30px;border-radius:0;border:0;background:var(--bar);box-shadow:0 10px 28px rgba(0,0,0,.6)}
:root[data-skin="magic"] .menu p{color:var(--muted);letter-spacing:.14em}
:root[data-skin="magic"] .seg{border-radius:0;background:#06060a}
:root[data-skin="magic"] .seg button{border-radius:0;color:var(--sub)}
:root[data-skin="magic"] .seg button[aria-pressed="true"]{background:var(--gold);color:#14121b}
@media (prefers-reduced-motion:reduce){:root[data-skin="magic"] .list .card{animation:none}}
`;

/* 魔法·墨夜（第三轮）：媒介是星镜。四芒星笔形取自 IGS dialog-theme-css-skins.js（MAGIC_SPARKLE_PATH），其余是效果图结构样式 */
  const S=':root[data-skin="magic"]';
  const svgUrl=(svg)=>`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const SPARK='M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z';
  const spark=(fill)=>svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${SPARK}" fill="${fill}"/></svg>`);
  const SPARK_MASK=spark('#000');
  const SPARK_GOLD=spark('#d4b98a');
  const SPARK_INK=spark('#14121b');
  const HOLLOW=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${SPARK}" fill="none" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>`);
  const HOLLOW_GOLD=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${SPARK}" fill="none" stroke="#d4b98a" stroke-width="2" stroke-linejoin="round"/></svg>`);
  const mk=(m)=>`-webkit-mask:${m} center/contain no-repeat;mask:${m} center/contain no-repeat;`;

  // 星空：清楚的小星点，不发光不糊；三颗亮星是小四芒星
  let seed=7;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
  const dots=[];
  for(let i=0;i<70;i++){const x=(rnd()*100).toFixed(1),y=(rnd()*78).toFixed(1),r=(.45+rnd()*.7).toFixed(2),o=(.25+rnd()*.6).toFixed(2);
    dots.push(`<circle cx="${x}%" cy="${y}%" r="${r}" fill="#e9e7f4" fill-opacity="${o}"/>`);}
  const STARS=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${dots.join('')}</svg>`);
  const BRIGHT=[[14,14],[78,9],[58,30]].map(([x,y])=>`${spark('#ebe4d2')} ${x}% ${y}%/7px 7px no-repeat`).join(',');

  // 四角内凹的外形（小件：选项、输入框、按钮、菜单）
  const concave=R=>['0 0','100% 0','0 100%','100% 100%'].map(p=>`radial-gradient(circle at ${p},#0000 ${R}px,#000 ${R+.5}px)`).join(',');
  const maskOf=R=>`-webkit-mask:${concave(R)};-webkit-mask-composite:source-in;mask:${concave(R)};mask-composite:intersect;`;

  // 镜子轮廓：顶部尖拱（肩部竖直起拱，顶点微尖），底部两角内凹。按 .app 实际尺寸画成 SVG，线宽不随拉伸变形
  const IN=8;           // 镜子离 .app 边
  const archOf=w=>Math.round(Math.max(30,Math.min(50,w*.1)));
  const f=n=>+n.toFixed(2);
  // 返回轮廓路径（d 为向内偏移）；open=true 时在拱顶留缺口给星
  const outline=(w,h,A,R,d,gap)=>{
    const k=w*.17,cx=w/2;
    // 左半拱：P0=(d,A+d) C1=(d,d+A*.42) C2=(cx-k,d+k*.2) P3=(cx,d)
    const L=[[d,A+d],[d,d+A*.42],[cx-k,d+k*.2],[cx,d]];
    const bez=(P,t)=>{const u=1-t;return[0,1].map(i=>u*u*u*P[0][i]+3*u*u*t*P[1][i]+3*u*t*t*P[2][i]+t*t*t*P[3][i]);};
    const split=(P,t)=>{const lerp=(a,b)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      const a=lerp(P[0],P[1]),b=lerp(P[1],P[2]),c=lerp(P[2],P[3]),ab=lerp(a,b),bc=lerp(b,c),m=lerp(ab,bc);return[[P[0],a,ab,m],[m,bc,c,P[3]]];};
    const rr=R+d,q=f(Math.sqrt(rr*rr-d*d));
    const mir=p=>[w-p[0],p[1]];
    const Lh=gap?split(L,1-gap)[0]:L;                    // 左半拱（去掉拱顶一小段）
    const Rh=[mir(L[3]),mir(L[2]),mir(L[1]),mir(L[0])];   // 右半拱，从拱顶往右下
    const Rs=gap?split(Rh,gap)[1]:Rh;
    const P=a=>`${f(a[0])} ${f(a[1])}`;
    const body=`L${P(Rs[3])} L${f(w-d)} ${f(h-q)} A${rr} ${rr} 0 0 0 ${f(w-q)} ${f(h-d)} L${f(q)} ${f(h-d)} A${rr} ${rr} 0 0 0 ${f(d)} ${f(h-q)} L${P(Lh[0])}`;
    return gap
      ? `M${P(Rs[0])} C${P(Rs[1])} ${P(Rs[2])} ${P(Rs[3])} ${body} C${P(Lh[1])} ${P(Lh[2])} ${P(Lh[3])}`
      : `M${P(L[3])} C${P(Rh[1])} ${P(Rh[2])} ${P(Rh[3])} ${body} C${P(L[1])} ${P(L[2])} ${P(L[3])} Z`;
  };
  const sparkAt=(x,y,s,fill,op=1)=>`<path transform="translate(${f(x-s/2)} ${f(y-s/2)}) scale(${s/24})" d="${SPARK}" fill="${fill}" fill-opacity="${op}"/>`;
  const drawMirror=app=>{
    const W=app.clientWidth,H=app.clientHeight;if(!W||!H)return;
    const w=W-IN*2,h=H-IN*2,A=archOf(w),R=20,G='#d4b98a';
    const glass=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${outline(w,h,A,R,0)}" fill="#000"/></svg>`;
    const frame=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">`
      +`<path d="${outline(w,h,A,R,6,.06)}" stroke="${G}" stroke-width="1.1"/>`
      +`<path d="${outline(w,h,A,R,11)}" stroke="${G}" stroke-opacity=".32" stroke-width=".8"/>`
      +sparkAt(w/2,6,15,G)
      +sparkAt(w/2,21,5,G,.55)
      +sparkAt(15,h-15,6,G,.8)+sparkAt(w-15,h-15,6,G,.8)
      +sparkAt(11,A+22,4,G,.6)+sparkAt(w-11,A+22,4,G,.6)
      +`</svg>`;
    app.style.setProperty('--mirror-glass',svgUrl(glass));
    app.style.setProperty('--mirror-frame',svgUrl(frame));
    app.style.setProperty('--arch',A+'px');
  };
  export function mount(app){drawMirror(app);
    let ro=null;
    if(typeof ResizeObserver!=='undefined'){ro=new ResizeObserver(()=>drawMirror(app));ro.observe(app);}
    return ()=>{if(ro)ro.disconnect();};
  }

  export const text = {
    scene: '镜中映像',
    busy: (t) => { const s = String(t || '').trim(); return s ? `星镜微暗 · ${s}` : '对方的星镜暗了下去'; },
    time: (t) => { const m = String(t).match(/^(\d+)\s*(小时|分钟|天)后$/); return m ? `星轨转过${m[1]}${m[2]}` : t; },
    noise1: '镜面起雾',
    noise2: '雾气又漫上来',
    draft: '星尘的轻语散落了',
    recall: '镜中那行字悄悄隐去了'
  };

  const cssText=`
${S} .scene{background:${BRIGHT},${STARS} 0 0/100% 100% no-repeat,var(--scene-sky)}

/* 镜面：一整块半透明墨色玻璃，能看见后面的星；没有模糊。轮廓（尖拱顶、内凹底角）由脚本按尺寸画 */
${S} .app::before{content:"";position:absolute;inset:${IN}px;z-index:-1;pointer-events:none;
  background:linear-gradient(118deg,transparent 0 34%,rgba(236,232,250,.014) 34% 52%,transparent 52%),linear-gradient(180deg,var(--glass-a),var(--glass-b));
  -webkit-mask:var(--mirror-glass) 0 0/100% 100% no-repeat;mask:var(--mirror-glass) 0 0/100% 100% no-repeat}
${S} .app::after{content:"";position:absolute;inset:${IN}px;z-index:-1;pointer-events:none;background:var(--mirror-frame) 0 0/100% 100% no-repeat}

/* 行首四芒星，随字一起显影 */
${S} .list .card::before{content:"";position:absolute;left:3px;top:12px;width:10px;height:10px;background:var(--gold);${mk(SPARK_MASK)}animation:magic-star 1.5s ease-out both}
${S} .list .card.photo::before{top:7px}
@keyframes magic-star{0%{opacity:0;transform:scale(.4)}40%{opacity:1;transform:scale(1.25)}100%{opacity:1;transform:none}}

/* 正在输入：镜面上散开的星点向中间聚拢，聚成一颗星 */
${S} .list .card:has(.dots){padding:4px 0 4px 0;animation:none}
${S} .list .card:has(.dots)::before{display:none}
${S} .dots{position:relative;display:block;width:72px;height:24px;padding:0}
${S} .dots i,${S} .dots::before{position:absolute;left:34.5px;top:10.5px;width:3px;height:3px;border-radius:50%;background:#e6e2f2;opacity:0;animation:magic-g1 2.4s ease-in-out infinite}
${S} .dots::before{content:"";animation-name:magic-g4}
${S} .dots i:nth-child(2){animation-name:magic-g2}
${S} .dots i:nth-child(3){animation-name:magic-g3}
${S} .dots::after{content:"";position:absolute;left:30px;top:6px;width:12px;height:12px;background:var(--gold);${mk(SPARK_MASK)}opacity:0;transform:scale(.2);animation:magic-g5 2.4s ease-out infinite}
@keyframes magic-g1{0%{opacity:0;transform:translate(-32px,-6px)}15%{opacity:.8}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g2{0%{opacity:0;transform:translate(24px,-9px)}15%{opacity:.8}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g3{0%{opacity:0;transform:translate(-14px,9px)}15%{opacity:.8}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g4{0%{opacity:0;transform:translate(30px,7px)}15%{opacity:.8}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g5{0%,52%{opacity:0;transform:scale(.2)}64%{opacity:1;transform:scale(1.15)}86%{opacity:1;transform:none}100%{opacity:0;transform:none}}
@media (prefers-reduced-motion:reduce){${S} .dots i,${S} .dots::before{display:none}${S} .dots::after{animation:none;opacity:1;transform:none}${S} .list .card::before{animation:none}}

/* 忙碌：两颗熄灭的空心星夹着一句话 */
${S} .list .card.busy::before,${S} .list .card.busy::after{content:"";position:static;flex:none;width:9px;height:9px;background:currentColor;${mk(HOLLOW)}animation:none;opacity:.9}

/* 草稿：散落的三颗暗星 */
${S} .hes button i b{width:7px;height:7px;border-radius:0;background:var(--muted);${mk(SPARK_MASK)}opacity:.7}

/* 时间条：星轨，一根暗线串着星点，向两端隐去 */
${S} .time::before,${S} .time::after{background:radial-gradient(circle,#8d89a3 0 1.1px,transparent 1.6px) 0 50%/14px 7px repeat-x,linear-gradient(#55526a,#55526a) 0 50%/100% 1px no-repeat}
${S} .time::before{-webkit-mask:linear-gradient(90deg,transparent,#000 75%);mask:linear-gradient(90deg,transparent,#000 75%)}
${S} .time::after{background-position:right 0 top 50%,0 50%;-webkit-mask:linear-gradient(270deg,transparent,#000 75%);mask:linear-gradient(270deg,transparent,#000 75%)}

/* 杂音：不再铺雾带。记号是三道雾痕，挂在主线左侧；标题对齐正文主线 */
${S} .noise{position:relative}
${S} .noise>button{position:relative;padding-left:24px}
${S} .noise>button::before{content:"";position:absolute;left:1px;top:50%;margin-top:-4.5px;width:15px;height:9px;opacity:.75;background:linear-gradient(currentColor,currentColor) 0 0/15px 1px no-repeat,linear-gradient(currentColor,currentColor) 3px 4px/10px 1px no-repeat,linear-gradient(currentColor,currentColor) 1px 8px/7px 1px no-repeat}

/* 折叠键：镜语「照见 / 隐去」。收起时一颗空心星，展开时星点亮；浅反白小底，不描边，四角同样内凹 */
${S} .noise>button svg{display:none}
${S} .noise>button::after,${S} .hes button::after{content:"照见";display:inline-flex;align-items:center;margin-left:6px;padding:4px 8px 4px 22px;
  background:${HOLLOW_GOLD} 8px 50%/9px 9px no-repeat,rgba(236,228,206,.11);color:#e3d6b8;font:500 10.5px/1 var(--font-sys);letter-spacing:.18em;${maskOf(3)}}
${S} .noise.open>button::after,${S} .hes.open button::after{content:"隐去";background:${SPARK_GOLD} 8px 50%/9px 9px no-repeat,rgba(236,228,206,.16)}
${S} .noise>button:hover::after,${S} .hes button:hover::after{background-color:rgba(236,228,206,.2)}

/* 场景播报：镜中映像，内凹小格 */
${S} .cast{${maskOf(9)}}
${S} .cast b::before,${S} .cast b::after{content:"";width:7px;height:7px;flex:none;background:currentColor;${mk(SPARK_MASK)}}

/* 选项 */
${S} .opt{${maskOf(6)}}
${S} .choices .opt.on{background:var(--gold) ${SPARK_INK} 15px 50%/11px 11px no-repeat;color:var(--btn-on-ink);padding-left:32px}
${S} .choices.done .opt:not(.on){background:var(--btn-off);color:var(--btn-off-ink)}

/* 输入框、发送键、设置按钮、菜单同一种内凹角 */
${S} .input div{${maskOf(6)}}
${S} .send{${maskOf(6)}}
${S} .gear{${maskOf(5)}}
${S} .menu{${maskOf(8)}}
${S} .seg{${maskOf(5)}}
`;
  export const jsCss = cssText;
