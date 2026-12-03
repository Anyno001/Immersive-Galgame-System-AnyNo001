// 通讯模式阅读器皮肤：COMM_SKINS 为 css 字符串表（base 为空，基底样式由基底模块提供），COMM_SKIN_HOOKS 为各皮肤的专属文案与挂载钩子。
// css 内的 __IGS_ASSET__ 占位符需在注入前经 dialog-skin-style.js 的 resolveSkinAssetUrls 解析。
import * as scifi from './scifi.js';
import * as magic from './magic.js';
import * as wuxia from './wuxia.js';
import * as mermaid from './mermaid.js';
import * as kawaii from './kawaii.js';
import * as cafe from './cafe.js';
import * as adventure from './adventure.js';
import * as ward from './ward.js';
import * as monitor from './monitor.js';
import * as folio from './folio.js';
import * as champagne from './champagne.js';
import * as cutePink from './cute-pink.js';
import * as wasteland from './wasteland.js';
import * as manga from './manga.js';
import * as dayMinimal from './day-minimal.js';
import * as retroJp from './retro-jp.js';
import * as qinglv from './qinglv.js';
import * as breadDiary from './bread-diary.js';

const join = (m) => (m.jsCss ? `${m.css}\n${m.jsCss}` : m.css);

export const COMM_SKINS = Object.freeze({
  base: '',
  scifi: join(scifi),
  magic: join(magic),
  wuxia: join(wuxia),
  mermaid: join(mermaid),
  kawaii: join(kawaii),
  'cute-pink': join(cutePink),
  cafe: join(cafe),
  adventure: join(adventure),
  ward: join(ward),
  monitor: join(monitor),
  folio: join(folio),
  champagne: join(champagne),
  wasteland: join(wasteland),
  manga: join(manga),
  'day-minimal': join(dayMinimal),
  'retro-jp': join(retroJp),
  qinglv: join(qinglv),
  'bread-diary': join(breadDiary),
});

// text 对应效果图里的 IGS_SKIN_TEXT（scene、busy(t)、time(t)、noise1、noise2）；mount(el) 在 mermaid / monitor（传消息列表）上有，返回卸载函数。
export const COMM_SKIN_HOOKS = Object.freeze({
  scifi: Object.freeze({ text: scifi.text }),
  magic: Object.freeze({ text: magic.text }),
  wuxia: Object.freeze({ text: wuxia.text }),
  mermaid: Object.freeze({ text: mermaid.text, mount: mermaid.mount }),
  kawaii: Object.freeze({ text: kawaii.text }),
  'cute-pink': Object.freeze({ text: cutePink.text }),
  cafe: Object.freeze({ text: cafe.text }),
  adventure: Object.freeze({ text: adventure.text }),
  ward: Object.freeze({ text: ward.text }),
  monitor: Object.freeze({ text: monitor.text, mount: monitor.mount }),
  folio: Object.freeze({ text: folio.text }),
  champagne: Object.freeze({ text: champagne.text }),
  wasteland: Object.freeze({ text: wasteland.text }),
  manga: Object.freeze({ text: manga.text }),
  'day-minimal': Object.freeze({ text: dayMinimal.text }),
  'retro-jp': Object.freeze({ text: retroJp.text }),
  qinglv: Object.freeze({ text: qinglv.text }),
  'bread-diary': Object.freeze({ text: breadDiary.text }),
});
