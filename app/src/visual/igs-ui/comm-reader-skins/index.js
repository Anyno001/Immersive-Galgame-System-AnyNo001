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

const join = (m) => (m.jsCss ? `${m.css}\n${m.jsCss}` : m.css);

export const COMM_SKINS = Object.freeze({
  base: '',
  scifi: join(scifi),
  magic: join(magic),
  wuxia: join(wuxia),
  mermaid: join(mermaid),
  kawaii: join(kawaii),
  cafe: join(cafe),
  adventure: join(adventure),
  ward: join(ward),
  monitor: join(monitor),
  folio: join(folio),
  champagne: join(champagne),
});

// text 对应效果图里的 IGS_SKIN_TEXT（scene、busy(t)、time(t)、noise1、noise2）；mount(el) 只在 magic（传 .app）、mermaid / monitor（传消息列表）上有，返回卸载函数。
export const COMM_SKIN_HOOKS = Object.freeze({
  scifi: Object.freeze({ text: scifi.text }),
  magic: Object.freeze({ text: magic.text, mount: magic.mount }),
  wuxia: Object.freeze({ text: wuxia.text }),
  mermaid: Object.freeze({ text: mermaid.text, mount: mermaid.mount }),
  kawaii: Object.freeze({ text: kawaii.text }),
  cafe: Object.freeze({ text: cafe.text }),
  adventure: Object.freeze({ text: adventure.text }),
  ward: Object.freeze({ text: ward.text }),
  monitor: Object.freeze({ text: monitor.text, mount: monitor.mount }),
  folio: Object.freeze({ text: folio.text }),
  champagne: Object.freeze({ text: champagne.text }),
});
