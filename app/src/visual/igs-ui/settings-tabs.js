// 正文解析：标签筛选与正文格式化两张折叠卡（原基础页）。
const PARSE_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="parse">
  <div class="igs-source-filter igs-perf-group">
    <details data-advanced="source-filter"{{advancedFilterOpen}}>
      <summary><b>标签解析</b><span class="igs-perf-brief">{{filterBrief}}</span></summary>
      <div class="igs-perf-group-body">
        <div class="igs-settings-row igs-filter-toggle-row">{{filterToggle}}{{resetBasicSourceFilter}}</div>
        <div class="igs-settings-sub"{{filterHidden}}>
          <div class="igs-source-filter-grid">
            {{textIncludeField}}
            {{textExcludeField}}
            {{imageIncludeField}}
            {{htmlCardField}}
            {{imageCountField}}
          </div>
          <div class="igs-settings-section">{{filterOptionToggles}}</div>
        </div>
      </div>
    </details>
  </div>
  <div class="igs-source-filter igs-perf-group igs-body-format">
    <details data-advanced="body-format"{{advancedBodyFormatOpen}}>
      <summary><b>正文格式化</b><span class="igs-perf-brief">{{regexBrief}}</span></summary>
      <div class="igs-perf-group-body">
    {{regexToggle}}
    <div class="igs-settings-sub"{{regexHidden}}>
      <details class="igs-settings-sub igs-settings-advanced" data-advanced="virtual-regex"{{advancedRegexOpen}}>
        <summary>查找与替换</summary>
        <div class="igs-source-filter-grid">
          {{regexPatternField}}
          {{regexFlagsField}}
          <div class="igs-settings-full">{{regexReplacementField}}</div>
        </div>
        {{regexExtraRules}}
      </details>
      <div class="igs-settings-row">
        <button class="igs-settings-action" data-action="reset-virtual-regex" type="button">恢复默认</button>
        <button class="igs-settings-action" data-action="test-virtual-regex" type="button">测试本楼</button>
      </div>
      <div class="igs-settings-preview" data-result="virtual-regex">{{regexPreview}}</div>
    </div>
      </div>
    </details>
  </div>
</div>
`.trim();

// 备份：导出 / 导入 / 本页诊断，本地缓存。
const BACKUP_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="backup">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">备份</div>
    <div class="igs-settings-row">
      <button class="igs-settings-action" data-action="settings-export-all" type="button">导出配置</button>
      <button class="igs-settings-action" data-action="settings-import-all" type="button">导入配置</button>
      <button class="igs-settings-action" data-action="copy-page-diagnostic" type="button">本页诊断</button>
    </div>
    <div class="igs-source-filter-note">配置不含素材图片和 API Key；导入不覆盖已有素材。</div>
  </div>
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">本地缓存</div>
    <div class="igs-source-filter-grid">{{imageCacheCountField}}</div>
    {{imageCompressionField}}
    <div class="igs-source-filter-note">开启后降低显示占用；下载与编辑仍用原图。</div>
    <div class="igs-settings-row"><button class="igs-settings-action" data-action="purge-asset-cache" type="button" title="清空浏览器里缓存的图片和设置页缩略图，酒馆上的原图不动">清理素材缓存</button></div>
    <div class="igs-link-row"><button class="igs-link-btn" data-action="image-cache-status" type="button">查看占用</button><span aria-hidden="true">·</span><button class="igs-link-btn" data-action="image-records-retry-backup" type="button">重试备份</button><span aria-hidden="true">·</span><button class="igs-link-btn" data-action="image-files-retry-delete" type="button">重试删除</button><span aria-hidden="true">·</span><button class="igs-link-btn" data-action="image-orphans-collect" type="button" title="删除素材库、角色卡、预设与待确认衣装都不再使用的立绘和背景图片">清理无用图片</button></div>
    <div class="igs-source-filter-note">{{imageCacheStatus}}</div>
  </div>
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">朗读缓存</div>
    <div class="igs-source-filter-grid">{{ttsCacheField}}</div>
    <div class="igs-settings-row"><button class="igs-settings-action" data-action="tts-trim-cache" type="button">清理朗读缓存</button></div>
    <div class="igs-source-filter-note">{{ttsCacheStatus}}</div>
  </div>
</div>
`.trim();

const IMAGE_SOURCE_TEMPLATE = `
<div class="igs-settings-grid" data-image-pane="source">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">图像来源</div>
    {{imageSourceField}}
    <div class="igs-settings-sub" data-image-feature="sprite-matte-color">
      {{autoMatteField}}
      {{spriteMatteColorField}}
    </div>
    <div class="igs-settings-sub" data-image-source="nai"{{sourceNaiHidden}}>
      <div class="igs-source-filter-grid">
        {{autoNaiEndpointField}}{{autoNaiKeyField}}
        {{autoNaiModelField}}{{autoNaiEffortField}}
      </div>
      <div class="igs-settings-result" data-result="nai-models">{{autoNaiModelsMessage}}</div>
      {{modelProfileImageRow}}
      <details class="igs-settings-sub igs-settings-advanced" data-advanced="nai"{{advancedNaiOpen}}>
        <summary>高级</summary>
        <div class="igs-source-filter-grid">
          {{autoNaiSizeField}}{{autoNaiTransportField}}
          {{autoNaiStepsField}}{{autoNaiScaleField}}
          {{autoNaiSamplerField}}
        </div>
        {{autoNaiQuotaPanel}}
        <div class="igs-settings-sub">{{autoNaiIntervalFields}}</div>
        <div class="igs-settings-sub">{{autoNaiCloudQueueFields}}</div>
      </details>
    </div>
    <div class="igs-settings-sub" data-image-source="extension"{{sourceExtensionHidden}}>
      <details class="igs-settings-sub igs-settings-advanced" data-advanced="extension"{{advancedExtensionOpen}}>
        <summary>识别与等待</summary>
        <div class="igs-source-filter-grid">{{adapterField}}{{pollIntervalField}}{{pollAttemptsField}}</div>
      </details>
    </div>
    <div class="igs-settings-row"><button class="igs-settings-action" data-action="test-image" type="button">{{imageTestActionLabel}}</button><button class="igs-settings-action" data-action="open-dbgen-settings" type="button"{{sourceDbgenHidden}}>插件设置</button></div>
    <div class="igs-settings-result" data-result="image">{{imageTestHelp}}</div>
  </div>
</div>
`.trim();

const IMAGE_LLM_TEMPLATE = `
<div class="igs-settings-grid" data-image-pane="llm">
  <div class="igs-source-filter" data-image-feature="llm">
    <div class="igs-source-filter-title">备用模型</div>
    <div class="igs-source-filter-note" data-image-feature="llm-warn"{{autoLlmWarnHidden}}>{{autoLlmWarn}}</div>
    <div class="igs-source-filter-grid">
      {{autoLlmSourceField}}{{autoLlmContextField}}
    </div>
    <div class="igs-settings-sub"{{autoLlmApiHidden}}>
      <div class="igs-source-filter-grid">
        {{autoLlmEndpointField}}{{autoLlmKeyField}}
        {{autoLlmModelField}}
      </div>
      {{modelProfileLlmRow}}
      <div class="igs-settings-result" data-result="llm-models">{{autoLlmModelsMessage}}</div>
      <details class="igs-settings-sub igs-settings-advanced" data-advanced="llm-request"{{autoLlmRequestOpen}}>
        <summary><b>请求参数</b></summary>
        <div class="igs-settings-full">{{autoLlmIncludeHeadersField}}</div>
        <div class="igs-settings-full">{{autoLlmIncludeBodyField}}</div>
        <div class="igs-settings-full">{{autoLlmExcludeBodyField}}</div>
      </details>
    </div>
    <details class="igs-settings-sub igs-settings-advanced" data-advanced="llm-prompts"{{autoLlmPromptsOpen}}>
      <summary><b>附加词</b></summary>
      <div class="igs-settings-full">{{autoLlmJailbreakHeadField}}</div>
      <div class="igs-settings-full">{{autoLlmJailbreakTailField}}</div>
    </details>
  </div>
  <div class="igs-source-filter" data-image-feature="scene-map-scribe">
    <div class="igs-source-filter-title">近景地图实时测绘</div>
    <div class="igs-source-filter-note">可选开启「测绘书记」副模型解析剧情空间、门窗陈设与站位生成手绘水彩近景平面图（平面布局独立存于本地，不注入世界书提示词）。{{sceneMapCredit}}</div>
    <div class="igs-source-filter-grid">
      {{sceneMapDefaultViewField}}{{sceneMapModeField}}
      {{sceneMapRouteField}}
    </div>
    <div class="igs-settings-sub"{{sceneMapProfileHidden}}>
      <div class="igs-source-filter-grid">{{sceneMapProfileField}}</div>
    </div>
    <div class="igs-settings-section">{{sceneMapAutoAddField}}</div>
  </div>
</div>
`.trim();

const IMAGE_PROMPT_TEMPLATE = `
<div class="igs-settings-grid" data-image-pane="img-prompt">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">生图提示词</div>
    <div class="igs-source-filter-note" data-image-feature="llm-warn"{{autoLlmWarnHidden}}>{{autoLlmWarn}}</div>
    <div class="igs-settings-sub" data-image-feature="external-sprite-dna"{{sourceExternalHidden}}>
      {{externalSpriteDnaField}}
    </div>
  </div>
  {{imagePromptPanel}}
  {{worldInfoFilterPanel}}
</div>
`.trim();

const IMAGE_LOGS_TEMPLATE = `
<div class="igs-settings-grid" data-image-pane="logs">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">生图日志</div>
    <div class="igs-source-filter-note">出图失败时在这里看原因。</div>
    <div class="igs-settings-row">
      <button class="igs-settings-action" data-action="image-log-refresh" type="button">刷新</button>
      <button class="igs-settings-action" data-action="image-log-copy" type="button">复制</button>
      <button class="igs-settings-action" data-action="image-log-clear" type="button">清空</button>
    </div>
    <div class="igs-settings-result" data-result="image-log">{{imageLogStatus}}</div>
    <div class="igs-image-log-list" data-image-log-list>{{imageLogList}}</div>
    <details class="igs-settings-sub igs-settings-advanced" data-advanced="image-log-retain"{{advancedImageLogOpen}}>
      <summary>自动清理</summary>
      <div class="igs-source-filter-grid">{{imageLogRetainDaysField}}{{imageLogMaxEntriesField}}</div>
    </details>
  </div>
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">备用模型日志</div>
    <div class="igs-source-filter-note">记录每次发给备用模型的请求：用途、模型、耗时、重试和结果，不含 API Key。清理规则与生图日志相同。</div>
    <div class="igs-settings-row">
      <button class="igs-settings-action" data-action="llm-log-refresh" type="button">刷新</button>
      <button class="igs-settings-action" data-action="llm-log-copy" type="button">复制</button>
      <button class="igs-settings-action" data-action="llm-log-clear" type="button">清空</button>
    </div>
    <div class="igs-settings-result" data-result="llm-log">{{llmLogStatus}}</div>
    <div class="igs-image-log-list" data-llm-log-list>{{llmLogList}}</div>
  </div>
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">提示词捕获</div>
    <div class="igs-source-filter-note">记录每次发给 NAI 的完整请求，保留最近 8 条；数据库生图由插件发送，不在此记录。</div>
    <div class="igs-settings-row">
      <button class="igs-settings-action" data-action="image-prompt-capture-copy-last" type="button">复制最近一条</button>
      <button class="igs-settings-action" data-action="image-prompt-capture-copy-all" type="button">复制全部</button>
      <button class="igs-settings-action" data-action="image-prompt-capture-clear" type="button">清空</button>
    </div>
    <div class="igs-settings-result" data-result="image-prompt-capture">{{imagePromptCaptureStatus}}</div>
    <div class="igs-prompt-capture-list" data-image-prompt-capture-list>{{imagePromptCaptureList}}</div>
  </div>
</div>
`.trim();

const IMAGE_CG_TEMPLATE = `
<div class="igs-settings-grid" data-image-pane="cg">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">CG 库</div>
    <div class="igs-source-filter-note">已生成的 CG，点击图片查看大图。</div>
    <div class="igs-cg-actions">
      <div class="igs-cg-actions-row"><span class="igs-cg-actions-label">查看</span>
        <button class="igs-settings-action" data-action="image-cg-refresh" type="button">刷新</button>
        <button class="igs-settings-action" data-action="image-cg-order" type="button" aria-pressed="{{imageCgOldestFirst}}" title="倒序：切换最新在前 / 最早在前">{{imageCgOrderLabel}}</button>
        <button class="igs-settings-action" data-action="open-cg-gallery" type="button">打开 CG 图鉴</button>
        <button class="igs-settings-action" data-action="image-cache-clear" type="button">清理缓存</button>
      </div>
      <div class="igs-cg-actions-row"><span class="igs-cg-actions-label">删除</span>
        <button class="igs-settings-action" data-action="image-cg-select-all" type="button">全选</button>
        <button class="igs-settings-action" data-action="image-cg-delete-selected" type="button">删除选中</button>
        <button class="igs-settings-action is-danger" data-action="image-cg-delete-all" type="button">全部删除</button>
      </div>
      <div class="igs-cg-actions-row"><span class="igs-cg-actions-label">下载</span>
        <button class="igs-settings-action" data-action="image-cg-download-selected" type="button">下载选中</button>
        <button class="igs-settings-action" data-action="image-cg-download-all" type="button">打包全部</button>
      </div>
    </div>
    <div class="igs-settings-result" data-result="image-cg">{{imageCgStatus}}</div>
    <div class="igs-image-cg-grid" data-image-cg-list>{{imageCgList}}</div>
  </div>
</div>
`.trim();

// 生图内容按类别分卡片（角色 / 表情差分 / Q 版 / 场景与物品 / CG / NSFW），开关、模型、画师串都在卡片里，见 settings-prompt-kinds.js。
const IMAGE_AUTO_TEMPLATE = `
<div class="igs-settings-grid" data-image-pane="auto">
  {{imageContentNote}}
  <div class="igs-source-filter-note" data-image-feature="llm-warn"{{autoLlmWarnHidden}}>{{autoLlmWarn}}</div>
  {{promptKindsPanel}}
</div>
`.trim();

const READER_DIALOG_TEMPLATE = `
<div class="igs-settings-grid" data-reader-pane="dialog">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">风格{{resetReaderDialogStyle}}</div>
    {{dialogSkinField}}
    {{gradientVeilFields}}
    {{magicHouseField}}
    <div class="igs-settings-row igs-switch-stack igs-dialog-style-options">{{statusLineToggle}}</div>
    <div class="igs-source-filter-grid">{{titleScreenStyleField}}{{resumePromptField}}</div>
  </div>
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">尺寸{{resetReaderDialogSize}}</div>
    <div class="igs-source-filter-grid">
      {{dialogWidthField}}
      {{classicDialogWidthPercentField}}
      {{skinDialogScaleField}}
      {{dialogHeightField}}
      {{dialogAutoHeightField}}
      {{inputScaleField}}
    </div>
  </div>
  <div class="igs-source-filter igs-perf-group">
    <details data-advanced="dialog-glass"{{advancedDialogGlassOpen}}>
      <summary><b>面板透明度</b><span class="igs-perf-brief">{{glassScopeNote}}</span></summary>
      <div class="igs-perf-group-body">
    <div class="igs-source-filter-grid">
      {{glassOpacityField}}
      {{dialogBgOpacityField}}
      {{dialogBgField}}
    </div>
    <div class="igs-settings-row">{{backdropFilterToggle}}{{resetReaderDialogBackground}}</div>
      </div>
    </details>
  </div>
</div>
`.trim();

const READER_TEXT_TEMPLATE = `
<div class="igs-settings-grid" data-reader-pane="text">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">排版{{resetReaderTextLayout}}</div>
    <div class="igs-source-filter-grid">
      {{fontSizeField}}
      {{dialogFontWeightField}}
    </div>
    <div class="igs-settings-row">{{dialogTextEffectToggle}}</div>
    {{dialogTextEffectOptions}}
  </div>
  <div class="igs-source-filter igs-text-style">
    <div class="igs-source-filter-title">文字样式{{resetReaderTextStyle}}</div>
    <div class="igs-source-filter-note"{{themeNoteHidden}}>开启「角色」页的场景素材模式后可自定义</div>
    <div class="igs-settings-group igs-text-style-line"{{themeHidden}}><div class="igs-settings-subhead">角色名</div><div class="igs-settings-row">{{nameFontField}}{{nameColorField}}</div></div>
    <div class="igs-settings-group igs-text-style-line"{{themeHidden}}><div class="igs-settings-subhead">台词</div><div class="igs-settings-row">{{textFontField}}{{textColorField}}</div></div>
    <div class="igs-settings-group igs-text-style-line"{{themeHidden}}><div class="igs-settings-subhead">旁白</div><div class="igs-settings-row">{{narrationFontField}}{{narrationColorField}}</div></div>
    <div class="igs-settings-group igs-text-style-line"{{themeHidden}}><div class="igs-settings-subhead">心里话</div><div class="igs-settings-row">{{thoughtFontField}}{{thoughtColorField}}</div></div>
    <div class="igs-settings-group igs-text-style-line"{{dividerHidden}}><div class="igs-settings-subhead">分隔线</div><div class="igs-settings-row">{{dividerField}}{{dividerColorField}}</div></div>
    <div class="igs-settings-group igs-text-style-line"{{themeHidden}}><div class="igs-settings-subhead">上传字体</div>{{customFontManager}}</div>
    <div class="igs-settings-group igs-text-style-line igs-system-role"{{themeHidden}}><div class="igs-settings-subhead">系统消息</div>{{systemRoleFields}}</div>
    {{systemRoleAdvanced}}
  </div>
</div>
`.trim();

const READER_PERFORMANCE_TEMPLATE = `
<div class="igs-settings-grid" data-reader-pane="performance">{{performanceSections}}</div>
`.trim();

// 「界面」分类拆四个子页：阅读器 / 背景状态 / 选项 / 工具栏；每页都保留 data-reader-pane="interface"，引导和测试按它找。
const READER_UI_READER_TEMPLATE = `
<div class="igs-settings-grid" data-reader-pane="interface" data-ui-sub="reader">
  {{openModeField}}
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">阅读器</div>
    <div class="igs-settings-row">{{settingsToggles}}</div>
  </div>
  {{hiddenModeField}}
  {{shortcutsField}}
</div>
`.trim();

const READER_UI_BG_TEMPLATE = `
<div class="igs-settings-grid" data-reader-pane="interface" data-ui-sub="bg">
  <div class="igs-source-filter"><div class="igs-source-filter-title">背景图{{resetReaderInterfaceBackground}}</div><div class="igs-source-filter-grid">{{imgModeField}}{{imgBrightnessField}}</div></div>
  <div class="igs-source-filter"><div class="igs-source-filter-title">状态栏{{resetReaderInterfaceStatusHud}}</div>{{statusHudSection}}</div>
</div>
`.trim();

const READER_UI_OPTION_TEMPLATE = `
<div class="igs-settings-grid" data-reader-pane="interface" data-ui-sub="option">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">选项气泡{{resetReaderInterfaceOptionBubble}}</div>
    {{optionBubbleToggle}}
    <div class="igs-settings-sub"{{optionBubbleHidden}}>
      {{optionFontSizeField}}
      {{optionBubbleWidthToggle}}
      {{optionBubblePositionField}}
      {{optionBubbleActionField}}
      {{optionSourcesField}}
    </div>
  </div>
</div>
`.trim();

const READER_UI_BAR_TEMPLATE = `
<div class="igs-settings-grid" data-reader-pane="interface" data-ui-sub="bar">
  <div class="igs-source-filter"><div class="igs-source-filter-title">工具栏{{resetReaderInterfaceToolbar}}</div><div class="igs-source-filter-grid">{{toolbarScaleField}}{{toolbarDockField}}{{inputPlacementField}}{{toolbarSplitField}}{{toolbarPlateField}}{{dialogBarAlignField}}</div>{{pinnedButtonsField}}<div class="igs-source-filter-grid">{{toolbarColorField}}{{dialogBarColorField}}</div></div>
</div>
`.trim();

// 角色、场景两个分类的所有页面顶部共用的头部：素材模式开关和当前角色卡；开关关闭时内容整块隐藏。
const SCENE_HEAD_TEMPLATE = `
<div class="igs-scene-settings">
  <div class="igs-settings-row">{{sceneToggle}}</div>
  <div class="igs-scene-settings-content"{{sceneHidden}}>
    {{assetScopeBar}}
    <div class="igs-scene-settings-subpane">{{scenePane}}</div>
  </div>
</div>
`.trim();

// 写法规则：发给聊天模型的格式规则，可关掉自动注入改由酒馆预设提供。
const RULES_TEMPLATE = `
<div class="igs-settings-grid" data-scene-settings-pane="rules">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">AI 格式规则<span class="igs-outfit-muted">{{promptRuleTag}}</span></div>
    {{promptRuleToggle}}
    <details class="igs-settings-sub igs-settings-advanced" data-advanced="prompt-rule-edit"{{advancedPromptRuleOpen}}>
      <summary>规则内容与注入位置</summary>
      {{promptRuleHint}}
      {{promptRuleField}}
      <div class="igs-settings-row">
        <button class="igs-settings-action" data-action="reset-prompt-rule" type="button">恢复默认</button>
        <button class="igs-settings-action" data-action="save-prompt-rule" type="button">保存</button>
        <button class="igs-settings-action" data-action="copy-prompt-rule" type="button" title="复制到酒馆预设">复制预设</button>
      </div>
      <div class="igs-settings-result" data-result="prompt-rule">{{promptRuleStatus}}</div>
      {{promptRuleOutfitHint}}
      {{promptPlacementField}}
    </details>
    {{promptAdvanced}}
  </div>
</div>
`.trim();

// 衣柜与情绪：只在生图时用的衣柜提示词，和聊天、生图共用的情绪组。
const WARDROBE_TEMPLATE = `
<div class="igs-settings-grid" data-scene-settings-pane="wardrobe">
  <div class="igs-source-filter" data-wardrobe-section>
    <div class="igs-source-filter-title">衣柜提示词<span class="igs-outfit-muted">生图用</span>{{wardrobeSelectToggle}}<button class="igs-btn-mgr-icon igs-title-add" data-action="wardrobe-add" type="button" title="添加一条衣柜提示词" aria-label="添加一条衣柜提示词">+</button></div>
    <div class="igs-source-filter-note">生成服装立绘时使用的服装描述；未指定时使用同名的那一条。</div>
    {{wardrobeSection}}
  </div>
  <div class="igs-source-filter" data-mood-section>
    <div class="igs-source-filter-title">情绪组<span class="igs-outfit-muted">聊天与生图共用</span></div>
    <div class="igs-source-filter-note">情绪词按组匹配立绘，缺图时依次使用相近表情和默认立绘。</div>
    {{moodSection}}
  </div>
</div>
`.trim();

// 预置CG：作者预置的、正文触发的 CG；在 CG库 页底部的折叠「高级：正文触发的预置CG」里。
const EVENTCG_TEMPLATE = `
<div class="igs-settings-grid" data-scene-settings-pane="eventcg">
  <div class="igs-source-filter" data-event-cg-section>
    <div class="igs-source-filter-title">预置 CG<button class="igs-btn-mgr-icon igs-title-add" data-action="event-cg-add" type="button" title="添加一张预置 CG" aria-label="添加一张预置 CG">+</button></div>
    <div class="igs-source-filter-note">正文出现触发词或 [igs-cg:名字] 时显示对应图片，命中的楼层不再生成过场 CG。</div>
    {{eventCgSection}}
  </div>
</div>
`.trim();

export { RULES_TEMPLATE, WARDROBE_TEMPLATE, EVENTCG_TEMPLATE, SCENE_HEAD_TEMPLATE, PARSE_TEMPLATE, BACKUP_TEMPLATE };

// 战斗：最上面三选一决定战斗方式；各方式的设置只在选中时显示。
const COMBAT_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="combat">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">战斗</div>
    <div class="igs-settings-row">{{battleModeField}}</div>
    <div class="igs-source-filter-note"{{battleOffNoteHidden}}>战斗不触发演出与面板。</div>
    <div class="igs-source-filter-note"{{battleCardHidden}}>需要已安装酒馆数据库插件并在「API配置 › 备用模型」配置好备用模型，开启后数值系统随之启用。</div>
    <div class="igs-source-filter-grid"{{battleCardHidden}}>{{combatFields}}</div>
  </div>
  <div class="igs-settings-sub igs-settings-full"{{battleStoryHidden}}>
    <div class="igs-source-filter">
      <div class="igs-settings-section">{{battleStoryFields}}</div>
      <div class="igs-source-filter-note">数值系统开启时，由数值系统速算胜负与伤势。</div>
    </div>
  </div>
  <div class="igs-source-filter"{{battleCardHidden}}>
    <div class="igs-source-filter-title">节奏</div>
    <div class="igs-source-filter-grid">{{combatPaceFields}}</div>
  </div>
  <div class="igs-source-filter"{{battleCardHidden}}>
    <div class="igs-source-filter-title">规则</div>
    <div class="igs-source-filter-grid">{{combatRuleFields}}</div>
    {{combatRuleSwitches}}
  </div>
  <div class="igs-source-filter"{{battleCardHidden}}>
    <div class="igs-source-filter-title">亲密对决</div>
    {{combatIntimateSwitches}}
    <div class="igs-source-filter-grid">{{combatIntimateFields}}</div>
    <div class="igs-source-filter-note">需同时开启 NSFW。对决期间对方使用动情表情。</div>
  </div>
  <div class="igs-source-filter"{{battleCardHidden}}>
    <div class="igs-source-filter-title">台词与敌人</div>
    <div class="igs-source-filter-grid">{{combatLineSwitches}}</div>
    {{combatAtlasField}}
    {{combatEnemySpritesField}}
    <details class="igs-settings-sub igs-settings-advanced" data-advanced="combat-more"{{combatMoreOpen}}>
      <summary>高级</summary>
      {{combatRulePromptField}}
    </details>
  </div>
</div>
`.trim();

// 数值系统分三个子页：我的角色（总开关 + 主角）、其他角色、设置。总开关关闭时各页内容整块隐藏。
const STATS_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="stats">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">数值系统</div>
    <div class="igs-settings-row">{{statsToggle}}</div>
  </div>
  <div class="igs-settings-sub igs-settings-full"{{statsHidden}}>
    <div class="igs-source-filter igs-stats-hero-section">
      <div class="igs-source-filter-title">我的角色</div>
      <div class="igs-source-filter-note" data-result="stats-chat"{{statsChatNoteHidden}}>{{statsChatNote}}</div>
      <div class="igs-settings-row"{{statsStartHidden}}>
        <button class="igs-settings-action" data-action="stats-chat-enable" type="button">快速开始</button>
        <button class="igs-settings-action" data-action="stats-build-mode:manual" type="button">自己建卡</button>
      </div>
      <div class="igs-settings-row"{{statsBlockedDiagHidden}}>
        <button class="igs-settings-action" data-action="stats-storage-report" type="button">复制数值诊断</button>
      </div>
      <div{{statsMainBuildHidden}}>{{statsMainBuildFields}}</div>
      <div class="igs-settings-section"{{statsHeroHidden}}>
        {{statsHeroCard}}
        {{statsHeroTail}}
        {{statsHeroMore}}
        {{statsHeroActions}}
      </div>
    </div>
  </div>
</div>
`.trim();

const STATS_NPC_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="stats-npc">
  <div class="igs-source-filter-note"{{statsOffNoteHidden}}>未启用数值系统，可在「我的角色」页开启。</div>
  <div class="igs-settings-sub igs-settings-full"{{statsHidden}}>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">其他角色（本聊天）</div>
      {{statsPeopleFields}}
    </div>
  </div>
</div>
`.trim();


const STATS_CODEX_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="stats-codex">
  <div class="igs-source-filter-note"{{statsOffNoteHidden}}>未启用数值系统，可在「我的角色」页开启。</div>
  <div class="igs-settings-sub igs-settings-full"{{statsHidden}}>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">特质图鉴</div>
      {{statsCodexFields}}
    </div>
  </div>
</div>
`.trim();

const STATS_SET_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="stats-set">
  <div class="igs-source-filter-note"{{statsOffNoteHidden}}>未启用数值系统，可在「我的角色」页开启。</div>
  <div class="igs-settings-sub igs-settings-full"{{statsHidden}}>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">玩法</div>
      <div class="igs-source-filter-grid">{{diceFeelField}}{{storyCheckField}}</div>
      <div class="igs-settings-section">{{autoSkillField}}{{optionChanceField}}{{checkFxField}}{{intimacyField}}{{heroFeelingsField}}{{heroNotePromptField}}</div>
      <div class="igs-source-filter-grid">{{favorModeField}}{{intimateCostField}}</div>
      <div class="igs-source-filter-grid">{{healModeField}}{{worldviewField}}</div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">状态栏</div>
      <div class="igs-source-filter-note">主角区显示</div>
      <div class="igs-settings-section">{{barsFields}}</div>
      <div class="igs-source-filter-grid">{{hudLabelField}}</div>
      <div class="igs-settings-section">{{npcBarsField}}{{hudFameField}}</div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">登记与补全</div>
      <div class="igs-source-filter-grid">{{registerField}}{{backfillField}}{{sheetGenField}}{{traitReviewField}}</div>
      <div class="igs-source-filter-note">以下操作作用于本聊天全部角色，由备用模型生成；请先在「API配置 › 备用模型」配置好备用模型。</div>
      <div class="igs-stats-hero-actions">
        <button class="igs-settings-action" data-action="stats-op:relation-import" type="button">导入表格角色</button>
        <button class="igs-settings-action" data-action="stats-op:relation-fill" type="button">补全初始关系</button>
        <button class="igs-settings-action" data-action="stats-op:fill-all" type="button">补全角色数值</button>
        <button class="igs-settings-action" data-action="stats-op:trait-fill" type="button">补全角色特质</button>
      </div>
    </div>
    <details class="igs-settings-sub igs-settings-advanced" data-advanced="stats-more"{{statsMoreOpen}}>
      <summary>高级</summary>
      <div class="igs-source-filter-note">骰子手感中，百分骰对应 CoC 第七版，二十面骰对应 D&D 第五版；切换后从下一次检定起生效，已有数值按新规则换算显示，存档不变。</div>
      <div class="igs-source-filter">
        <div class="igs-source-filter-title">同步到数据库表格</div>
        <div class="igs-settings-section">{{pushField}}</div>
        {{statsMappingFields}}
        <div class="igs-stats-template-actions">
          <button class="igs-settings-action" data-action="stats-template-apply-chat" type="button">用于本聊天</button>
          <button class="igs-settings-action" data-action="stats-template-download" type="button">下载模板到本地</button>
          <button class="igs-settings-action" data-action="stats-table-migrate" type="button">更新数据表格式</button>
        </div>
      </div>
      <div class="igs-source-filter">
        <div class="igs-source-filter-title">状态栏日期与时间</div>
        <div class="igs-source-filter-grid">{{dateRegexField}}{{timeRegexField}}</div>
      </div>
      <div class="igs-source-filter">{{statsPromptFields}}</div>
      <div class="igs-source-filter"{{statsBuildAdvancedHidden}}>
        <div class="igs-source-filter-title">建档方式</div>
        {{statsBuildModeField}}{{statsBuildFields}}
      </div>
      <div class="igs-source-filter">
        <div class="igs-source-filter-title">存档与记录</div>
        {{statsArchiveFields}}
      </div>
    </details>
  </div>
</div>
`.trim();

// 随身系统（Origin 系统移植）：总开关在最上；关闭时下方整块隐藏，只留一行说明。署名在页面底部。
const ORIGIN_TEMPLATE = `
<div class="igs-settings-grid" data-settings-pane="origin">
  <div class="igs-source-filter">
    <div class="igs-source-filter-title">随身系统</div>
    <div class="igs-settings-row">{{originToggle}}</div>
    <div class="igs-source-filter-note"{{originOffNoteHidden}}>开启后，阅读器左上角出现随身系统入口，系统会在剧情中派发任务、结算积分，并提供背包、商城、抽奖与成就。</div>
  </div>
  <div class="igs-settings-sub igs-settings-full"{{originHidden}}>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">本聊天</div>
      <div class="igs-source-filter-note" data-result="origin-chat">{{originChatNote}}</div>
      <div class="igs-settings-row"{{originWorldHidden}}><span class="igs-origin-world">当前世界：{{originWorldText}}</span><button class="igs-settings-action" data-action="origin-op:world" type="button">修改</button></div>
      <div class="igs-settings-row">
        <button class="igs-settings-action" data-action="origin-chat-resume" type="button"{{originResumeHidden}}>恢复本聊天</button>
        <button class="igs-settings-action" data-action="origin-chat-pause" type="button"{{originPauseHidden}}>暂停本聊天</button>
      </div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">任务</div>
      <div class="igs-source-filter-grid">{{originFreqField}}{{originTaskSourceField}}</div>
      <div class="igs-source-filter-grid">{{originLimitMinField}}{{originLimitMaxField}}</div>
      <div class="igs-settings-section">{{originBlockField}}{{originPunishField}}{{originAchieveField}}</div>
      <div class="igs-source-filter-grid">{{originRewardPrefField}}{{originPenaltyPrefField}}</div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">商城与抽奖</div>
      <div class="igs-source-filter-grid">{{originShopRefreshField}}{{originGachaRefreshField}}{{originDrawCostField}}</div>
      <div class="igs-source-filter-note">更新间隔以回合计，0 表示不自动更新。</div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">模块</div>
      <div class="igs-settings-section">{{originModFields}}</div>
      <div class="igs-source-filter-note">关闭的模块不显示页签，也不写入提示词。</div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">系统人格</div>
      <div class="igs-source-filter-grid">{{originSysNameField}}{{originPersonalityField}}{{originFourthWallField}}</div>
      <div class="igs-settings-full">{{originPersonaTextField}}</div>
      <div class="igs-source-filter-grid">{{originBindToField}}{{originRpChatField}}</div>
      <div class="igs-source-filter-grid">{{originEconStyleField}}</div>
      <div class="igs-settings-full">{{originEconTextField}}</div>
      <div class="igs-settings-section">{{originChatToStoryField}}</div>
      <div class="igs-source-filter-note">绑定对象填「宿主」时系统为主角派发任务；填角色名时系统归该角色，主角旁观，对话页改为角色与系统的私聊。</div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">模型</div>
      <div class="igs-source-filter-grid">{{originRouteField}}<div class="igs-settings-sub"{{originModelHidden}}>{{originModelField}}</div></div>
      <div class="igs-source-filter-note">{{originRouteNote}}</div>
    </div>
    <div class="igs-source-filter">
      <div class="igs-source-filter-title">存档</div>
      <div class="igs-source-filter-grid">{{originKeepFloorsField}}</div>
      <div class="igs-source-filter-note">逐楼存档只保留最近若干个回复楼，更早的楼合并为一份初始存档点；存档点之前的楼切换回复、编辑或重算都不再影响系统数值。</div>
      <div class="igs-settings-row">
        <button class="igs-settings-action" data-action="origin-op:recalc" type="button">按全部楼层重算</button>
        <button class="igs-settings-action" data-action="origin-op:retry" type="button"{{originRetryHidden}}>重试保存</button>
        <button class="igs-settings-action" data-action="origin-op:retry-read" type="button"{{originReadRetryHidden}}>重试读取</button>
        <button class="igs-settings-action" data-action="origin-op:reset" type="button">清空本聊天存档</button>
        <button class="igs-settings-action" data-action="origin-op:import" type="button"{{originLegacyHidden}}>导入原版存档</button>
      </div>
      <div class="igs-source-filter-note">重算按当前规则从初始存档点之后（未合并时从第一楼）起重新结算；清空后任务、积分、属性与记录都会移除。</div>
    </div>
  </div>
  <div class="igs-origin-credit">{{originCredit}}</div>
</div>
`.trim();

const PAGE_TEMPLATES = Object.freeze({
    origin: ORIGIN_TEMPLATE,
    style: READER_DIALOG_TEMPLATE,
    text: READER_TEXT_TEMPLATE,
    'ui-reader': READER_UI_READER_TEMPLATE,
    'ui-bg': READER_UI_BG_TEMPLATE,
    'ui-option': READER_UI_OPTION_TEMPLATE,
    'ui-bar': READER_UI_BAR_TEMPLATE,
    'perf-text': READER_PERFORMANCE_TEMPLATE,
    'perf-stage': READER_PERFORMANCE_TEMPLATE,
    'perf-story': READER_PERFORMANCE_TEMPLATE,
    'perf-special': READER_PERFORMANCE_TEMPLATE,
    'perf-rhythm': READER_PERFORMANCE_TEMPLATE,
    sound: READER_PERFORMANCE_TEMPLATE,
    wardrobe: WARDROBE_TEMPLATE,
    cglib: IMAGE_CG_TEMPLATE,
    source: IMAGE_SOURCE_TEMPLATE,
    kinds: IMAGE_AUTO_TEMPLATE,
    llm: IMAGE_LLM_TEMPLATE,
    'img-prompt': IMAGE_PROMPT_TEMPLATE,
    rules: RULES_TEMPLATE,
    parse: PARSE_TEMPLATE,
    stats: STATS_TEMPLATE,
    'stats-npc': STATS_NPC_TEMPLATE,
    'stats-set': STATS_SET_TEMPLATE,
    'stats-codex': STATS_CODEX_TEMPLATE,
    combat: COMBAT_TEMPLATE,
    data: BACKUP_TEMPLATE,
    logs: IMAGE_LOGS_TEMPLATE,
});

// 页面模板（chars / scenes / review 的内容是列表，在渲染器里直接生成，没有模板；dash 同理）。
export function getPageTemplate(page) {
    return PAGE_TEMPLATES[String(page || '').trim()] || '';
}
