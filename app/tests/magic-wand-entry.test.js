import test from 'node:test';
import assert from 'node:assert/strict';
import { createMagicWandEntry } from '../src/host/magic-wand-entry.js';

function createFakeDom() {
    const buttons = [];
    const menu = {
        id: 'extensionsMenu',
        querySelector(sel) {
            if (sel === '[data-igs-magic-entry="1"]') return buttons[0] || null;
            return null;
        },
        appendChild(el) {
            el.parentNode = menu;
            buttons.push(el);
            return el;
        },
        matches(sel) {
            return String(sel).includes('#extensionsMenu');
        },
        closest(sel) {
            return String(sel).includes('#extensionsMenu') ? menu : null;
        },
    };
    const doc = {
        body: { tagName: 'BODY' },
        addEventListener() {},
        removeEventListener() {},
        getElementById(id) {
            return buttons.find((b) => b.id === id) || null;
        },
        querySelectorAll(sel) {
            if (String(sel).includes('#extensionsMenu')) return [menu];
            if (sel === '[data-igs-magic-entry="1"]') return [...buttons];
            return [];
        },
        createElement(tag) {
            const attrs = new Map();
            const el = {
                tagName: String(tag).toUpperCase(),
                id: '',
                className: '',
                href: '',
                innerHTML: '',
                parentNode: null,
                classList: {
                    contains: (cls) => String(el.className).split(/\s+/).includes(cls),
                },
                setAttribute: (k, v) => attrs.set(k, String(v)),
                getAttribute: (k) => attrs.get(k) ?? null,
                addEventListener() {},
                removeEventListener() {},
                remove() {
                    const idx = buttons.indexOf(el);
                    if (idx >= 0) buttons.splice(idx, 1);
                },
            };
            return el;
        },
    };
    return { doc, menu, buttons };
}

test('magic-wand-entry MutationObserver 回调不触发 TDZ/ReferenceError，且正确忽略容器并重建菜单入口', () => {
    const { doc, menu, buttons } = createFakeDom();
    let observerCallback = null;
    class FakeMutationObserver {
        constructor(cb) { observerCallback = cb; }
        observe() {}
        disconnect() {}
    }

    const entry = createMagicWandEntry({
        global: { document: doc, MutationObserver: FakeMutationObserver },
        document: doc,
        MutationObserver: FakeMutationObserver,
        retryIntervalMs: false,
        version: '0.41.87',
        open: () => ({ ok: true }),
    });

    const first = entry.attach();
    assert.equal(first.ok, true);
    assert.equal(buttons.length, 1);
    assert.equal(typeof observerCallback, 'function');

    // 模拟被忽略容器（#igs-overlay / #chat）内的 DOM 变更：不能抛 ReferenceError，也不会重复触发重建。
    buttons.length = 0;
    assert.doesNotThrow(() => {
        observerCallback([
            {
                target: {
                    closest: (sel) => String(sel).includes('#chat') ? {} : null,
                },
                addedNodes: [],
                removedNodes: [],
            },
        ]);
    });
    assert.equal(buttons.length, 0);

    // 模拟 #extensionsMenu 内部变更：应触发 ensure() 自动重建入口按钮。
    assert.doesNotThrow(() => {
        observerCallback([
            {
                target: menu,
                addedNodes: [],
                removedNodes: [],
            },
        ]);
    });
    assert.equal(buttons.length, 1);

    entry.destroy();
});
