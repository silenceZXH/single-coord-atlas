# 《单身坐标图鉴》抖音小游戏（Microgame）完整适配执行方案

> **给执行 AI（Claude Code / Codex / Cursor / Gemini 等）的顶层指令**
> 本文档是《单身坐标图鉴》从已跑通的 B 站 Toy Web 版向**抖音小游戏（`microgame`）**迁移的**唯一完整工程规格书**。
> 请严格按本文档的目录结构、接口签名、Canvas 视觉参数、宿主 API 边界与验收标准逐步执行，**禁止破坏现有 `core/` 与 `apps/web-toy/` 的构建与自测**（执行前后 `npm run verify` 与 `npm run build` 必须保持 100% 通过）。

---

## 一、项目现状与核心约束

### 1.1 仓库基准路径与现有资产

项目根目录：`/Users/aaron/work/code/single-coord-atlas`

当前已落地的模块清册（**严禁回归破坏**）：

| 路径 | 当前职责 | 抖音迁移处理策略 |
| :--- | :--- | :--- |
| `core/types.ts` | 四象限、20 标签、9 题库、计分结果类型定义 | **原样复用**（零 DOM 依赖） |
| `core/constants.ts` | 标题、副标题、统一合规免责声明常量 | **原样复用**（全流程严守合规文案红线） |
| `core/data/quadrants.ts` | Q1–Q4 四象限区间与配色方案 | **原样复用** |
| `core/data/tags.ts` | `#01`–`#20` 原创单身状态标签、坐标与金句 | **原样复用** |
| `core/data/questions.ts` | 9 道双轴单选题与权重配置 | **原样复用** |
| `core/engine/scoring.ts` | 双轴计分、象限判定、标签决选引擎 | **原样复用** |
| `core/engine/verify.ts` | $4^9 = 262,144$ 种组合全量可达性自测脚本 | **原样保留**，作为回归门禁 |
| `core/render/poster.ts` | 纯 Canvas 2D `1080×1560` 结果海报绘制 | **轻量解耦重构**：拆出与 `HTMLCanvasElement` 解耦的 `drawResultPoster()`，保持 Web 端 `renderResultPoster()` 向后兼容 |
| `adapter/platform.ts` | 跨平台能力接口定义 | **扩展完善**（兼容离屏 Canvas 导出与激励广告降级） |
| `adapter/douyin-minigame/index.ts` | 抖音小游戏适配壳（当前为占位实现） | **全面重写为生产级实现** |
| `apps/web-toy/` | B 站 Toy 纯前端 Web 版（DOM + SVG 实现） | **保持不动**，作为视觉与交互的 1:1 基准参照 |

### 1.2 抖音小游戏运行时本质差异（最高优先级铁律）

**抖音小游戏（`game.json` + `game.js`）不是 WebView 小程序！**
小游戏运行在字节跳动自研 JSVM + OpenGL Canvas 桥接环境中：
1. **不存在任何 DOM / BOM 节点树**：没有 `document`、`HTMLElement`、`SVGElement`、CSS 样式表、`window.scrollTo` 或 `<img src>` 标签。任何访问 `document.getElementById` 或 `document.createElement('div')` 的代码都会在启动瞬间崩溃白屏。
2. **唯一渲染出口是主屏 Canvas**：首次调用 `tt.createCanvas()` 返回**主屏上屏 Canvas**；第二次及后续调用 `tt.createCanvas()` 返回**离屏 Canvas**（用于绘制 `1080×1560` 高清海报及离屏缓存）。
3. **模块加载规范为 CommonJS / 单文件 Bundle**：入口 `game.js` 不支持浏览器原生 ES Module 分块异步加载或 `import.meta.url`，构建产物必须打包为**零外部依赖的单文件 IIFE 或 CommonJS `game.js`**。
4. **相册保存不支持 DataURL**：`tt.saveImageToPhotosAlbum({ filePath })` **不接受** `data:image/png;base64,...` 字符串，必须使用离屏 Canvas 的 `canvas.toTempFilePath(...)`（或 `tt.getFileSystemManager().writeFileSync`）生成 `ttfile://temp/xxx.png` 本地临时文件路径。

---

## 二、目标工程目录架构

执行完成后，仓库应新增/更新以下目录结构：

```text
single-coord-atlas/
├── core/
│   └── render/
│       └── poster.ts                    # [修改] 抽离 drawResultPoster(canvas, result, options)
├── adapter/
│   ├── platform.ts                      # [修改] 增加 Canvas 海报导出可选参数与广告状态返回
│   └── douyin-minigame/
│       ├── types.d.ts                   # [新增] 完整的抖音小游戏 tt.* 全局类型声明
│       ├── config.ts                    # [新增] AppID、激励视频 adUnitId、无广告兜底开关配置
│       └── index.ts                     # [重写] 单例激励广告、相册权限引导、原生分享、安全区计算
├── apps/
│   ├── web-toy/                         # [保持不变] B 站 Toy 版
│   └── douyin-minigame/                 # [新增] 抖音小游戏端完整工程源码
│       ├── public/                      # 构建时原样复制到 dist/douyin-minigame/
│       │   ├── game.json                # 抖音小游戏运行配置（竖屏 portrait）
│       │   ├── project.config.json      # 抖音开发者工具项目配置
│       │   └── assets/
│       │       └── share-cover.png      # 默认分享转发图（裁剪自 assets/poster.png，5:4 比例）
│       ├── preview.html                 # [新增] 浏览器本地调试壳（注入 tt.* Mock，便于脱离 IDE 快速自测）
│       └── src/
│           ├── game.ts                  # 小游戏启动入口（初始化主屏 Canvas、事件监听、渲染循环、自动化探针）
│           ├── state.ts                 # 状态机（intro / quiz / result + atlasModal / posterModal + 滚动与动效状态）
│           ├── input.ts                 # 触摸命中检测（HitRegion 栈）、滑动滚动（惯性/阻尼）与点击消抖
│           ├── theme.ts                 # 糖果波普手账风视觉常量（字号、描边、圆角、阴影、四色选项）
│           └── ui/
│               ├── primitives.ts        # 基础绘图原语（方格渐变背景、双描边艺术字、双层硬阴影白卡、立体胶囊按钮、多行折行文本）
│               ├── coord-map.ts         # 四象限坐标图 Canvas 2D 绘制（支持静态展示与 20 态交互点选命中返回）
│               ├── screen-intro.ts      # 首页视图绘制与热区注册
│               ├── screen-quiz.ts       # 答题页视图绘制（含斜纹进度条、爱心游标、180ms 切题过渡）
│               ├── screen-result.ts     # 结果页视图绘制（动态象限主题、坐标图、金句框、底部隔离免责栏）
│               ├── modal-atlas.ts       # 20 态完整坐标图谱弹窗绘制（筛选 Tab + 可点击坐标图 + 列表滚动）
│               └── modal-poster.ts      # 高清海报预览弹窗绘制（离屏 Canvas 缩略图预览 + 保存相册按钮）
├── vite.config.ts                       # [保持不变] B 站 Toy 构建配置
├── vite.douyin.config.ts                # [新增] 抖音小游戏单文件 IIFE 构建 + 静态配置拷贝
└── package.json                         # [修改] 新增 build:douyin / dev:douyin / build:all 脚本
```

---

## 三、分模块详细实现规范

### 模块 1：`core/render/poster.ts` 无损跨端改造

**改造目标**：让 `core/render/poster.ts` 彻底摆脱对浏览器 `HTMLCanvasElement` 与 `toDataURL` 的硬绑定，同时保证 `apps/web-toy` 零改动编译通过。

1. **定义跨端最小 Canvas 接口**：
   ```ts
   export interface PosterCanvasLike {
     width: number;
     height: number;
     getContext(contextId: '2d'): CanvasRenderingContext2D | null;
   }

   export interface DrawPosterOptions {
     /** 未解锁激励广告时的可选轻水印，默认不绘制水印 */
     watermarkText?: string;
   }
   ```
2. **拆分绘制与编码导出**：
   - 将现有 `renderResultPoster` 内的全部绘制逻辑迁移到 `export function drawResultPoster(canvas: PosterCanvasLike, result: ScoreResult, options?: DrawPosterOptions): void`。
   - 若传入 `options?.watermarkText`，在白色主卡右下角（免责栏上方）以 `rgba(35, 27, 62, 0.32)`、`22px` 绘制轻提示文字（例如 `"单身坐标图鉴 · 娱乐坐标卡"`）；激励视频解锁无水印版时不传该字段。
   - 保留原签名函数供 `apps/web-toy` 调用：
     ```ts
     export function renderResultPoster(
       canvas: HTMLCanvasElement,
       result: ScoreResult
     ): string {
       drawResultPoster(canvas, result);
       return canvas.toDataURL('image/png');
     }
     ```
   - **字体栈兼容增强**：将 `FONT_STACK` 扩展为：
     `'"PingFang SC", "MiSans", "HarmonyOS Sans SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif'`（覆盖 iOS 与主流 Android 机型的内置黑体，严禁打包未授权第三方 `.ttf` 字体文件）。

---

### 模块 2：抖音小游戏配置与构建管线（`vite.douyin.config.ts`）

#### 2.1 `apps/douyin-minigame/public/game.json`

```json
{
  "deviceOrientation": "portrait",
  "showStatusBar": false,
  "networkTimeout": {
    "request": 10000,
    "connectSocket": 10000,
    "uploadFile": 10000,
    "downloadFile": 10000
  }
}
```

#### 2.2 `apps/douyin-minigame/public/project.config.json`

```json
{
  "miniprogramRoot": "./",
  "projectname": "单身坐标图鉴",
  "description": "单身坐标图鉴 - 20种原创单身状态娱乐标签图鉴",
  "appid": "tt_placeholder_appid",
  "setting": {
    "urlCheck": true,
    "es6": false,
    "postcss": false,
    "minified": true,
    "newFeature": true
  },
  "compileType": "game"
}
```
> 注意：`projectname` 与 `description` 严禁出现“心理测试/性格测评”字样；因 Vite 已将 TypeScript 编译并压缩为 ES2020 单文件 `game.js`，`setting.es6` 设为 `false` 可避免抖音 IDE 二次 Babel 转译冲突。

#### 2.3 `vite.douyin.config.ts` 构建要求

- **入口**：`apps/douyin-minigame/src/game.ts`
- **输出目录**：`dist/douyin-minigame`
- **输出格式**：
  ```ts
  build: {
    outDir: fromRoot('./dist/douyin-minigame'),
    emptyOutDir: true,
    target: 'es2020',
    lib: {
      entry: fromRoot('./apps/douyin-minigame/src/game.ts'),
      name: 'SingleCoordGame',
      formats: ['iife'],
      fileName: () => 'game.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  }
  ```
- **静态文件复制**：`publicDir: fromRoot('./apps/douyin-minigame/public')`，确保构建后 `dist/douyin-minigame/` 根目录下直接包含 `game.js`、`game.json`、`project.config.json`、`assets/share-cover.png`（可用 macOS `sips` 从 `assets/poster.png` 生成 `600×480`、`< 100KB` 的 PNG）。
- **`package.json` 新增脚本**：
  - `"build:douyin": "tsc --noEmit && vite build --config vite.douyin.config.ts"`
  - `"dev:douyin": "vite --config vite.douyin.preview.config.ts"`（启动 `apps/douyin-minigame/preview.html` 供浏览器热更新调试 Canvas UI）
  - `"build:all": "npm run verify && npm run build && npm run build:douyin"`

---

### 模块 3：生产级抖音宿主适配层（`adapter/douyin-minigame/`）

#### 3.1 `adapter/douyin-minigame/config.ts`

```ts
export interface DouyinEnvConfig {
  /** 抖音开放平台小游戏 AppID */
  appId: string;
  /**
   * 激励视频广告位 ID（DAU 达标开通流量主后填入）。
   * 为空字符串 '' 时，自动走「冷启动免费解锁模式」，不阻断上线提审与早期自然增长！
   */
  rewardedVideoAdUnitId: string;
  /**
   * 当广告拉取失败/无填充（如新号、审核员环境、无广告库存错误码 1004）时，是否自动降级为免费解锁。
   * 强烈建议保持 true，防止审核被拒或用户卡死。
   */
  fallbackFreeOnAdError: boolean;
  /** 默认分享卡片图片（相对于 dist/douyin-minigame 根目录） */
  defaultShareImageUrl: string;
}

export const DOUYIN_CONFIG: DouyinEnvConfig = {
  appId: 'tt_placeholder_appid',
  rewardedVideoAdUnitId: '',
  fallbackFreeOnAdError: true,
  defaultShareImageUrl: 'assets/share-cover.png',
};
```

#### 3.2 `adapter/douyin-minigame/types.d.ts`

完整声明小游戏运行时的 `tt` API 类型（严禁使用 `any` 糊弄）：
- `tt.createCanvas(): DouyinCanvas`（含 `width`, `height`, `getContext('2d')`, `toTempFilePath(opts)`, `toTempFilePathSync(opts)`）
- `tt.createImage(): HTMLImageElement`
- `tt.getSystemInfoSync()`（含 `windowWidth`, `windowHeight`, `screenWidth`, `screenHeight`, `pixelRatio`, `safeArea`, `platform`）
- `tt.getMenuButtonBoundingClientRect()`（返回 `{ top, bottom, left, right, width, height }`）
- `tt.onTouchStart / onTouchMove / onTouchEnd / onTouchCancel`
- `tt.onShow / tt.onHide`
- `tt.createRewardedVideoAd({ adUnitId })`（含 `load()`, `show()`, `onClose(fn)`, `offClose(fn)`, `onError(fn)`, `offError(fn)`）
- `tt.saveImageToPhotosAlbum({ filePath, success, fail })`
- `tt.getSetting / tt.authorize / tt.openSetting`
- `tt.showToast / tt.showModal / tt.showLoading / tt.hideLoading`
- `tt.showShareMenu / tt.onShareAppMessage / tt.shareAppMessage`
- `tt.vibrateShort`

#### 3.3 `adapter/douyin-minigame/index.ts` 核心能力实现细则

必须逐条解决现有占位代码的 5 个工程缺陷：

1. **安全区与右上角胶囊精准避让**：
   - 抖音小游戏右上角固定悬浮原生胶囊按钮（`更多 ···` 与 `关闭 ×`）。若标题或右上角 `📌 坐标 (X, Y)` 贴纸直接按 `top: 18px` 绘制，**必被胶囊遮挡并在审核时以“UI 遮挡系统胶囊”驳回**！
   - 计算公式：
     ```ts
     const sys = tt.getSystemInfoSync();
     const menu = tt.getMenuButtonBoundingClientRect?.();
     const topInset = menu
       ? Math.max(menu.bottom + 10, (sys.safeArea?.top ?? 20) + 8)
       : (sys.safeArea?.top ?? 44) + 36;
     const bottomInset = sys.safeArea
       ? Math.max(12, sys.windowHeight - sys.safeArea.bottom + 8)
       : 16;
     ```
2. **激励视频广告单例管理与防监听器泄漏（`unlockFeature`）**：
   - 维护 `unlockedSet = new Set<UnlockableFeature>()`，会话内已解锁的功能不重复弹广告。
   - 当 `!DOUYIN_CONFIG.rewardedVideoAdUnitId` 时，直接记录解锁并返回 `true`。
   - `this.rewardedAd` 只在首次需要时调用 `tt.createRewardedVideoAd` 创建一次。每次调用 `unlockFeature` 时：
     - 定义具名回调 `handleClose` 与 `handleError`，在 Promise `resolve` 前**必须调用 `ad.offClose(handleClose)` 与 `ad.offError(handleError)`**，杜绝多次点击累积回调。
     - 调用 `ad.show()` 若 reject，执行 `ad.load().then(() => ad.show())`；若依然失败，当 `fallbackFreeOnAdError === true` 时自动放行返回 `true`，否则弹 Toast 并返回 `false`。
     - 若用户中途关闭广告（`res && res.isEnded === false`），调用 `tt.showToast({ title: '完整观看视频即可解锁哦', icon: 'none' })` 并返回 `false`。
3. **离屏 Canvas 导出临时文件与相册权限闭环（`savePosterFromCanvas`）**：
   - 调用 `offscreenCanvas.toTempFilePath({ x: 0, y: 0, width: 1080, height: 1560, destWidth: 1080, destHeight: 1560, fileType: 'png' })` 获取 `tempFilePath`，再调用 `tt.saveImageToPhotosAlbum({ filePath: tempFilePath })`。
   - **权限拒绝恢复闭环（抖音提审必测项）**：当 `fail` 回调的 `errMsg` 包含 `auth deny`、`authorize:fail` 或 `auth denied` 时，**必须**调用 `tt.showModal` 引导用户点击「去设置」调起 `tt.openSetting({})`。
4. **被动胶囊分享与主动晒图分享（`initShareMenu` & `shareResult`）**：
   - 启动时立即调用 `tt.showShareMenu?.({})` 并注册 `tt.onShareAppMessage`：
     - 结果页转发标题：`我的单身坐标是 ${tag.id} ${tag.name}（${quadrant.shortLabel}），测测你在哪一格？`（严禁含“心理测试/测评”），`imageUrl` 优先用刚生成的临时海报路径，否则用 `assets/share-cover.png`。
     - 答题前转发标题：`单身坐标图鉴：20种单身状态坐标，你停泊在哪一格？`。
5. **轻触觉反馈封装**：安全调用 `tt.vibrateShort?.({ type: 'light' })`（包裹 `try/catch`）。

---

### 模块 4：糖果波普手账风 Canvas 2D 渲染引擎（`apps/douyin-minigame/src/ui/`）

**核心视觉要求**：与 `apps/web-toy` 保持 1:1 的糖果波普贴纸/手账描边美学。所有坐标基于**逻辑像素（CSS px）**计算，主屏 Canvas 初始化时统一执行 `ctx.scale(dpr, dpr)`（`dpr = Math.min(sys.pixelRatio || 2, 3)`）。

#### 4.1 视觉参数规范表（`theme.ts`）

- **主描边墨色 (`INK`)**：`#231B3E`，卡片外框线宽 `2.5px`，小胶囊/徽章线宽 `2px`。
- **默认背景（首页/答题页）**：纵向三段线性渐变 `#C2E0FF` (0%) → `#D7D5FF` (52%) → `#FFD9F4` (100%) + `26px × 26px` 手账方格线 `rgba(114, 126, 212, 0.14)` (`1px`)。
- **结果页背景（按象限动态切换）**：纵向线性渐变 `quadrant.bgStart` → `quadrant.bgEnd` + 同款 `26px` 方格线。
- **顶部艺术字标题「单身坐标图鉴」**：6 字逐字绘制，奇偶字纵坐标交错 `±2px`；外层白色贴纸描边 `#FFFFFF` (`10px`, `lineJoin='round'`)，内层深色描边 `#231B3E` (`5px`)，糖果填充色依次为 `['#FF82A9', '#FFE074', '#FFD166', '#6EE7B7', '#F59BFF', '#93C5FD']`；左侧配四角星光，右上配青色准星靶标 `#8BE9FD`。
- **双层硬偏移贴纸白卡**：底层阴影卡向右下方偏移 `(+7px, +7px)`，圆角 `26px`，填充 `--card-shadow`（默认 `#9CA6EB`，结果页取 `quadrant.footerBg`），带 `2.5px #231B3E` 描边；上层白卡 `#FFFFFF`，圆角 `26px`，`2.5px #231B3E` 描边；四角点缀三颗迷你四角星（`#FFE074` / `#C2EF74` / `#FF98BE`）。
- **右上角图钉坐标小贴纸**：悬浮于白卡右上角，白底 `#FFFFFF`、`2.2px #231B3E` 描边、圆角 `14px`。第一行 `📌 坐标 (X, Y)`；第二行：首页显示 `20 态 · 四象限`，**答题页严格显示 `( ?, ? ) 结算揭晓`（严禁实时剧透坐标！）**，结果页显示真实坐标如 `(22, 68)`。
- **斜纹糖果进度条（答题页）**：高 `28px`，圆角 `14px`，白底 + `2.5px #231B3E` 边框。内部进度填充用 `ctx.clip()` 裁剪后绘制 `-45°` 斜向交替条纹（`#FF6FA5` 与 `#FF98BE`）；居中描白边黑字 `${step}/9`；进度末端上方悬浮绘制一颗粉红描边爱心。
- **A/B/C/D 四色立体选项胶囊**：圆角 `24px`，白底（选中时变为对应浅色底纹 `tint`），`2.3px #231B3E` 描边；底部双层立体唇边（`y + 6` 画 `#231B3E` 底托，`y + 4` 画选项主色底托，`y` 画按钮主面；按下或选中时主面下移 `+2px`）；左侧 `32×32` 圆形字母徽章，选中态右侧显示 `22×22` `#231B3E` 实心圆白勾 `✓`。
  - `A`: `#FF7CA8` / `#FFF1F6`
  - `B`: `#79D6F4` / `#EEFAFF`
  - `C`: `#C2EF74` / `#F5FEE6`
  - `D`: `#B4B8FF` / `#F2F3FF`
- **3D 胶囊操作按钮 (`pill-cta`)**：圆角 `height / 2`，`2.5px #231B3E` 描边 + 底部双层立体阴影托（主强调按钮用 `#FFF3B0` + `#F6B73C` 阴影唇；常规按钮用 `#FFFFFF` + `#A5B0F5` 阴影唇；禁用态 `globalAlpha = 0.48`；按下态位移 `+3px`）。
- **底部高对比度免责声明栏**：固定贴底，上方画 `2px rgba(35,27,62,0.2)` 分隔线，背景填充 `footerBg`，文字 `11px` 居中折行绘制 `COMPLIANCE_DISCLAIMER`。

#### 4.2 CJK 中文自动折行与动态高度排版器

Canvas 2D 没有自动撑高能力，必须在 `primitives.ts` 中实现两阶段排版：
1. `measureWrappedLines(ctx, text, maxWidth, font): string[]`：逐字符累加测量中文折行（处理标点避头尾：句号、逗号、问号、右引号不出现在行首）。
2. 动态算出每个选项胶囊高度与白卡总高度 `cardHeight`，再根据 `totalContentHeight` 与可视区高度的差值计算 `maxScrollY = Math.max(0, totalContentHeight - viewportContentHeight)`。

#### 4.3 五大视图与弹窗状态流转（`state.ts`）

1. **首页 (`screen = 'intro'`)**：`topInset` → 艺术字标题 → 双层白卡（黄色小胶囊、主标题、说明文案、`2×2` 四象限迷你预览色块卡）→ `开始检定 ▶` 按钮 → 底部合规声明栏。
2. **答题页 (`screen = 'quiz'`)**：`topInset` → 艺术字标题（`0.88x` 紧凑缩放）→ 爱心斜纹进度条 `1/9..9/9` → 双层白卡（右上角 `( ?, ? ) 结算揭晓` + 题干 + A/B/C/D 选项）→ 底部导航行（`◀ 上一题` + `下一题 ▶` / `揭晓坐标 ▶`，未选时禁用）。切题带 `180ms` 淡入微移过渡动效。
3. **结果页 (`screen = 'result'`)**：切换象限专属配色 → 白卡内绘制象限胶囊、`#编号` + 标签名、四象限坐标图（命中点带呼吸光环）、状态特征说明、金句框 → 下方 `2×2` 按钮网格（`🖼 保存高清海报`、`🗺 20 态坐标图谱`、`📤 分享晒坐标`、`↻ 再测一次`）→ 最底部完整版高对比度 `COMPLIANCE_DISCLAIMER` 隔离栏。
4. **20 态完整坐标图谱弹窗 (`atlasOpen = true`)**：全屏半透明遮罩 + 居中贴纸弹窗卡（固定头部含 `✕` 关闭按钮，严格位于 `topInset` 下方！）。内容区支持纵向滚动：5 个筛选 Tab + 可点击交互四象限图（点击任意圆点切换标签）+ 当前选中标签详情卡 + 双列标签网格。
5. **高清海报预览弹窗 (`posterOpen = true`)**：使用复用的 `1080×1560` 离屏 Canvas 调用 `drawResultPoster`，通过 `ctx.drawImage(offscreenCanvas, ...)` 直接缩放到弹窗预览框内，下方配 `保存到手机相册` 按钮 + 右上角 `✕` 关闭。

---

### 模块 5：触摸交互、滚动与性能优化规范（`input.ts` & `game.ts`）

1. **点击与滑动手势消歧**：`Math.abs(y - startY) > 8` 判定进入滚动拖拽态并取消按钮按下态；总位移 `< 10px` 且松手仍在同一 `HitRegion` 内才触发 `onTap()`。
2. **热区裁剪与倒序冒泡**：滚动容器内的热区必须减去 `scrollY` 并裁剪掉超出滚动视口上下边界的部分（防止滚出视口的按钮穿透拦截弹窗头部 `✕` 按钮）；命中检测按层级倒序遍历（Modal > 固定栏 > 滚动内容）。
3. **按需脏标记渲染循环**：维护 `needsRender` 标志；`tt.onHide` 切后台时暂停 `requestAnimationFrame`，`tt.onShow` 恢复。

---

### 模块 6：自动化验证探针与本地双通道调试机制

#### 6.1 运行时自动化调试探针（`globalThis.__gameAutomation__`）

在 `apps/douyin-minigame/src/game.ts` 挂载：
- `getState()`：返回 `{ screen, currentIndex, totalQuestions, answers, result, atlasOpen, atlasFilter, atlasSelectedTag, posterOpen, scrollY, modalScrollY, viewport }`。
- `getHitRegions()`：返回当前帧所有可见可点击热区的 `{ id, x, y, w, h, centerX, centerY }`（逻辑 CSS 坐标，可直接传给 `douyinide miniapp-tap --x <centerX> --y <centerY>`）。
- 关键状态切换输出结构化日志：`console.info('[SingleCoord]', JSON.stringify({ event, screen, index, tag }))`。

#### 6.2 浏览器 `tt.*` Mock 调试壳（`apps/douyin-minigame/preview.html`）

提供开发期 `preview.html`：
- 渲染 `390×844` 手机视口容器，右上角叠加半透明模拟抖音胶囊（`top: 48px, right: 12px, width: 87px, height: 32px`），直观核验右上角胶囊零遮挡。
- 在加载 `/src/game.ts` 前注入 `window.tt` Mock（首次 `createCanvas` 返回主 `<canvas>`，后续返回离屏 `<canvas>` 并补齐 `toTempFilePath`；Pointer 事件映射为 `tt.onTouchStart/Move/End`）。

---

## 四、推荐分步执行顺序（6 步 SOP）

1. **Step 1**：无损解耦 `core/render/poster.ts`，运行 `npm run verify && npm run build` 确认原 B 站 Toy 工程 100% 绿灯。
2. **Step 2**：实现 `adapter/douyin-minigame/{types.d.ts, config.ts, index.ts}` 完整宿主适配层。
3. **Step 3**：实现 `apps/douyin-minigame/src/` 纯 Canvas 2D 渲染引擎、5 大视图与 `globalThis.__gameAutomation__` 探针。
4. **Step 4**：创建 `public/{game.json, project.config.json, assets/share-cover.png}`、`vite.douyin.config.ts`、`preview.html` 及 `package.json` 脚本；执行 `npm run build:all`，确认 `tsc --noEmit` 零报错、包体 `< 300KB`，且 `grep -n "document\." dist/douyin-minigame/game.js` **零输出**。
5. **Step 5**：启动浏览器打开 `preview.html`（测试 `390×844` 与 `375×667` 小屏），通过 `__gameAutomation__` 逐屏验证首页、9 题作答、上一题回退、结果页动态配色、20 态图谱筛选/点选、高清海报预览及胶囊零遮挡。
6. **Step 6**：若本机 `douyinide` CLI 可用，执行 `douyinide open-project-window -c <ClientName> --path '/Users/aaron/work/code/single-coord-atlas/dist/douyin-minigame' --type microgame`，结合 `miniapp-execute-js`、`miniapp-tap`、`miniapp-image-screenshot` 与 `miniapp-get-console-messages` 完成抖音模拟器真机环境闭环验收。

---

## 五、抖音提审合规红线核查清单

1. **禁用词零命中**：执行 `grep -rnE "心理测试|性格测评|心理诊断|科学测算|抑郁|焦虑" apps/douyin-minigame adapter/douyin-minigame` 必须 **0 命中**（统一免责声明中的否定表述除外）。
2. **严禁诱导分享解锁**：任何解锁位只能走免费直出或激励视频广告，严禁“分享后解锁”。
3. **免责声明高对比度隔离**：结果页底部与海报底部完整保留 `COMPLIANCE_DISCLAIMER`。
4. **右上角胶囊零遮挡**：所有顶部文字、图钉贴纸及弹窗右上角 `✕` 按钮的 `y` 坐标严格 `>= topInset`。
5. **上线参数替换点**：正式提审前仅需在 `adapter/douyin-minigame/config.ts` 与 `project.config.json` 填入真实 `appid`；流量主开通后再填入 `rewardedVideoAdUnitId`。
