import test from 'node:test';
import assert from 'node:assert/strict';

import { getCoreReaderStyleText } from '../src/visual/igs-ui/original-reader-source.js';
import {
    DIALOG_THEME_CHOICE_BASE_STYLE_TEXT,
    DIALOG_THEME_CHOICE_STYLE_BY_SKIN,
} from '../src/visual/igs-ui/dialog-theme-choices.js';
import { DIALOG_SKIN_CHOICES } from '../src/visual/igs-ui/dialog-skin-catalog.js';
import { DIALOG_SKIN_DEFAULT } from '../src/visual/igs-ui/classic-dialog-skin.js';

test('option-bubble: core layout prevents vertical flex squashing and narrow-screen clamping', () => {
    const coreStyle = getCoreReaderStyleText();
    assert.match(
        coreStyle,
        /\.igs-option-bubble\{[^}]*flex-shrink:0;/,
        '.igs-option-bubble 必须禁止纵向 flex 压缩，避免带 min-height 的皮肤把多行选项压扁重叠',
    );
    assert.match(
        coreStyle,
        /\.igs-option-row\{[^}]*flex-shrink:0;/,
        '.igs-option-row 必须禁止纵向 flex 压缩',
    );
    assert.match(
        coreStyle,
        /\.igs-option-panel\{[^}]*flex-shrink:0;/,
        '.igs-option-panel 必须禁止纵向 flex 压缩',
    );
    assert.match(
        coreStyle,
        /#igs-option-bubbles\[data-igs-width="text"\]\[data-igs-pos="top-center"\]\{[^}]*width:max-content;/,
        '随文本宽度居中时需 width:max-content，避免 left:50% 把窄屏宽度截成 50%',
    );
    assert.match(
        coreStyle,
        /#igs-overlay:not\(\.igs-toolbar-top\):not\(\.igs-mode-embedded\)\s+#igs-option-bubbles\[data-igs-pos\]\{[^}]*max-height:min\(60%,calc\(/,
        '非顶栏/非内嵌布局需扣掉底部对话框与姓名牌高度上限，防止选项列顶出屏幕',
    );
    assert.match(
        DIALOG_THEME_CHOICE_BASE_STYLE_TEXT,
        /#igs-overlay\[data-igs-dialog-skin\]\s+\.igs-option-bubble\{[^}]*flex-shrink:0;/,
        '皮肤基础选项规则也应明确 flex-shrink:0',
    );
});

test('option-bubble: every themed dialog skin has mobile padding adaptation and never re-enables flex shrinking', () => {
    const themedSkins = DIALOG_SKIN_CHOICES.map(([id]) => id).filter((id) => id !== DIALOG_SKIN_DEFAULT);
    assert.ok(themedSkins.length >= 25, '应覆盖全部内置主题皮肤');

    for (const skin of themedSkins) {
        const css = DIALOG_THEME_CHOICE_STYLE_BY_SKIN[skin];
        assert.equal(typeof css, 'string', `皮肤 ${skin} 缺少选项样式`);
        assert.ok(css.includes('@media (max-width:640px)'), `皮肤 ${skin} 缺少手机端 @media (max-width:640px) 选项适配`);
        assert.doesNotMatch(
            css,
            /\.igs-option-bubble[^{]*\{[^}]*flex-shrink\s*:\s*[1-9]/,
            `皮肤 ${skin} 不能在 .igs-option-bubble 上重新开启 flex-shrink`,
        );
    }
});
