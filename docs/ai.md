# CakeUI 技术文档

API、组合示例、主题变量与维护流程。版本、完整 Props 类型和主题变量附录由源码生成，位于在线全文末尾。正文维护于 `docs/ai.md`。

在线阅读：https://gallery.vanillacake.cn/?page=docs

完整纯文本：https://gallery.vanillacake.cn/llms-full.txt

简短索引：https://gallery.vanillacake.cn/llms.txt

源码：https://github.com/hatsune-miku/cakeui

维护署名：hatsune-miku。

## 1. 接口约定

CakeUI 使用 React、TypeScript 和 SCSS，组件保留原生 HTML 结构和事件。数据获取、业务状态、排序、筛选、分页切片、存储、权限判断和异步任务由应用负责。

基础组件公开入口是 `src/index.ts`，发布产物入口是 `dist/index.js`；HTML 幻灯片入口是 `src/presentation/index.ts`，对应 `@a1knla/cakeui/presentation`。两者均为 Web / React DOM，没有 React Native 部分。所有组件使用具名导出，没有默认导出。对应的 `*Props` 与相关类型同时导出。内部 context、hooks、工具函数和 demo 组件不属于公开 API，不从内部路径导入。

优先遵守这些约定：

- 输入控件使用原生 `onChange(event)`，读取 `event.currentTarget.value` 或 `checked`。不要凭其他 UI 库经验发明 `onValueChange`、`onCheckedChange`、`modelValue` 等接口。`Tabs` 是使用 `onValueChange(value)` 的例外。
- `Button` 默认 `type="button"`，需要提交表单时明确使用 `type="submit"`。
- 表格、列表、菜单、日志、标签页通过 JSX children 组合。没有 `columns`、`dataSource`、`items`、`renderItem` 或通用 `asChild` / `as` 属性。
- 不导入 Drawer、SidePanel、Select、Input、Tooltip、Modal、Checkbox 等未导出的名称。实际名称分别是 `ComboBox`、`TextBox`、`HoverTips`、`Dialog`、`CheckBox`；本项目没有 Drawer 或侧边面板组件。
- 默认配色为蓝；`theme` 支持 `blue` / `pink` / `gold` / `dousha` / `dousha-classic` / `grape` / `flame`。单强调色使用 `accentColor` 或主题配置，不以配色名称表达组件用途。
- 基础组件显式引入 `@a1knla/cakeui/style.css`；幻灯片组件显式引入 `@a1knla/cakeui/presentation/style.css`。无需 Tailwind、CSS-in-JS、全局通知服务、图标包或额外 Provider 服务。
- 功能是否存在以当前源码和类型为准。不要将工作台的搜索、任务管理、主题持久化、图标或 Toast 调用函数当成库导出。

## 2. 安装、入口与执行环境

正式包名是 `@a1knla/cakeui`，npm 页面为 https://www.npmjs.com/package/@a1knla/cakeui 。品牌名与 GitHub 仓库仍为 CakeUI / cakeui；安装和导入时必须包含 `@a1knla/` scope。可通过 npm 安装，也可直接从下面的 CDN 地址引入浏览器版本。

| 对比项       | npm / ESM                                                           | CDN / 普通 script                                                       |
| ------------ | ------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 适用场景     | 已有 React 工程、TypeScript、SSR                                    | 普通 HTML、单文件页面、HTML slides                                      |
| React 与挂载 | 项目提供 React / React DOM 19+；从 react-dom/client 导入 createRoot | 运行时内置；使用 CakeUI.React 和 CakeUI.createRoot                      |
| 基础组件     | 从 @a1knla/cakeui 具名导入                                          | 从 CakeUI 取用，如 CakeUI.Button                                        |
| 幻灯片组件   | 从 @a1knla/cakeui/presentation 具名导入                             | 从 CakeUI.presentation 取用，如 CakeUI.presentation.SlideDeck           |
| 样式         | 显式导入基础 style.css 和 / 或 presentation/style.css               | 一个 cakeui.css 包含基础组件和幻灯片样式                                |
| 代码形式     | JSX / TSX 由消费项目编译；ESM 支持 tree-shaking                     | 普通 JavaScript，使用 CakeUI.React.createElement；无需构建工具          |
| 版本选择     | 安装指定 npm 版本，并使用锁文件                                     | 默认 URL 随稳定发版更新；已发布版本可用 releases/<版本>/ 固定 JS 和 CSS |

两种方式使用相同的组件 Props、原生事件和 children 组合规则。CDN 版本只改变加载方式，不额外提供 slides 编辑器或数据格式。下面分别给出基础组件和 presentation 示例。

版本要求：presentation、theme 子入口、ThemeSettings 和浏览器 IIFE 从 `0.4.0` 起提供；主题包 API、主题设计器及内置蓝 / 金选中控件前景修正从 `0.10.0` 起提供。使用 SlideReport 与 `@a1knla/cakeui/presentation/report.css` 需要 `0.11.0` 或更高版本，特别版主题 `jelly` 需要 `1.0.0` 或更高版本。`CakeUI.version` 表示构建版本；`https://vanillacake.cn/cakeui-dist/manifest.json` 记录来源、版本和文件摘要，稳定发布的 source 为 npm。固定版本地址为 `https://vanillacake.cn/cakeui-dist/releases/0.4.0/`，追加 `cakeui.min.js` 或 `cakeui.css`。

### 通过 npm 使用

开发环境使用 Node.js 22.12+ 和 npm，运行项目时 React 与 React DOM 都应为 19 或更高版本。

在已有 React 19 项目中安装：

```sh
npm install @a1knla/cakeui
```

如果使用的 npm 镜像还未同步新版本，可追加 `--registry=https://registry.npmjs.org/` 从官方注册表安装。维护者发布步骤与验证方式见 `docs/publishing.md`。

如果项目还没有 React，先安装匹配的 React / React DOM；JSX / TSX 由 Vite 等构建工具或所用框架编译：

```sh
npm install react@^19 react-dom@^19
```

#### npm：基础组件

在应用中渲染以下组件，CSS 每个入口引入一次即可：

```tsx example=hello
import { Button, CakeProvider, TextBox } from '@a1knla/cakeui'
import '@a1knla/cakeui/style.css'

export function HelloCakeUI() {
  return (
    <CakeProvider theme="blue" mode="system">
      <TextBox aria-label="名称" placeholder="输入名称" />
      <Button onClick={() => console.log('已点击')}>确认</Button>
    </CakeProvider>
  )
}
```

#### npm：HTML 幻灯片

presentation 是同一个 npm 包的子入口，不需要另装一个包，也不从基础入口导入 SlideDeck：

```tsx example=presentation-minimal
import { Slide, SlideDeck, SlideHeader, SlideText } from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/style.css'

export function ProjectSlides() {
  return (
    <SlideDeck aria-label="项目汇报">
      <Slide aria-label="本周进展">
        <SlideHeader title="本周进展" />
        <SlideText>完成组件与文档。</SlideText>
      </Slide>
    </SlideDeck>
  )
}
```

只用幻灯片不需要基础 CSS 或 CakeProvider；同时使用 Button 等基础组件时，再从基础入口导入它们和 `@a1knla/cakeui/style.css`。将示例组件交给项目已有的 React 根节点渲染即可。主题分别通过 CakeProvider 和 SlideDeck 的 theme / mode 设置。

ESM 构建提供 TypeScript 声明，JS 支持 tree-shaking，React / React DOM 是 peer dependencies。CSS 按基础组件和 presentation 分开，不按单个组件拆包。没有 CommonJS 入口，也没有公开 SCSS 子路径。消费项目不需要安装 Sass。

### 通过 CDN 使用

本文将 `https://vanillacake.cn/cakeui-dist/` 作为 CakeUI 的 CDN 地址使用：

- JavaScript：[cakeui.min.js](https://vanillacake.cn/cakeui-dist/cakeui.min.js)
- 完整样式：[cakeui.css](https://vanillacake.cn/cakeui-dist/cakeui.css)
- 可直接打开或另存为 HTML 的[完整示例](https://gallery.vanillacake.cn/browser.html)

JS 为单个普通脚本，不需要 type=module、import map、另引 React、npm 安装或本地打包。CSS 需单独加载；JS 不自动注入样式。稳定版发布后更新默认地址；`releases/<版本>/cakeui.min.js` 与同目录 CSS 固定版本且不覆盖，预发布版可通过 `next/` 或固定版本路径访问。只使用实际已发布且存在的版本目录，当前预览没有对应的 npm 正式版本目录。

全局对象为 `window.CakeUI`，经典脚本内也可直接用 CakeUI。53 个基础组件位于 CakeUI.Button 等顶层，21 个幻灯片组件位于 CakeUI.presentation，主题计算与配置函数位于 CakeUI.theme。React 为 CakeUI.React，挂载函数为 CakeUI.createRoot，源码版本为 CakeUI.version。所有 Props 和事件与对应 ESM 组件相同，使用 React.createElement 表达 JSX 的同一棵元素树。浏览器不会直接执行 JSX / TSX，希望写 JSX 时预先编译，不要求运行时 Babel。

#### CDN：基础组件

将以下内容保存为 `.html` 即可打开；组件状态和事件使用包内置的 React：

```html example=browser-basic
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>CakeUI CDN 示例</title>
    <link rel="stylesheet" href="https://vanillacake.cn/cakeui-dist/cakeui.css" />
  </head>
  <body>
    <main id="app"></main>
    <script src="https://vanillacake.cn/cakeui-dist/cakeui.min.js"></script>
    <script>
      const { React, createRoot, CakeProvider, Button } = CakeUI
      const h = React.createElement

      function App() {
        const [count, setCount] = React.useState(0)
        return h(
          CakeProvider,
          { theme: 'blue', mode: 'system' },
          h(Button, { onClick: () => setCount((value) => value + 1) }, '计数 ' + count)
        )
      }

      createRoot(document.getElementById('app')).render(h(App))
    </script>
  </body>
</html>
```

#### CDN：HTML 幻灯片

使用同一对 JS / CSS 地址，组件取自 `CakeUI.presentation`。此例与上面的 npm 幻灯片示例等价：

```html example=browser-url
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>项目汇报</title>
    <link rel="stylesheet" href="https://vanillacake.cn/cakeui-dist/cakeui.css" />
  </head>
  <body>
    <main id="slides"></main>
    <script src="https://vanillacake.cn/cakeui-dist/cakeui.min.js"></script>
    <script>
      const { React, createRoot } = CakeUI
      const { SlideDeck, Slide, SlideHeader, SlideText } = CakeUI.presentation
      const h = React.createElement
      createRoot(document.getElementById('slides')).render(
        h(
          SlideDeck,
          { 'aria-label': '项目汇报' },
          h(
            Slide,
            { 'aria-label': '本周进展' },
            h(SlideHeader, { title: '本周进展' }),
            h(SlideText, null, '完成组件与文档。')
          )
        )
      )
    </script>
  </body>
</html>
```

#### 加载顺序、类型与版本

脚本须在应用代码之前完成加载；不要给它加 async 后立即访问 CakeUI。每页只加载一个浏览器运行时；自定义组件的 hooks 使用 CakeUI.React，且通过 CakeUI.createRoot 挂载，不与宿主项目另一份 React 混用。已有 React 构建项目优先使用 ESM 子入口。浏览器全局类型可通过 `import type {} from '@a1knla/cakeui/browser'` 引入，此子路径仅提供类型，不是可运行的 ESM 入口。

完整 CSS 具有基础样式的根变量和默认文字不可选规则，Slide 内仍可选择。外部 URL 需要网络，文件双击打开时也一样；自包含离线 HTML 要内嵌脚本、CSS 和所用媒体。保持 JS / CSS 版本一致；默认地址会随稳定发版改变，长期保存的演示建议固定 releases/<版本> 地址。HTTP 提供正确 MIME、CORS 与 no-cache，允许跨域引用和缓存重新验证。SRI 若由应用自行设置，应绑定固定版本字节，不把旧摘要用于可变的默认地址。

### 本地打包安装与离线文件

需要使用尚未发布到 npm 的功能时，从仓库构建并安装实际打包文件：

```sh
git clone https://github.com/hatsune-miku/cakeui.git
cd cakeui
npm ci
npm pack
# npm pack 的 prepack 会构建库；将输出的 a1knla-cakeui-<版本>.tgz 交给消费项目

# 在已有 React 19 项目内，用实际文件名替换占位符
npm install /absolute/path/to/a1knla-cakeui-<版本>.tgz
```

安装 tgz 后使用上面完全相同的 npm import 和 CSS 路径。若需要自行托管浏览器版，构建产物为 `dist/browser/cakeui.min.js` 和 `dist/browser/cakeui.css`，同时复制两者，将 HTML 中的 CDN 地址改为自己的 URL 或相对路径即可。把文件放在 HTML 旁边可以离线加载，但仍是三个文件；完全自包含的单 HTML 需要将 JS / CSS 内嵌，并处理图片、字体等所有外部资源。不要把 `dist/index.js` 直接用于普通 script 标签，它是需要 React 依赖解析的 ESM 入口。

仓库的独立工程 [`presentation-toolkit`](../presentation-toolkit/README.md) 可以把普通 React / TypeScript / SCSS 演示工程打包为一个离线 HTML。消费工程仍安装 React、React DOM 和 CakeUI，通过本地 import 引用媒体；工具负责内联依赖、CSS、图片和字体，不规定页面内容格式，也不改变组件 API。它目前通过本地路径安装，没有发布 npm 包；不是 `@a1knla/cakeui/presentation-toolkit` 子入口。

消费工程提供 `presentation.config.json`（`entry`、`outfile`、`title`），使用 `cake-presentation build` 生成 HTML；`cake-presentation dev` 在本机预览，保存源码、导入资源或配置后自动构建并刷新，错误修复后自动恢复。这是整页 live reload，保留 URL hash，临时组件状态会重置；开发模式不写成品，导出 HTML 不包含刷新脚本。远程 import / CSS URL 会报错，代码内手写动态网络请求仍需由作者检查。详细配置、Node API 和资源限制见[工具说明](../presentation-toolkit/docs/usage.md)。

Toolkit 另提供 `cake-presentation edit`（默认本机 4174），通过可选 `editor.files` 与 `editor.schema` 接入 JSON 页面内容：编辑文字、列表、模板参数与图片，排序、复制、删除和撤销。schema 可选 `parentField` 接入父节点引用，按前序展示树形列表、层级编号和祖先路径；计页只统计根节点，结构只读，正文照常编辑。工作区从左到右为页面列表、加宽的内容与布局表单、较小的预览，优先分配空间给内容编辑。草稿以应用的实际渲染入口预览，自动更新不会从编辑区抢走焦点；主动点击或用 Tab 进入预览后仍可交互。草稿自动备份到工程，保存才回写源文件；外部修改按页面和字段与草稿起点合并，同字段冲突保留两版供选择。刷新可恢复旧草稿，合并后重新建立撤销历史；保存同时保留修改前文件与提交的新稿快照。可选 `assets` 清单配合 `cake-presentation:assets` 导入保持图片为普通本地文件；导出仍是独立 HTML，不包含编辑器。此功能属于独立 Toolkit，不是 presentation 组件，也不支持将任意 TSX 自动转换成可编辑模型或自由画布。详见[编辑器字段、图片与保存约定](../presentation-toolkit/docs/editor.md)。

### SSR 与浏览器兼容性

库的 ESM 构建带有 `'use client'` 指令。支持服务端渲染首屏 HTML，DOM 操作在 effect 或事件内执行；Dialog 和 Popover 等交互需要客户端挂载后才能打开。在使用 Server Components 的框架中，管理事件和状态的消费组件应处于客户端边界，CSS 按框架的全局样式规则引入。SSR 支持不代表服务端输出会自动打开模态框或提示层。

浏览器需要支持原生 dialog、Popover API、`:has()`、`color-mix()` 等当前实现使用的能力。库不捆绑 polyfill。真实浏览器自动测试使用 Chrome；Firefox / Safari 没有完成全面实机验证。ComboBox 的可定制选择器有独立的能力降级，见对应章节，不将“可运行”与“所有浏览器外观完全相同”混为一谈。

## 3. 通用 API 与样式规则

### 原生属性与 ref

多数组件以 `ComponentPropsWithRef<'标签'>` 为基础。可以使用该 HTML 元素支持的 `id`、`className`、`style`、`aria-*`、`data-*`、事件和 React 19 `ref`。请根据具体组件的类型检查属性，不假设每个组件都能传 `disabled`、`size`、`href` 或 `ref`。

`CheckBox` / `RadioButton` / `Switch` 是例外结构：外层为 label，`className` 加到 label；其余原生 input 属性、事件、style、id、name 和 ref 指向内部 input。不要将它们再包在另一个 label 内。

`ContextMenu`、`Dialog`、`LogView`、`Toast` 使用不带 ref 的原生属性类型。`HoverTips` 和 `WhatsThis` 只接受明确列出的 Props，不透传任意 DOM 属性。`Dialog.initialFocus` 用于指定初始焦点，不能当作 Dialog 容器 ref 使用。

组件会设置所需的 role、type、id、hidden、aria 状态或 data 属性；类型允许传入某个原生属性，不意味着可以覆盖组件自身管理的同名语义。例如 Tab 的 id、role、type、tabIndex，MenuItem 的 role、type、tabIndex，以及 Dialog 的 aria-labelledby 都由组件决定。不要靠覆盖这些属性改变交互模型。

### 受控、非受控与表单

原生输入沿用 React 规则：受控使用 `value` / `checked` 加 `onChange`，非受控使用 `defaultValue` / `defaultChecked`；不要在同一生命周期里切换模式。数字输入的 `value` 仍以字符串形式读取，可使用 `valueAsNumber`，为空时结果可能是 NaN。

`FormData` 按原生成功控件规则工作：需要 name，disabled 不提交，未勾选的 checkbox 不提交；checked checkbox 无显式 value 时通常提交 `on`。浏览器验证来自 required、type、min、max、step 等原生约束。CakeUI 不提供校验 schema，也不会将 Field.error 自动写入控件有效性。

原生 reset 对非受控输入恢复默认值；受控输入的状态需要应用配合 reset 更新。MenuItem、Tab 不用作表单提交按钮。Button.loading 会禁用按钮，但不替代应用自己的并发请求处理。

### 样式作用域与全局影响

不包含全局 reset，不修改页面的 margin 或原生 h1 / button / table 的常规样式。导入基础 `style.css` 后，会在 `:root` 提供默认主题变量并设置 `user-select: none` 与 `-webkit-user-select: none`，因此普通界面文字默认不可选中。用户可在配色窗口打开“允许文本选中”；输入框、可编辑正文、日志和明确供复制的内容保留选区。presentation CSS 只作用于 `cake-slide-*`，不设置根变量或全局选择规则；Slide 内允许选择文字，便于复制讲义和代码。

TextBox / TextArea / NumberBox、ComboBox 的搜索输入和 LogView 允许选择文字；ComboBox 的原生选择器和候选项保持不可选择。普通业务正文、原生 pre / code 或 contentEditable 若需要复制，应由应用显式开启选择。Gallery 的代码和 AI 文档阅读区已开启选择。

```scss
.app-copyable {
  user-select: text;
  -webkit-user-select: text;
}
```

样式通过完整 `cake-*` className 与 `--cake-*` 变量组成。优先用自己的 className 和主题变量调整外观，避免依赖内部 DOM 深度；内部子类名与布局不作为稳定的跨版本 API。库不替应用安排表单网格或页面布局，使用自己的 flex / grid 容器。

公共类型：`Size = 'small' | 'medium' | 'large'`；`Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'`。Tone 的错误值叫 `danger`，只有 LogEntry 的错误级别叫 `error`。

## 4. 完整组件参考

以下每个三级标题对应一个公开组件。原生类型及扩展属性的精确声明见全文附录；这里说明默认值、DOM 结构、语义和交互边界。

触屏设备上的基础样式允许横纵滚动，限制双击与捏合缩放。仅当主要指针匹配 `(pointer: coarse)` 时，TextBox、NumberBox、TextArea、ComboBox、DatePicker 和可编辑文本才使用至少 16px 的字号，以避免 iOS Safari 聚焦时放大页面。以鼠标或触控板为主要指针的触屏笔记本沿用桌面字号。宿主页面应声明 `width=device-width, initial-scale=1` 的 viewport。

### CakeProvider

原生 div，ref 指向该 div。可选 `theme='blue'`、`mode='system'`、`density='comfortable'`。theme 为八种 ThemePreset（七种配色与特别版 `jelly`）；mode 为 light / dark / system；density 为 comfortable / compact。`accentColor?: string` 启用单色自定义，接受不透明 HEX / RGB；`foreground='auto'` 可取 auto / light / dark，控制全局语义文字与继承文字色的图标，不改变填充背景。`locale='en'` 可设 zh-CN，控制内置局部调整与组件菜单的文案。无效颜色抛出 TypeError，表单应先用 normalizeThemeColor 校验。

Provider 是可嵌套的 CSS 容器，产生实际 DOM，设置背景、文字色、字体、字号与行高。内部 context 为 ThemeSettings 提供已应用配置和临时预览，不创建全局服务或 body portal。嵌套 Provider 按自己的 Props 和默认值重新确定主题，不自动继承外层 Props。system 用 CSS 媒体查询响应系统明暗；SSR 同时输出两套变量，首屏不依赖客户端检测。不使用 Provider 时根变量默认蓝色浅色，不跟随系统变暗。

`config?: ThemeConfig` 是受控配置，优先于快捷属性；`onThemeChange?: (config: ThemeConfig) => void` 请求应用或加载配置，受控方必须回写。`defaultConfig?: ThemeConfig` 提供非受控基准；未提供时由 theme / mode / accentColor / foreground 建立。非受控设置保存在当前 Provider，基准配置改变时重新采用新基准。预览不触发 onThemeChange，取消后恢复当前已应用配置。style 中显式设置的 CSS 变量优先，不会被配置切换清除。

默认舒适密度字号 14px、控件高度变量 38px，圆角 small / medium / large / dialog 为 10 / 16 / 28 / 32px。紧凑密度以 AnyDrop 尺寸为基准：字号 13px、1.45 行高、控件高度变量 32px，圆角 8 / 12 / 24 / 32px；按钮常规字重 400、水平 padding 12px，输入 padding 5px 8px。紧凑卡片间距为 10px，复选框与单选框为 16px，进度条为 5px；日志使用 12px / 1.55 行高。两种密度使用同一字体栈。个别组件有固定尺寸、padding、最小高度或触屏规则，不保证最终高度等于该变量。Provider 不直接访问浏览器存储，组件菜单复用 ThemeSettings 注册的 adapter。挂载期间按文档共享一组捕获阶段的 pointerdown / keydown 监听，在 documentElement 的 data-cake-input 上记录最近输入方式；支持 macOS 的 Option+Tab，最后一个 Provider 卸载时清理监听并恢复原属性。这组焦点监听不拦截事件或改变焦点。

### ThemeSettings

必须放在 CakeProvider 内；输出一个原生 Button 入口、可选存储错误 status 和一个 Dialog，ref 指向入口按钮。透传 ButtonProps（除 onClick），children 默认 Theme；disabled / loading 状态不可打开。`labels?: Partial<ThemeSettingsLabels>` 覆盖入口、标题、分组、操作、错误和加载文案；内置预设名称为蓝、粉、金、豆沙、绿豆沙、葡萄、Flame、果冻。`onOpenChange?: (open: boolean) => void` 通知打开和关闭。

弹窗的三个单选分组使用带 aria-labelledby 的 div role=radiogroup，内部保留原生 radio 与同名分组，避免系统 WebKit 在首次交互时重新计算 fieldset / legend 高度。弹窗包含八种预设、自定义颜色选择器与 HEX / RGB 文本框、system / light / dark 背景、auto / light / dark 全局文字、普通按钮细边框、明暗阈值以及折叠的局部调整。细边框默认关闭，可用 `labels.buttonBorder` 自定义名称。“允许文本选中”默认关闭，对当前 Provider 的所有配色生效；`labels.allowTextSelection` 可覆盖其文案。模式、前景和细边框按方案分别记忆；切换预设不清除自定义颜色。每次打开从已应用配置建立草稿，修改立即在当前 Provider 预览。应用提交；取消、Esc、关闭按钮、遮罩和卸载撤销预览；恢复默认只重置当前方案，仍需应用才提交。无效输入显示错误，保留最后有效预览并禁用应用。打开聚焦当前方案，原生 radio 支持方向键，Dialog 约束 Tab 并在关闭时恢复入口焦点；弹窗高度固定为 min(640px, 100dvh - 48px)，切换配色、明暗和自定义颜色时尺寸与位置不变；选中特别版 `jelly` 时只显示方案、背景模式与文本选中，弹窗随内容收窄；空间不足时只有正文滚动，标题与底部操作始终可见。默认圆角 32px，继承可覆盖的 --cake-radius-dialog。

`storage?: ThemeStorageAdapter` 可同步或异步，load 返回配置、JSON 字符串、旧配置或 null，save 接收规范化 ThemeConfig。挂载及 adapter 更换时读取并迁移；加载期间禁用入口，读取尚未完成而宿主已更换配置时忽略旧结果。只有应用调用 save；没有适配器就只在内存中使用。保存期间入口用 aria-disabled 阻止再次打开并保留焦点停靠，失败保留已应用效果并显示 status，文字由 labels.storageError 与原始错误信息组成；保存失败时附带重试按钮（labels.retry），重试只再次调用 save。通过 `onStorageError?: (error: unknown, operation: 'load' | 'save') => void` 通知原始错误。读取失败不改变当前配置。适配器应保持引用稳定，避免重复加载；建议同一 Provider 使用一个设置入口。

文字设置按“单个组件 → 当前模式的用途规则 → 全局文字”解析。用途包括 body / button / primary / selected / input / status；显式 auto 使用当前背景和阈值，清除覆盖才回到上一级。用途与组件覆盖分别保存在当前配色的 light / dark 分支，跟随系统时编辑当前实际模式。恢复当前配色不改变全局阈值；阈值有独立恢复入口。设置弹窗与文字菜单自身始终使用默认自动文字，避免把恢复入口变得不可读。

CakeProvider 自动识别 Button、Tab、MenuItem、Tag、TextBox、TextArea、NumberBox、ComboBox、DatePicker、CheckBox、RadioButton、Switch、Card 的根元素。按住右键 600ms 且移动不超过 8px 打开文字菜单；短右键在松开时交回原 ContextMenu，长按不会执行业务点击。原生浏览器菜单无法通过重放恢复。键盘聚焦组件后 Alt+Shift+C 打开；菜单支持上下键、Home / End、Escape / Tab 关闭并恢复焦点。组件卸载、窗口失焦、外部点击、祖先滚动和 resize 关闭菜单。

单个组件修改立即生效，并复用同一 Provider 内第一个已挂载 ThemeSettings 的 storage.save；保存失败保留效果并提供重试，同时通知 onStorageError。没有 adapter 时仅在 Provider 内保存；受控 Provider 仍须回写 onThemeChange。设置弹窗有草稿时，组件菜单修改进入草稿，应用才保存、取消撤销。建议每个 Provider 常驻一个 ThemeSettings，勿只在弹窗打开时才挂载它。

普通页面不需逐组件配置。身份优先用 data-cake-theme-key 或业务 id，自动模式组合组件类型、可访问名称和具名区域；同区域重名组件再按结构位置与同名数量区分。同名数量变化时旧位置覆盖不套给新组件。名称在同一次挂载中改变会保留身份，区域改变则重新识别；身份在组件挂载或插入时记录。完全同构但业务实体不同的列表、跨语言名称变化或版本重排无法仅凭 DOM 保证语义对应，接入方可给这些少数控件指定稳定 data-cake-theme-key；它不是 React key。重复显式标识时不猜测持久化归属，只对当前 DOM 实例临时生效。局部调整列表可清除不再使用的保存项。

识别按需进行，耗时与作用域内组件数量成线性关系。悬停、聚焦、按键和过渡结束只为 auto 覆盖重新取色，没有 auto 覆盖时不做任何工作。完整识别只在打开菜单、配置或模式变化时进行；存在单组件覆盖时，还会在影响身份的 DOM 变化后于下一帧进行，包括增删组件、区域标题或 aria-labelledby 来源的文字、同名副本所在路径的兄弟顺序，以及 id、data-cake-theme-key、可访问名称等属性。组件自身的文字更新和无关节点的增删不会触发识别。

逐组件 auto 合成自身及祖先的纯色 / 半透明 CSS background-color，再计算前景；渐变和背景图片不取样。覆盖写入组件自己的 color，子图标按 currentColor 继承，不修改背景或其他组件；有独立文字色的后代可单独调整。嵌套 Provider 各自识别与保存，不跨作用域匹配。

```tsx example=theme-settings
import { useMemo, useState } from 'react'

import { Button, CakeProvider, ThemeSettings } from '@a1knla/cakeui'
import '@a1knla/cakeui/style.css'
import { createThemeConfig, createThemeStorage } from '@a1knla/cakeui/theme'

export function ThemedApp() {
  const [config, setConfig] = useState(() => createThemeConfig({ scheme: 'grape' }))
  // Storage is accessed only by the adapter methods, including in SSR environments.
  const storage = useMemo(
    () =>
      createThemeStorage(
        {
          getItem: (key) => localStorage.getItem(key),
          setItem: (key, value) => localStorage.setItem(key, value),
        },
        'my-app-theme'
      ),
    []
  )
  return (
    <CakeProvider config={config} onThemeChange={setConfig}>
      <ThemeSettings storage={storage} onStorageError={(error, operation) => console.error(operation, error)} />
      <Button variant="primary">Save</Button>
    </CakeProvider>
  )
}
```

### Button

原生 button，ref 指向按钮。`variant='default'` 可取 default / primary / ghost / danger；`size='medium'` 使用 Size；`loading=false`；默认 `type='button'`。

指针点击的捕获阶段先调用消费方 onClickCapture；若该点击和此前的 pointerdown / mousedown 均未 preventDefault，则用 preventScroll 聚焦按钮，确保系统 WebKit 能将原生弹窗焦点恢复到入口。消费方或祖先可在 pointerdown / mousedown 阻止焦点转移，以保留输入焦点；键盘与程序化 click 不额外聚焦。指针焦点不会绘制键盘描边。

普通按钮常态和悬停时在对应的输入控件底色中混入 5% 正文色，按下时使用柔和强调色。可在配色窗口开启 1px 内描边（`--cake-button-edge`），默认关闭。开关只影响普通按钮，切换时按钮尺寸不变；键盘焦点仍使用焦点环；各 variant 均保留 1px 下移反馈。primary 使用 primary / primary-ink，粉色主题使用加深的玫红底与白字，悬停与按下逐级加深；ghost 透明；danger 用危险色，悬停和按下保持危险色。动画使用 fast / ease 变量，默认 150ms 与 cubic-bezier(0.29, 0, 0, 1)。loading 显示小 Spinner、保留 children、设置 aria-busy 并禁用按钮。图标由应用传 children；纯图标按钮必须有可访问名称。

### Card

原生 div。`padding='medium'`，可取 none / small / medium / large。只提供表面、圆角、间距；两种密度默认均无边框和阴影，依靠表面与页面的底色差异分区。不自带 header / footer / title / selectable / onSelect 等接口。按业务需要放普通元素，不将有点击事件的 div 当作天然可键盘操作的按钮。

### Group

通用分组容器，渲染为 `<div role="group">`。背景透明，继承外层文字颜色，使用 1px 的 `--cake-line` 实线和 `--cake-radius-medium` 圆角。子元素纵向排列，内边距和间距随密度变化。支持原生 div 属性，ref 指向 HTMLDivElement。

可用 `aria-label` 命名分组，已有可见标题时用 `aria-labelledby` 关联。需要带底色的卡片时用 Card，需要 legend 和整组禁用时用 GroupBox。

```tsx example=member-group
import { Avatar, Group } from '@a1knla/cakeui'

export function Members() {
  return (
    <Group aria-label="空间成员">
      {['Lin', 'Yu'].map((name) => (
        <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name={name} shape="circle" aria-hidden="true" />
          {name}
        </div>
      ))}
    </Group>
  )
}
```

### Separator

原生 hr，无扩展属性，默认水平分隔。没有 orientation 属性；垂直分隔需要应用自己的样式与语义。

### TextBox

原生 input，`type='text'`。支持 type、name、value、defaultValue、placeholder、required、disabled、readOnly、autoComplete、min/max 等对应原生属性，ref 为 HTMLInputElement。可组合 email / password / search / date / file 等原生类型。使用 `type="date"` 时由浏览器提供日期选择界面；需要主题月历时使用 DatePicker。

普通输入 focus 使用一圈内描边（舒适密度 1.5px，紧凑密度 1px），不叠加第二圈 outline。`aria-invalid='true'` 使用危险色内描边。placeholder 不代替 label。

### TextArea

原生 textarea，`rows=4`，ref 为 HTMLTextAreaElement。支持原生 value / defaultValue、name、maxLength、required 等。默认允许垂直 resize。没有 autosize 属性，自动高度由应用实现。

### NumberBox

固定 `input type='number'`，公开类型去掉 type。支持 min / max / step、原生事件、ref。没有返回 number 的自定义回调，也不内置千分位、货币格式、精度计算或业务范围修正。

### DatePicker

单日期选择器。value、defaultValue、min 和 max 采用 `YYYY-MM-DD` 字符串，空值为 `''`。支持受控和非受控用法，日期以日历日为单位，今天取设备本地日期。min 和 max 均包含边界。支持 placeholder、required、disabled、readOnly、form、name 和表单重置。

用 Field 的 htmlFor 关联 id，或提供 aria-label。className 和 style 作用于容器。ref 指向内部日期 input，调用 focus() 聚焦可见触发器。`onChange(event)` 从 `event.currentTarget.value` 读取提交值。浏览月份及取消选择不会触发变更。

月历跟随 CakeProvider 的 locale，支持 en 和 zh-CN。触发器按 Enter、空格或上下键打开，方向键移动一天或一周，Home / End 移到周一 / 周日，PageUp / PageDown 切换月份，配合 Shift 切换年份。Enter 或空格选中，Escape 取消并返回触发器。底部提供今天和清除。

### ComboBox

值和表单提交由原生 select 承载，ref 为 HTMLSelectElement。children 使用原生 option / optgroup，支持 Fragment 嵌套；组件递归给它们合并 `cake-combobox-option` / `cake-combobox-group` 样式类，不丢弃已有 className。自定义 React 组件若在内部返回 option，不会被这一步递归展开；需要相同外观时直接传 option 元素。

支持自定义原生 picker 的浏览器中，选单与触发器等宽，原生和可搜索触发器的箭头采用相同的末端内距。单选使用 value / defaultValue 和 `onChange(event)`。可以传原生 multiple 或 size，相关选择与提交仍由 select 负责；已验证的定制弹出菜单主要是单选下拉路径，不保证 multiple / size 列表框具有相同弹出外观。disabled、禁用 option / optgroup、required、form、重置和键盘操作保留原生规则。选项值使用字符串。

下拉表面与 ContextMenu 共用圆角、padding、颜色、阴影；实现使用 `appearance: base-select`、`::picker(select)`、`::picker-icon`、`::checkmark` 和 anchor-size。支持时显示自定义菜单，picker 最大高度为 min(320px, 视口高度减 16px)，选中项有强调底色和标记，悬停与键盘候选只用中性底色 `--cake-item-hover`，两者不会混淆。单选下拉在缺少 `base-select` 或 `::picker(select)` 且支持 Popover 时自动使用与搜索模式相同的列表，用按钮显示已选项，省去搜索输入。此时 id、className 和 style 作用于可见按钮。方向键移动候选，Home / End 移至首末，Enter 或空格确认，Escape 取消，输入文字按选项前缀定位。

设为 `searchable` 可开启单选搜索，默认关闭，增加 `searchPlaceholder='Search…'` 和 `emptyText='No matching options'`。仍然接受 option / optgroup，不引入 options 数组或 onValueChange。搜索匹配选项的文字和 value，忽略大小写；分组名称显示在选项旁，禁用项不能选择，hidden 项不参与结果。multiple 或 size > 1 时保留原生 select，不开启搜索。

两种 Popover 模式都由原生 select 负责值、name、FormData、required、表单关联和重置。调用 ref.focus() 会聚焦可见触发器。`onChange(event)` 仅在选择变化时触发，event.target / currentTarget 是 select。输入查询不会修改已选值，不支持提交任意文本。ArrowUp / ArrowDown 移动候选，Enter 选择且不提交外层表单；Escape、Tab、失焦或外部点击取消查询并恢复已选文字。中文输入法确认不会提前选择。

搜索模式下，className / style 属于外层容器，id、autoFocus、tabIndex、aria-label、aria-labelledby、aria-describedby、aria-invalid 属于可见输入框；其他原生属性和事件仍属于内部 select。用 Field 的 htmlFor 对齐 id，或提供 aria-label。输入框可选择和复制文字，浮层继承所属 Provider 的主题，在 Dialog 内也可以使用。

占位项使用 `<option value="">请选择</option>` 配合 required；searchPlaceholder 是查询提示，不是选中值。数据加载和虚拟滚动由应用负责，库不提供 filterOption、自定义候选渲染或网络请求。不要给 option 放交互按钮。

### CheckBox

外层 label，内部固定 checkbox input，children 是标签文字。输入类型排除 type / size，增加 `indeterminate=false`。className 属于外层，ref 及其他原生 input 属性属于内部输入。

indeterminate 设置 DOM input.indeterminate，并输出 aria-checked='mixed'；它是混合外观与语义，不等于 checked，也不自动控制全选逻辑。浏览器在用户操作时可能清除 DOM 的混合状态，应用应同步自己的 indeterminate 与 checked 状态。无文字 children 时提供 aria-label。所有主题都用 CSS 绘制未选中底色和配对的勾号 / 横线，深色模式下不会出现浅色系统方块；forced-colors 恢复系统绘制。

### RadioButton

外层 label，内部固定 radio input，children 是标签。无额外状态管理，类型排除 type / size。用相同 name 建立原生组；每项设置不同 value。原生浏览器负责组内互斥和键盘方向切换。绘制策略与 CheckBox 相同，圆点使用强调区前景。没有单独的 RadioGroup 导出，语义分组可使用 GroupBox。

### Switch

外层 label，内部固定 checkbox input 并带 role='switch'。children 是标签，类型排除 type / size。沿用 checked / defaultChecked / onChange，参与 FormData，没有独立的 onCheckedChange。使用原生 disabled，不仅仅改透明度。滑块与轨道始终不透明且至少 3:1，颜色来自 `--cake-switch-fill` / `--cake-switch-thumb` 与未选中的 `--cake-switch-off-fill` / `--cake-switch-off-thumb`；forced-colors 使用系统色。

### Slider

固定 `input type='range'`，类型去掉 type。支持原生 min、max、step、value、defaultValue、onChange、ref。默认数值范围由浏览器决定，建议业务中明确指定。没有 marks、双滑块、值提示或自动格式化；用旁边的 output / 文本显示值，并提供可访问名称。

轨道和滑块由组件样式绘制，未填充部分使用 `--cake-track`，填充部分与滑块使用 `--cake-switch-fill`。组件把当前比例写入 input 的 `--cake-slider-ratio`（0 到 1），支持 SSR 首屏、受控更新、用户拖动和表单重置；不要在 style 中覆盖这个变量。onInput 在内部更新后调用。

### Form

原生 form，支持提交、重置、校验、原生属性和 ref。默认单列，直接子项间距 24px。可组合 Field 和 FormSection。可选 `noWrap` 默认 false；开启时标签、分区标题及说明保持单行，过长内容可在表单内横向滚动。多行输入仍可编辑多行文本。

```tsx example=form-layout
import { ComboBox, Field, Form, FormSection, TextBox } from '@a1knla/cakeui'

export function SettingsForm() {
  return (
    <Form aria-label="运行设置" noWrap>
      <FormSection title="运行器">
        <Field label="名称" htmlFor="runner-name">
          <TextBox id="runner-name" name="name" />
        </Field>
        <Field label="默认 Agent" htmlFor="runner-agent">
          <ComboBox id="runner-agent" name="agent" defaultValue="codex">
            <option value="codex">Codex</option>
          </ComboBox>
        </Field>
      </FormSection>
    </Form>
  )
}
```

### FormSection

原生 section，必填 `title: ReactNode`，输出 h3 与 children。标题与字段共用同一列的起止边线，标题和直接子项之间间距 16px。默认由标题提供可访问名称，可覆盖 aria-label / aria-labelledby，ref 指向 section。

### Field

原生 div 容器，必填 `label: ReactNode`、`htmlFor: string`，可选 description / error。渲染 label、children、说明节点。非空 error 优先于 description，说明节点 id 为 `${htmlFor}-help`，错误说明带 role='alert'。

不会克隆 children，不生成输入 id，不自动添加 aria-describedby / aria-invalid，也不自动验证。调用方必须将 htmlFor 与输入 id 对齐，并显式关联说明。输入需要必填时，required 放在输入上；Field 没有 required 扩展属性。

### GroupBox

原生 fieldset，必填 `label: ReactNode` 用作 legend，children 为分组内容。disabled 使用原生 fieldset 的禁用规则，ref 指向 fieldset。默认无边框，以 `--cake-hover` 底色和 medium 圆角分区，legend 位于内容流顶部而不是压在边框上。布局和每个控件的标签仍由调用方负责。

### Tabs

原生 div，结合内部 context 管理选择。`defaultValue=''`，可选受控 value 与 `onValueChange(value: string)`，`orientation='horizontal'`，也支持 vertical。没有自动选择第一个标签的逻辑，必须提供一个实际存在且可用的初始 value，否则所有面板可能隐藏、所有标签不在普通 Tab 顺序中。

受控模式必须在回调中更新 value；非受控模式由内部状态维护。只有值变化才调用 onValueChange。value 应在同组内唯一且稳定，数据移除或禁用当前标签时由应用选取新的合法值。用 React useId 隔离不同组的 DOM id，支持嵌套。

### TabList

原生 div，必须放在 Tabs 中，输出 role='tablist' 与 aria-orientation。提供 aria-label 或 aria-labelledby。横向 Left / Right，纵向 Up / Down，Home / End 选首尾；跳过原生 disabled 项并循环，横向考虑 RTL。键盘移动焦点时会同时激活新标签。自定义 onKeyDown 先执行，preventDefault 可阻止内置导航。标签过多时可横向滚动，滚动条默认隐藏。

### Tab

原生 button，必填 `value: string`。必须放在 Tabs 作用域内，通常作为 TabList 的子项。组件固定 type='button'、role='tab'、关联 id 和 ARIA，只有活动且未禁用标签的 tabIndex 为 0。onClick 先执行；未 preventDefault 时请求更新 Tabs 的值。

### TabPanel

原生 div，必填 `value: string` 与对应 Tab 匹配，必须放在 Tabs 中。组件固定 role='tabpanel'、tabIndex=0 和关联 ARIA。非活动面板通过 hidden 隐藏但保留挂载，内部状态、effect 和数据订阅仍然存在。若业务需要卸载，应由应用自行条件渲染。不要用 CSS display 强行覆盖 hidden。

### Breadcrumb

原生 nav，内部生成 ol，children 应为 BreadcrumbItem。默认 aria-label='Breadcrumb'，可替换为本地化名称。没有路由状态和链接生成逻辑，ref 指向 nav。

### BreadcrumbItem

原生 li，无扩展属性，放在 Breadcrumb 中。链接由 children 中的原生 a 或路由 Link 提供，当前项自行设置 aria-current='page'。href 属于链接，不属于 BreadcrumbItem。

### Pagination

原生 nav，必填 `page: number`、`count: number`、`onPageChange(page: number)`。count 是总页数，不是条目总数；页码从 1 开始。可选 previousLabel='Previous page'、nextLabel='Next page'、pageLabel 默认生成 'Page N'；nav 默认 aria-label='Pagination'，均可本地化。

显示首尾页、当前页及前后相邻页，在间隔处显示省略号。count 向下取整并至少为 1，非有限数按 1；page 向下取整后约束到有效范围，非有限数按 1。这仅修正显示与点击计算，不会主动回调修正应用传入的状态。当前页按钮仍可点击；边界处上一页 / 下一页禁用。没有 pageSize、total、默认页或内置数据切片。空数据时是否隐藏分页由应用决定。

### ListView

原生 ul，带圆角表面、1px 内边线和 4px 内间距；列表项在悬停时显示圆角底色。children 使用 ListItem，ref 指向 ul。不是 listbox，没有选择、拖动、虚拟化或键盘选中管理。数据渲染使用应用自己的 map。

### ListItem

原生 li，只负责一项的布局。把动作放在内部 Button 或 a 上；不要仅添加 onClick 就假设 li 有按钮语义。没有 selected 属性和 onSelect 选择模型。

### Table

真正的 table，没有额外包裹层，ref 指向 HTMLTableElement。接受原生 caption、colgroup 及下列结构组件。需要水平滚动时由应用在外层添加 overflow 容器。没有 columns、dataSource、rowKey、排序或选择配置。使用 `border-collapse: separate`，默认只有表头下方一条分隔线，数据行靠间距与悬停底色区分，悬停底色两端带圆角；需要行线时在单元格上设置 border-bottom，tr 上的 border 不生效。

### TableHead

原生 thead，通常包含 TableRow，无额外属性。它是表头分组，不是单个表头单元格。

### TableBody

原生 tbody，通常通过数组 map 渲染 TableRow。空态由应用用 TableRow / TableCell + colSpan 表达；没有 loading 或 emptyText 属性。

### TableRow

原生 tr，children 为 TableHeader 或 TableCell。React key 由调用方设置。行交互、选中态和数据对象由应用负责。

### TableHeader

原生 th，`scope='col'`。行标题可传 scope='row'，支持 colSpan / rowSpan / aria-sort。需要排序时在其中放 Button，应用排序数据并维护 aria-sort；本组件不会自行排序。

### TableCell

原生 td，支持原生跨行跨列属性，children 可自由组合。不要把 div 直接放到 tr 代替 td。

### Avatar

原生 span，必填 name，可选 src、`size='medium'`、`shape='rounded'`、children。默认显示圆角方形，设置 `shape="circle"` 显示圆形。三种尺寸均支持两种形状，图片和占位内容共用相同的外轮廓。

外层默认 role='img'、aria-label=name，图片 alt 为空。未提供图片或加载失败时优先显示 children，未传 children 时取去除首尾空格后的名称前两个字符并转为大写。更换 src 可以加载新图。ref 指向外层 span。

### Dot

原生 span，`tone='neutral'`。没有 aria-label 时默认 aria-hidden，适合作为装饰；有 aria-label 时默认 role='img' 并暴露名称。表达重要状态时同时提供文字，避免仅靠颜色区分。

### Tag

原生 span，`tone='neutral'`。可选 onRemove，存在时显示内部移除按钮；removeLabel 默认 'Remove'，建议提供如“移除文档标签”的具体名称。onRemove 仅通知应用，组件不会自行删除或隐藏。外层 ref 指向 span。没有 checked / selected 状态模型。

### Badge

原生 span，`tone='accent'`。children 自行传计数或文字，不自动处理 max、overflowCount、角标定位或隐藏 0。

### Alert

原生 div，`tone='accent'`。默认 danger 使用 role='alert'，其他 tone 使用 role='status'；可用原生 role 覆写。children 自由组织提示正文、图标或操作，不内置 title / description / closable 属性。静态说明若不应播报，可显式选择适当 role。

### ProgressBar

原生 progress，`max=100`。传 value 表示确定进度，省略 value 为不确定进度。应用负责数值和任务状态。提供 aria-label 或 label；不要只依靠视觉进度传达名称。没有 status / percentage / showText 属性。

### Spinner

原生 span，`size='medium'`。默认 role='status'、aria-label='Loading'，可用原生属性替换或本地化。只提供旋转指示，不负责遮罩、loading 状态切换或内容禁用。纯装饰时可 aria-hidden，附近另有状态文字时避免重复播报。

### Skeleton

原生 span，默认 aria-hidden=true。用 style / className 指定所需宽高、圆角；没有 count / rows / loading Props。加载结束后由应用切换为真实内容。减少动态效果时关闭持续脉冲。

### HoverTips

必填 content: ReactNode 和单个 `ReactElement<{ 'aria-describedby'?: string }>` children；可选 `delay=180` 毫秒、`placement='top'`（top / bottom）和 className。className 作用在外层 span，没有通用原生属性或 ref 透传。

渲染外层 span 与原生手动 Popover，提示 role='tooltip'。克隆唯一子元素，将生成的说明 id 合并到其 aria-describedby，不增加额外的 Tab 停靠点。子组件必须将该属性传到实际可聚焦元素；不要传纯文本、数组或不能接收此属性的 Fragment。禁用按钮无法正常接收键盘焦点，需要额外的可聚焦帮助入口。

悬停按 delay 打开，焦点或点击立即请求打开，离开使用 100ms 宽限，光标可进入提示层阅读，Escape 关闭。顶部空间不足时显示在下方；水平与垂直位置限制在视口 8px 边距内。单个 DOM 触发元素以自身边界居中，不把它的 margin 当作可视宽度；自定义组件产生多个 DOM 元素时按包装层定位。提示文字的 letter-spacing 为 normal，避免继承触发标题的字距。与触发元素间距由 `--cake-tip-offset` 控制，舒适密度 8px、紧凑密度 6px；紧凑提示为 12px / 1.45 行高、6px 9px padding、最大宽度 220px。滚动和 resize 重新定位。内容应为简短说明，不放表单、链接或其他必须操作的控件；它不是通用交互 Popover。

### WhatsThis

必填 children 为说明，可选 label='More information'，无通用 DOM Props。生成一个问号按钮并用 HoverTips 包裹。label 是按钮的无障碍名称，不是提示内容，可本地化为“关于同步方式”。帮助文字放 children。

### Dialog

原生 dialog，必填 `open: boolean`、`onOpenChange(open: boolean)`、`title: ReactNode`；可选 description、footer、`closeLabel='Close'`、`closeOnBackdrop=true`、`initialFocus: RefObject<HTMLElement | null>`。其余 Props 来自去掉 open / title / ref 的原生 dialog 类型。

open 是受控状态，应用必须接受关闭请求并更新状态。组件使用 showModal / close，保留原生顶层、背景 inert 与焦点恢复。标题始终渲染为 h2 并与 dialog 关联；description 存在时由组件关联说明 id。组件内部有标题栏、关闭按钮、正文与可选 footer；不提供 footer 默认保存操作。默认圆角 32px，可通过 --cake-radius-dialog 配置，两种密度相同。正文在高度受限时内部滚动，标题和 footer 不跟随滚动。打开与关闭仅对 dialog 和遮罩使用透明度过渡，不移动或缩放点击目标，关闭过渡依赖浏览器对 `overlay` / `allow-discrete` 的支持，不支持时直接消失；open 状态、close 事件和焦点恢复不等待过渡。

初始焦点顺序：initialFocus.current；其次 autofocus 或 data-cake-autofocus='true'；其次正文内第一个未禁用 input / select / textarea / button；没有指定目标时保留浏览器初始焦点行为。目标必须位于 dialog 内；组件设置初始焦点时使用 preventScroll，不因聚焦而改变正文滚动位置。初始目标不可聚焦或被隐藏时应由应用修正，不把任意 div ref 当成可聚焦目标。

Tab / Shift+Tab 在可用停靠点间约束；Escape 触发原生 cancel，调用方 onCancel.preventDefault 可阻止关闭请求。右上角关闭按钮请求 onOpenChange(false)。遮罩点击默认关闭，并检查按下是否发生在遮罩，避免从正文拖拽选择到外面时误关。closeOnBackdrop=false 仅关闭遮罩行为，不关闭 Escape 或标题栏按钮。onClick.preventDefault 可阻止内置遮罩关闭。

正文不会在 open=false 时卸载，表单值与子组件状态可保留。需要每次重置时由应用改变 key、调用 reset 或更新受控状态。保存按钮在 footer 且 form 在正文时，使用原生 form='表单id' 与 type='submit' 关联。重要错误应在当前 Dialog 内呈现，不依赖被模态层遮挡的全局 Toast。

### ContextMenu

原生 div 触发区域，加一个保留在本 DOM 子树内的顶层 Popover。必填 `menu: ReactNode`、`menuLabel: string`，children 为触发区域；`interactive=false`。其余 Props 来自不带 ref 的 div。没有 open / onOpenChange / placement / items 属性。

触发区域默认 tabIndex=0、aria-haspopup='menu'；提供 aria-label 或其他清晰名称以说明用途。将希望一起下陷的完整区域放在 ContextMenu 内，而不是只包裹一小段文字。Popup 通过顶层显示，不会因普通 overflow 容器裁切，不 portal 到 body，因此继承当前主题。

普通模式：在 contextmenu 事件时打开，通常来自右键或系统等价操作；Shift+F10 和 Menu 键可在聚焦区域时打开。鼠标坐标或触发区左上角附近定位，并限制在视口至少 8px 边距内。打开时聚焦首个非 disabled MenuItem；没有项目时聚焦菜单容器。两种模式均使用 popover='manual'，由组件处理外部 pointerdown、键盘、祖先滚动、resize、窗口失焦与文档隐藏时的关闭，避免 Linux 在 contextmenu 之后的同次右键松开立即触发原生轻关闭。程序化打开其他 Popover / Dialog 不自动关闭此菜单。

Interactive 模式的准确状态规则：

| 输入事件 / 松开位置                                | 菜单与动作                                         | 区域按压反馈             |
| -------------------------------------------------- | -------------------------------------------------- | ------------------------ |
| 区域内右键按下（mousedown，button=2）              | 立即打开，焦点放在菜单容器，不预选第一项           | 整个区域开始下移 1px     |
| 仍按住右键，光标移动                               | 根据实际悬停显示项目反馈，不执行业务回调           | 保持下陷                 |
| 右键松开在本菜单可用 MenuItem 或其内部元素         | 关闭菜单，然后通过该按钮的 click 调用 onClick 一次 | 恢复                     |
| 松开在空白、分隔线、禁用项、菜单外                 | 不选择项目，菜单保持打开                           | 恢复                     |
| Escape / Tab                                       | 关闭并恢复之前焦点                                 | 恢复                     |
| 后续点击菜单外、触发区域祖先实际滚动、resize       | 关闭                                               | 恢复                     |
| 窗口失焦或文档隐藏                                 | 关闭                                               | 恢复                     |
| pointercancel，或后续 mousemove 表明右键已不再按住 | 取消残留按压状态                                   | 恢复；不因此自动选择项目 |

下陷曲线与默认 Button 完全相同：transform translateY(1px)，fast 默认 150ms，ease 默认 cubic-bezier(0.29, 0, 0, 1)。浮出的菜单保持定位，不随触发区域下移。减少动态效果时保留反馈结果，但过渡时间为 0。

松开命中判断基于 `document.elementFromPoint(clientX, clientY)`，不依赖原始事件 target、鼠标捕获对象或键盘焦点。只执行当前菜单内的 HTMLButtonElement role='menuitem'，排除 :disabled 和 aria-disabled='true'。真正禁用菜单项请使用 disabled：键盘导航和普通点击依靠原生 disabled，单独 aria-disabled 不会自动阻止所有动作。

Interactive 使用 popover='manual' 来管理关闭时机，并吞掉同次手势后续的原生 contextmenu / auxclick，防止选择后再次弹出系统菜单。右键松开选择始终关闭，即使 MenuItem.onClick 里 preventDefault。普通左键点击或键盘选择仍允许 preventDefault 保持打开。右键松开调用的是按钮 click，业务处理请放 onClick，不要要求该 click 的 button=2 才处理。

两种模式都支持 Up / Down 循环、Home / End、600ms 内的键入前缀检索、原生 Enter / Space 激活、Escape / Tab 关闭。Tab 是关闭并恢复焦点，不是在菜单项之间逐个 Tab。普通选择后恢复打开前的焦点；祖先滚动、resize、外部点击等消失路径不应被应用当成统一的 focus 回调。

触发区的 onContextMenu / onKeyDown 在内部操作之前执行，可 preventDefault 阻止对应默认行为。onMouseDown.preventDefault 可以阻止 Interactive 的按下打开；若想完全禁止所有打开路径，还需处理后续 contextmenu 与键盘事件。组件仅提供单层菜单，不支持子菜单、受控打开、菜单复选项或鼠标手势拖放。触屏用户应有可见的等价操作入口，不仅依赖右键。

### MenuItem

原生 button，可选 `shortcut: ReactNode`、`danger=false`，children 是项目内容。固定 type='button'、role='menuitem'、tabIndex=-1。用于 ContextMenu.menu 内，原生 disabled 会禁用交互。

onClick 先执行；未 preventDefault 时通过内部 context 请求关闭菜单。在 Interactive 的右键松开路径中，关闭已在 click 前发起，因此 preventDefault 无法保留菜单。shortcut 只是显示文字，不注册键盘快捷键；danger 只是危险操作样式，不执行确认、删除或权限校验。用同一个业务函数连接菜单项、快捷键和其他可见按钮。

### MenuSeparator

原生 div，固定 role='separator'，放在 ContextMenu.menu 的项目之间。不是可选中项，Interactive 松开在此处不会触发动作或关闭菜单。

### Toast

原生 div 状态通知，必填 open / onOpenChange；`duration=4500` 毫秒、`tone='success'`、`closeLabel='Dismiss'`。类型不含 ref。默认 role='status'、aria-atomic=true，danger 使用 aria-live='assertive'，其他为 polite。

单条受控通知，duration<=0 不自动关闭。悬停或焦点进入暂停，离开后按剩余时间继续。open 或 duration 改变会重置计时；仅更换 children 不会重置剩余时间，需要新一轮完整展示时可以改变 key 或重新开启。关闭按钮与计时器请求 onOpenChange(false)，应用更新 open。

默认固定在视口末端与底部，留出至少 16px 和设备安全区。短消息按内容宽度展示，长消息在 400px 与可用视口宽度内折行，关闭按钮靠末端，使用普通 z-index，不使用原生顶层或 portal。多个实例会重叠；队列、去重、位置编排和批量关闭由应用负责。open=false 保留空状态容器、卸载通知正文。不要将 Toast 当作必须被确认的 Dialog。

### Accordion

原生 div 排版容器，无扩展属性。children 使用 AccordionItem。不管理受控展开值，不自动限制同时打开一项。

### AccordionItem

原生 details，必填 `title: ReactNode` 替代原生字符串 title，用于内部 summary。支持原生 open、onToggle、name、ref。正文位于内部 div；summary 已带折叠箭头，最后一项不绘制底部分隔线。浏览器支持 `::details-content` 与 `interpolate-size` 时展开和收起带高度过渡，否则立即切换。浏览器支持时，用相同 name 的 details 实现互斥组，Accordion 自身不模拟该功能。没有 defaultOpen / onOpenChange 属性；需要受控同步时按原生 onToggle 读取 currentTarget.open。

### LogView

原生 div，`follow=true`，类型不含 ref。默认 role='log'、aria-label='Logs'、aria-live='polite'、aria-relevant='additions text'、tabIndex=0。可用原生属性本地化或调整播报。默认高度 220px，最小高度 80px，overflow auto，日志文字可选择复制。

组件在 children 或 follow 变化时，仅当内部记录认为用户位于底部才滚到末尾。scroll 事件用底部剩余距离 <24px 判断是否在底部；用户向上翻阅后暂停跟随，滚回底部恢复。onScroll 在内部记录之后调用。follow=false 禁用自动跟随；改回 true 并不会无条件强行回到底部。

没有虚拟滚动、最大条数、自动清空或过滤 Props。大量日志由应用限制保留量或窗口化，避免无限堆积 DOM。实时区域高频播报策略也由应用决定。

### LogEntry

原生 div，可选 time、dateTime、`level='info'`，level 为 info / success / warning / error / debug。渲染 time、级别、正文三个部分。info 与 debug 的级别文字使用辅助色，success / warning / error 使用对应状态色。time 是显示字符串；dateTime 写入 time.dateTime 和 title；children 为内容。不会解析日期、补充当前时间、国际化级别或省略相邻重复时间。省略 time 会保留时间列布局，适合应用自己合并连续相同时间的显示。

## 4.1 HTML 幻灯片组件

本节的 21 个组件及其 Props 均从 `@a1knla/cakeui/presentation` 导入，不从基础入口导出。它们为排版、逐页演示和讲义阅读提供 UI，不包含编辑器、Markdown 解析、远程字体、自动播放、演讲者备注窗口或 RN 实现。内容通过 JSX 组合；除 SlideReport 以外，原生 DOM 属性、事件和 React 19 ref 指向各组件的外层元素，下面明确列出的属性替代对应原生属性。

Gallery：`/?page=presentation`；独立示例：`/slides.html`，可接受 `theme=blue|pink|gold`、`mode=light|dark|system` 查询参数。在这两个示例的工具栏可选「原字体」或「得意黑」，也可右键画布或聚焦后按 Shift + F10，在「标题字体」子菜单中切换。示例站点会在本地记住选择。普通 SlideDeck 保持宿主的右键行为。SlideReport 的可选 URL 与存储行为见下文。

### SlideReport

中文汇报播放器，基于 SlideDeck。独立示例见 `/report.html` 与 `demo/report.tsx`。报告只需导入 `presentation/report.css`，它包含基础幻灯片样式、豆沙主题、得意黑 Smiley Sans 字体和 16∶9 打印规则。普通 `presentation/style.css` 不含报告扩展。经典脚本版的完整 CSS 包含报告版式，标题字体取决于本机字库，纸张由宿主指定。

```tsx example=slide-report
import { createRoot } from 'react-dom/client'

import { SlideReport, type SlideReportPage } from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/report.css'

const pages: SlideReportPage[] = [
  { id: 'start', type: 'cover', title: '年度回顾', subtitle: '2027', pageNote: '先请大家看地图。' },
  {
    id: 'routes',
    type: 'rows',
    section: '路线设计',
    title: '步行路线',
    label: '春季试走',
    rows: [
      ['起点', '从车站东口出发。'],
      ['终点', '步行至图书馆。'],
    ],
    notes: '解释为什么调整起点。',
    sources: [{ title: '试走记录' }],
  },
  {
    id: 'detail',
    parentId: 'routes',
    type: 'table',
    title: '路线对照',
    headers: ['路段', '参照物'],
    rows: [
      ['车站', '天桥'],
      ['河岸', '红砖塔'],
    ],
  },
  { id: 'end', type: 'closing', title: '谢谢' },
]

createRoot(document.getElementById('app')!).render(
  <SlideReport standalone storageKey="walk-2027" pages={pages} period="2027" author="编辑组" role="路线设计" />
)
```

- `pages` 是只读的 SlideReportPage 数组。各页必填唯一非空 `id`、`title` 和 `type`。用 `parentId` 指向上级，可多层嵌套。同层按输入顺序排列。重复 ID、缺失父页或循环会抛错。平铺播放、阅读、目录和打印按树的先序遍历，主线页码只统计根页面。
- `title` 提供无障碍名称，默认取首页标题。`period`、`author` 和 `role` 控制顶栏、封面和收尾署名。`className` 作用在组件外层。每页可选 `section`、`label`、`project`、`description`、`accentTitle`、`evidenceNote` 和 `className`。长内容可尝试 `density="compact"`，也可选 normal 或 spacious。版式不会自动缩小长文，请在目标视口预览。
- `type` 可选 cover、agenda、quarter、part、chapter、timeline、visual、steps、compare、table、case、talk、works、rows、stats、split、discussion、scope、closing、evidence、trend、bars、chart 和 custom。具体字段见 SlideReportPage。rows 接受标题与说明的二元组，table 接受 headers 与单元格数组。trend 用 rows 传入 [短标签, 数值]，bars 用 rows 传入 [短标签, 数值一, 数值二, …]，series 按列命名，最多四个系列。图表接受非负数或对应数字字符串，可指定 unit 和 caption，窄屏阅读会显示逐项数据表。建议每页不超过 12 个短标签。chart 接收外部绘制的 React 节点。custom 的 content 可嵌入任意 JSX，hideHeader 可隐藏统一页标题。
- visual 页面通过 `image` 传入本地图片 URL 或 `assets` 中的键，`imageAlt` 必填，支持点击放大和可选标注。`pageNote` 是可拖动便签，手柄聚焦后方向键微调、Shift 加速、Home 复位。演讲说明 `notes` 与引用 `sources` 从“当前页来源”查看。引用可用对象或根级 sources 映射中的键。
- `standalone` 默认为 false。启用后接管初始焦点和 URL 片段，按页 ID 定位，优先于 `defaultPageId`。打印使用命名纸张 320mm × 180mm 并隐藏控件和便签。嵌入网页时默认保留宿主的路由、边距和焦点。`onPageChange(id)` 在初次定位和当前页改变时触发。
- `defaultPlayback` 默认 tree，另可选 flat。`defaultTheme` 默认 dousha，另可选 blue、pink、gold。`defaultTitleFont` 默认 smiley，另可选 original。`defaultNotesVisible` 默认 true，进入全屏会收起便签。计时器 `timerMinutes` 默认 20，传 false 可关闭。可选 `storageKey` 为每份报告设置不同的键，配色、字体、播放方式和便签位置存于 localStorage，计时存于 sessionStorage。无键或浏览器禁用存储时仍可操作。
- 右键或 Shift + F10 打开菜单，触屏用顶部演示菜单。左右、Page Up / Down、Shift + 空格与空格在同层翻页，Home / End 到同层首尾，上下沿树遍历。平铺模式逐页经过全部子页。窄屏默认连续阅读。树形侧栏展示静态缩略图，交互控件在主画布上使用。

### SlideDeck

原生 div，默认 role=region、aria-label='Presentation'、tabIndex=0，建议传具体 `aria-label`。ref 指向该 div，可以调用 `focus()`。内部依次为 stage、每页 group 包装、可选导航控件、可选全屏错误提示。

| 属性                              | 默认值                       | 说明                                                                                                                |
| --------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| index / defaultIndex              | undefined / 0                | 从 0 开始的页索引；index 为受控值，defaultIndex 只用于初始化                                                        |
| onIndexChange                     | undefined                    | `(index: number) => void`，用户请求不同页时调用；受控模式需要应用回写                                               |
| view                              | presentation                 | presentation 固定画布逐页播放；document 连续阅读                                                                    |
| ratio                             | 16:9                         | `SlideRatio = '16:9' \| '4:3' \| '16:10'`，Slide 可单独覆盖                                                         |
| theme / mode                      | blue / light                 | 八种 ThemePreset；light / dark / system，system 用 CSS 媒体查询                                                     |
| config / accentColor / foreground | undefined / undefined / auto | ThemeConfig 优先；accentColor 启用单色；foreground 为 auto / light / dark                                           |
| keyboard / controls               | true / true                  | 启用区域内快捷键 / 底部按钮；document 不启用翻页快捷键或按钮                                                        |
| focusIndicator                    | outline                      | outline / none；只控制 deck 根节点焦点描边，不影响 tabIndex、ref.focus、键盘和文本选择；嵌入自有演示外壳时可设 none |
| loop                              | false                        | 前后翻页到边界时是否循环；Home / End 仍跳首尾                                                                       |
| fullscreen                        | true                         | 是否显示全屏按钮；只影响内置按钮                                                                                    |
| labels                            | 英文文案                     | 部分覆盖 SlideDeckLabels；键为 previous、next、enterFullscreen、exitFullscreen、fullscreenUnavailable、empty、slide |
| onFullscreenError                 | undefined                    | 全屏 Promise 拒绝时收到原始错误；同时显示 labels.fullscreenUnavailable                                              |

npm 和 CDN 的 SlideDeck 都自带逐页展示、连续阅读布局、比例适配、上一页 / 下一页、页码、键盘翻页和全屏。默认逐页、16:9、显示导航与全屏按钮。`view` / `ratio` 的切换按钮，以及按章节名称跳页的列表不内置；Gallery 使用页面状态和按钮分别更新 `view`、`ratio`、`index`。复制最小示例会得到内置控件，不会自动包含 Gallery 顶部工具栏或下方章节列表。需要同样的控制区时，参见第 5 节的受控示例，通过 `index` / `onIndexChange` 与外部控件共享页码。

children 只接受直接的 Slide、它们的数组、任意层 Fragment，以及 null / false 等条件空值；其他元素或文本会抛错。不要传内部返回 Slide 的自定义组件；可调用返回 Slide 数组的普通内容组合函数。给动态页使用稳定 key。嵌套交互内容直接放在 Slide 内。

索引会截断成整数并限制到现有页范围；NaN / Infinity 按 0 处理，空集合显示“无页面”文案及 0 / 0，导航禁用。children 缩减或外部 index 越界只修正显示，不主动回调；非受控原值保留，页数恢复后可重新显示该原值。控制 props 不应在同一生命周期切换受控 / 非受控模式。

演示模式始终挂载所有页面，非活动页包装设置 aria-hidden、inert 和 display:none；内部状态、effect、订阅、音视频仍存在，媒体暂停由应用管理。翻页隐藏包含焦点的页面时，将焦点回收到 deck；焦点位于其他区域时不抢焦点。阅读模式全部可访问。包装的 role=group、aria-roledescription=slide、名称包含页码与 Slide 的 aria-label。内置计数器通过 polite status 宣告当前页；controls=false 时应由应用提供需要的页码提示。

只有焦点位于当前 deck 内时处理 ← / →、PageUp / PageDown、Space / Shift+Space、Home / End。不安装全局键盘监听；忽略 Ctrl / Meta / Alt 组合、内层 deck、表单控件、button、a、可编辑区域、常见交互 role、音视频和 pre。消费方的 onKeyDown 先执行，可 preventDefault 阻止翻页；自定义交互组件应在自己的键盘处理中阻止冒泡或 preventDefault。导航按钮聚焦时保留原生 Space / Enter 激活行为。

全屏只由点击按钮请求，退出由按钮或浏览器 Escape 负责，fullscreenchange 同步按钮状态。不支持或权限禁止时禁用按钮；请求被拒绝时显示提示并调用错误回调，不抛出未处理 Promise。iframe 需要宿主允许 fullscreen。全屏使用当前 deck 根节点，画布按所选比例适配视口；不会锁定键盘、横屏方向或浏览器缩放。

### SlideNavigator

原生 nav，ref 指向 HTMLElement，默认 aria-label="Slide navigation"。受控 `index: number` 和 `onIndexChange: (index: number) => void` 必填；索引从 0 开始，越界会限制在现有范围，非有限数按 0 处理。children 的每个非空直接子项是一个按钮标签，可用带 key 的 JSX 数组；标签内不要放交互元素或 Fragment 分组。组件不读取 SlideDeck 或业务数据，应用决定每个标签对应单页还是章节。

当前项居中、放大 1.08 倍，以 aria-current="step" 标记。前后各两项逐级弱化，其他项透明、inert、aria-hidden 且不进入 Tab 顺序；边界不循环。只有 index 改变才移动数轴，过渡为 250ms cubic-bezier(0.29, 0, 0, 1)，减少动态效果偏好下取消过渡。长标签截断，当前项最多两行，辅助技术可读取完整名称。按钮可点击，← / →、Home / End 请求切换并在受控值更新后跟随焦点；先调用原生 onKeyDown，preventDefault 可取消。消费的按键阻止冒泡，避免同时驱动外层 Deck。

可选 `context: ReactNode` 放在数轴下方，适合当前进度、子页路径与侧栏说明。由应用提供语言和层级信息；组件不自动推断总页数。树形演示将 index 绑定到根节点序号，进入子页时仅更新 context，数轴保持位置。独立使用时主题 CSS 变量有蓝色回退；放在 Deck 外时可在公共父节点或自身传入 presentation 变量。打印隐藏整个导航。

### SlideTree

原生 nav，默认 aria-label="Slide tree"，ref 指向 HTMLElement；内部用 ul 保留实际嵌套列表语义，children 使用 SlideTreeItem。它是缩略图目录导航，不使用需要完整 treeview 选择模型的 role="tree"。每个节点仍是原生按钮，支持 Tab、Enter、Space。可选 `labels` 的 expand / collapse 覆盖展开、收起按钮的英文可访问名称。

节点聚焦时，↑ / ↓、Home / End 在可见且未禁用的节点间移动焦点；→ 展开节点或进入首个子节点，← 收起节点或返回父节点。这些按键不切换当前页面；Enter / Space 或点击调用节点的 onClick，由应用导航。先调用原生 onKeyDown，可 preventDefault 取消内置行为；消费的按键停止冒泡，避免同时触发外层幻灯片快捷键。

外部导航改变 current 节点时，自动请求展开它的祖先，并只滚动组件内部，使当前项进入可见范围；不抢走外部焦点。不限制侧栏宽度，也不按深度增加列。CSS 变量 `--cake-slide-tree-max-height` 默认 none，可限制高度后垂直滚动；`--cake-slide-tree-indent` 默认 16px，加上连接线侧的 8px 缩进，逐层减少子节点宽度与缩略图尺寸。字体不随深度缩小。使用足够的容器宽度容纳实际层数。展开与收起立即生效，不播放页面位移或缩放动画，打印隐藏整个导航。

### SlideTreeItem

组合节点，返回 li，内部一行包括可选展开按钮与主按钮，后接 children 对应的嵌套 ul。原生 button 属性、事件、className、style 和 ref 均指向主按钮；`label: ReactNode` 必填，`thumbnail?: ReactNode` 为可选 16:9 缩略图内容，二者都不应包含交互元素。children 应为嵌套 SlideTreeItem，可按 JSX 数组递归组合，不需要业务数据 schema。

`current=false` 在主按钮设置 aria-current="page" 和选中样式。选择由应用 onClick 管理；折叠箭头单独控制展开，不触发主按钮 onClick。`expanded?: boolean` 为受控展开值，`defaultExpanded=true` 为非受控初值，`onExpandedChange?: (expanded: boolean) => void` 响应展开请求；受控方必须回写状态，包括外部导航的祖先展开请求。没有 children 时不显示箭头。收起后内容仍挂载，hidden 隐藏嵌套列表；焦点原本在后代中时收回主按钮。主按钮的 aria-expanded / aria-controls 与展开按钮同步。展开按钮不进入 Tab 顺序，键盘通过主按钮的左右方向键操作。

```tsx example=presentation-tree
import { useState } from 'react'

import { SlideTree, SlideTreeItem } from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/style.css'

export function ChapterTree() {
  const [page, setPage] = useState('overview')
  return (
    <SlideTree
      aria-label="章节页面"
      labels={{ expand: '展开子页', collapse: '收起子页' }}
      style={{ width: 232, maxHeight: 500 }}
    >
      <SlideTreeItem label="01 Overview" current={page === 'overview'} onClick={() => setPage('overview')}>
        <SlideTreeItem
          label="01.1 Example"
          thumbnail={<img src="/example.png" alt="" width="100%" />}
          current={page === 'example'}
          onClick={() => setPage('example')}
        >
          <SlideTreeItem label="01.1.1 Details" current={page === 'details'} onClick={() => setPage('details')} />
        </SlideTreeItem>
      </SlideTreeItem>
    </SlideTree>
  )
}
```

### SlidePlaybackMenu

原生 div，role="group"、默认 aria-label="Playback"；ref 与原生属性指向 div，不接受 children。`value?: 'flat' | 'tree'` 为当前模式，不传时都不选中；`onValueChange` 必填。`labels?: Partial<Record<'flat' | 'tree', string>>` 覆盖默认 Flat playback / Tree playback。

内部是两项 menuitemradio 按钮和选中勾号；点击包含当前模式在内的任一项会回调。它是菜单内容，必须放进宿主的 role="menu"，由宿主管理打开、关闭、方向键与焦点恢复。组件不安装快捷键、不创建弹层，也不改变 Deck 或持久化状态。flat / tree 的具体排版与遍历由应用维护，两种模式可以共享同一内容树。

```tsx example=presentation-navigation
import { useState } from 'react'

import { Slide, SlideDeck, SlideNavigator, type SlidePlayback, SlidePlaybackMenu } from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/style.css'

export function ChapterSlides() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <SlideNavigator index={index} onIndexChange={setIndex} context={`${index + 1} / 2`}>
        <span>01 Overview</span>
        <span>02 Results</span>
      </SlideNavigator>
      <SlideDeck index={index} onIndexChange={setIndex} focusIndicator="none">
        <Slide aria-label="Overview">Overview</Slide>
        <Slide aria-label="Results">Results</Slide>
      </SlideDeck>
    </>
  )
}

// Render inside your menu host; the host closes and restores focus in onSelect.
export function PlaybackChoices({
  value,
  onSelect,
}: {
  value: SlidePlayback
  onSelect: (value: SlidePlayback) => void
}) {
  return (
    <SlidePlaybackMenu
      aria-label="播放方式"
      value={value}
      onValueChange={onSelect}
      labels={{ flat: '平铺播放', tree: '树形播放' }}
    />
  )
}
```

### SlideSubmenu

用于现有菜单中的二级菜单。`label: ReactNode` 是触发按钮内容，`children` 放原生菜单项，`menuLabel: string` 是子菜单的无障碍名称；`backLabel='Back'` 控制窄屏返回项，`menuClassName` 设置子菜单弹层 class。原生 button 属性、事件、`className` 与 ref 指向触发按钮，组件固定 type="button"、role="menuitem"、aria-haspopup / expanded / controls；disabled 禁止展开。onClick / onKeyDown / onPointerEnter 可通过 preventDefault 取消默认行为。

触发项点击、Enter / Space、向右键或鼠标悬停展开。子菜单使用原生 Popover，保留在宿主 DOM 树内，可在宿主全屏时显示；向右展开，空间不足向左，两侧均不足时覆盖父菜单部分区域并显示返回项。向上 / 下、Home / End 只移动本层可用菜单项的焦点，单字符可按项目前缀跳转；向左或 Escape 只收起本级并回到触发项。Tab 留给宿主关闭整体菜单。鼠标离开后短暂延迟收起，允许越过弹层边缘；键盘已进入子菜单时不会因指针移开丢失焦点。外部点击、父 Popover 关闭或外部滚动会收起子菜单。打印时隐藏。

组件不保存业务选择，也不替宿主关闭全部菜单。应用在菜单项回调中处理选择与整体关闭 / 焦点恢复。宿主的方向键候选应过滤为 `item.closest('[role="menu"]') === event.currentTarget`，防止把子菜单项混入主菜单；宿主应在关闭时卸载子菜单或关闭父 Popover。必须加载 presentation 样式，配色继承宿主的 `--cake-presentation-*` 变量；纯鼠标菜单也应保留键盘入口。

```tsx example=presentation-submenu
import { SlideSubmenu } from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/style.css'

// Render inside a menu host; onSelect should also close the host and restore focus.
export function TitleChoices({ value, onSelect }: { value: string; onSelect: (value: string) => void }) {
  return (
    <SlideSubmenu label={<span>标题字体</span>} menuLabel="标题字体" backLabel="返回菜单">
      {['Original', 'Display'].map((font) => (
        <button
          key={font}
          type="button"
          role="menuitemradio"
          aria-checked={value === font}
          onClick={() => onSelect(font)}
        >
          {font}
        </button>
      ))}
    </SlideSubmenu>
  )
}
```

### Slide

原生 section，内部有一个 `cake-slide-content` div 承载 children；ref、style、事件与 aria-* 均在 section。`ratio` 默认继承 deck，否则 16:9；`tone='paper'` 可取 paper / accent / inverted；`layout='default'` 可取 default / center / cover。center 垂直居中且文本居中，cover 垂直居中但文本左对齐；存在 SlideFooter 时其自动上边距会把页脚推到底部。可单独使用，不强制放入 SlideDeck，但连续阅读重排和分页由 Deck 提供。

固定比例使用 aspect-ratio；文字、页边距和组件间距通过容器宽度等比例缩放。演示中超出内容区会出现内部滚动；不自动缩字、分页或隐藏超出正文。不要为可读性堆满内容，长页优先拆页。document 模式允许页面增高，在 deck 宽度不超过 640px 时取消固定比例、提高最小字号并将 SlideColumns 变为单栏。

### SlideHeader

原生 header，ref 指向 header。必填 `title: ReactNode` 替代原生 title，`children` 不接受；可选 label、description。内部按顺序渲染可选 label div、h2 SlideTitle、可选 p SlideText（muted）。title / description 内容应适合 heading / paragraph 语义，不嵌套同类块元素；需要不同标题等级时用 SlideTitle 自行组合。

### SlideTitle

原生 heading，ref 为 HTMLHeadingElement。`level=2` 可取 1 / 2 / 3，决定 h1 / h2 / h3；`size='large'` 可取 display / large / medium，分别为 1280px 画布下约 72 / 48 / 35.2px。视觉大小与语义等级独立，封面一般 level=1；children 作为标题内容，不自动截断。

### SlideText

原生 p。`size='body'` 可取 body / lead / small，对应 1280px 画布下 24 / 28.16 / 16px；`muted=false` 控制辅助文字色。接受行内 children、链接、强调等原生内容，不应嵌套 p、列表等块元素。

### SlideFooter

原生 footer，children 放在内容 div；可选 `source`、`page` 为 ReactNode，分别渲染来源和页码 div。默认上边框、自动上边距、16px 基准字号，空间不足时换行。页码由应用传入，不从 Deck 推断；因此独立 Slide 或重排时也应同步维护 page。

### SlideColumns

原生 div，CSS grid。`columns=2` 可取 2 / 3 / 4；`balance='equal'` 可取 equal / wide-left / wide-right，仅两栏时后三项决定 1:1 / 3:2 / 2:3。children 直接成为 grid 项，列数与数据无关；不包装每个孩子，不要求 SlidePanel。普通 div 内容的内部排版由应用自己设置。document 窄屏变为单栏，presentation 保持列数。

### SlidePanel

原生 div，内部 flex column，统一 padding、间距和圆角。`variant='soft'` 可取 soft / outline / accent，分别使用中性底、描边透明底、主题浅底。没有隐式 title/footer API，组合 SlideTitle、SlideText、列表等作为 children。

### SlideList

原生 ul，统一字号、行距和条目间距，无扩展属性。children 使用 SlideListItem 或原生 li；原生 li 不自动获得 SlideListItem 的 marker 样式。需要有序列表时可自行使用原生 ol 与合适的 className，没有 ordered 属性。

### SlideListItem

原生 li，无扩展属性。配合 SlideList，marker 使用强调色；保留 value 等原生属性，但编号是否生效由 ul / ol 的原生语义决定。

### SlideStat

原生 div，必填 `value`、`label`，可选 `detail` 均为 ReactNode；不接受 children。内部三个具名 div 按数值、标签、说明排列，顶部强调线，数值使用等宽数字及封面字号。只显示内容，不计算百分比、趋势、单位或统计结论；应标明数据来源或明确是示例数值。

### SlideFigure

原生 figure，children 放在媒体 div，后接可选 `caption: ReactNode` 对应 figcaption。ref 指向 figure。可容纳 SlideImage、原生 SVG、图表或 video；不加载或修改媒体，不自动把 caption 当作图片 alt。

### SlideImage

原生 img，要求 `alt: string`，装饰图可以显式传空字符串。`fit='contain'` 可取 contain / cover；保留 src、srcSet、sizes、loading、width、height、事件与 HTMLImageElement ref。默认媒体框 16:9，宽高占容器，圆角；可用 style / className 改 aspectRatio、尺寸。contain 保留完整图像，cover 可能裁切；媒体框比例不自动跟随 Deck ratio。默认不懒加载，打印前由应用保证图片已加载。

### SlideQuote

原生 blockquote，保留 `cite` URL 属性，ref 指向 blockquote。children 放入引文 div；可选 `attribution: ReactNode` 渲染 footer。左强调线和大字号用于短引文，不自动添加引号、作者或引用来源，不验证引文真实性。

### SlideCode

原生 pre，ref 指向 pre，默认 tabIndex=0 用于键盘滚动；必填 children:string 渲染到 code，React 转义文本。可选 language 仅为可见标签，不启用语法高亮或执行代码。默认保留空白、允许选择、横向滚动；打印时换行。设置适当 aria-label，长代码可拆页；没有复制按钮或剪贴板服务。

### 幻灯片主题、打印与兼容性

presentation 不读取 CakeProvider 的 Props / density；同页需要一致主题时把同一 config 分别传入两个容器。默认蓝色浅色；仅使用旧三种 theme / mode 时保留原有投影配色（粉色使用更深强调色）。显式 config、accentColor、手动 foreground 或新预设使用通用主题生成器并映射到 presentation 变量；因此显式传入旧预设 config 与旧快捷属性的外观可能不同。紧凑密度不改变幻灯片字号，SlideDeck 不提供设置入口 context。

可通过 Deck 的 className 或 style 设置下表的公开 CSS 变量；不要依赖内部节点深度。Slide 单独使用时有蓝色浅色回退值。每个 Slide 的 cqw 以该页面自身宽度计算，适配外层容器，无需 JS 测量字号。

| 变量                            | 蓝色浅色默认值 / 用途                                                |
| ------------------------------- | -------------------------------------------------------------------- |
| --cake-presentation-paper       | #fdfefe，页面底色                                                    |
| --cake-presentation-ink         | #29313a，正文                                                        |
| --cake-presentation-muted       | #596572，辅助文字                                                    |
| --cake-presentation-surface     | #eef2f6，中性面板 / 代码底                                           |
| --cake-presentation-line        | #c8d2dc，分隔与描边                                                  |
| --cake-presentation-accent      | #3d658f，标题辅助 / 数值 / inverted 背景                             |
| --cake-presentation-accent-soft | #d6e7f7，accent 页面和面板                                           |
| --cake-presentation-accent-ink  | #fff，inverted 正文；自定义 accent 时同时检查此色                    |
| --cake-presentation-font        | Segoe UI Variable Text、Segoe UI、PingFang SC、system-ui、sans-serif |
| --cake-presentation-radius      | 28px，Slide 圆角回退值                                               |

基准 1280px 宽画布的页边距为 60px、内容间距 24px，字号见各组件。窄屏 document 模式使用 24px 页边距、20px 间距，display / title / medium / body / lead / small 分别为 40 / 30 / 24 / 17 / 20 / 14px。按压导航按钮沿用 Button 的 1px 下移、150ms 和 cubic-bezier(0.29, 0, 0, 1)；prefers-reduced-motion 时取消过渡。无自动翻页或入场动画。

CSS 打印媒体规则显示所有页，隐藏 Deck 控件，页间 break-after:page，末页不追加分页；代码允许折行。库不设置全局 @page、不隐藏宿主的导航或其他内容。消费方应提供独立演示路由并按需要设置打印纸张、横向、边距、背景图形；Gallery 的 `/slides.html` 示例设置 A4 横向、零页边距，并隐藏示例控制区。固定比例与纸张比例不同会有留白；内容过长仍可能跨页，库不自动分页。页内原生 hidden / 用户 CSS 保持原含义，应用自行准备打印内容。

需要 CSS container queries / cqw、aspect-ratio、color-mix、inert 等现代 Web 能力；不捆绑 polyfill。全屏单独做能力检测，参见 [MDN Fullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen)。自动化验证使用 Chromium，未完成 Firefox / Safari 全面实机及屏幕阅读器人工验证。SSR 输出包含全部页和隐藏状态；必须加载对应 CSS，键盘 / 全屏交互在客户端挂载后启用。

## 5. 可直接集成的组合示例

标有 `example=` 的 TSX 代码块都是独立模块，包验证会将它们放进真实安装 CakeUI tgz 的消费项目进行严格类型检查。为了展示 API，示例中的保存函数只回显数据；接入实际服务时替换相应业务函数。

### HTML 幻灯片：受控演示与连续阅读

此例完整展示独立子入口与 CSS。切换阅读模式不改变内容；自定义页码由同一数据源维护。生产内容可以按 JSX 拆分，但传入 Deck 的顶层元素仍应是 Slide。

```tsx example=presentation
import { useState } from 'react'

import {
  Slide,
  SlideCode,
  SlideColumns,
  SlideDeck,
  SlideFigure,
  SlideFooter,
  SlideHeader,
  SlideImage,
  SlideList,
  SlideListItem,
  SlidePanel,
  SlideQuote,
  SlideStat,
  SlideText,
  SlideTitle,
} from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/style.css'

export function ProjectSlides() {
  const [index, setIndex] = useState(0)
  const [reading, setReading] = useState(false)
  return (
    <main>
      <button type="button" onClick={() => setReading(!reading)}>
        切换阅读模式
      </button>
      <SlideDeck
        aria-label="项目汇报"
        index={index}
        onIndexChange={setIndex}
        view={reading ? 'document' : 'presentation'}
        theme="blue"
        mode="light"
      >
        <Slide aria-label="项目概览" tone="accent" layout="cover">
          <SlideTitle level={1} size="display">
            项目概览
          </SlideTitle>
          <SlideText size="lead">组件、文档与验证进展。</SlideText>
          <SlideFooter page="1 / 3">项目组</SlideFooter>
        </Slide>
        <Slide aria-label="完成内容">
          <SlideHeader title="完成内容" description="以下数值为示例。" />
          <SlideColumns>
            <SlidePanel>
              <SlideStat value="3" label="示例页面" />
              <SlideList>
                <SlideListItem>统一版式</SlideListItem>
                <SlideListItem>补充文档</SlideListItem>
              </SlideList>
            </SlidePanel>
            <SlideFigure caption="图片请替换为项目内的真实资源。">
              <SlideImage src="/project-overview.png" alt="项目概览示意" />
            </SlideFigure>
          </SlideColumns>
          <SlideFooter page="2 / 3" source="项目记录" />
        </Slide>
        <Slide aria-label="集成方式">
          <SlideHeader title="集成方式" />
          <SlideCode language="TSX">{'<SlideText>项目进展</SlideText>'}</SlideCode>
          <SlideQuote attribution="项目排版约定">一页讲清一个观点。</SlideQuote>
          <SlideFooter page="3 / 3" />
        </Slide>
      </SlideDeck>
    </main>
  )
}
```

### 表单、错误关联与原生选择器

```tsx example=settings-form
import { type FormEvent, useId, useState } from 'react'

import { Button, CheckBox, ComboBox, DatePicker, Field, GroupBox, NumberBox, TextArea, TextBox } from '@a1knla/cakeui'

export function SettingsForm() {
  const id = useId()
  const [error, setError] = useState('')
  const [result, setResult] = useState('')
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) {
      setError('名称不能只包含空格。')
      return
    }
    setError('')
    setResult(`已保存 ${name}，同步方式 ${data.get('sync')}`)
  }
  return (
    <form
      onSubmit={save}
      onReset={() => {
        setError('')
        setResult('')
      }}
    >
      <Field htmlFor={id + '-name'} label="名称" description="用于区分工作空间。" error={error}>
        <TextBox
          id={id + '-name'}
          name="name"
          defaultValue="文档空间"
          required
          aria-invalid={!!error}
          aria-describedby={id + '-name-help'}
        />
      </Field>
      <Field htmlFor={id + '-sync'} label="同步方式">
        <ComboBox id={id + '-sync'} name="sync" defaultValue="manual">
          <option value="manual">手动</option>
          <optgroup label="自动">
            <option value="wifi">仅 Wi-Fi</option>
            <option value="always">始终</option>
          </optgroup>
          <option value="enterprise" disabled>
            企业策略
          </option>
        </ComboBox>
      </Field>
      <Field htmlFor={id + '-start'} label="同步起始日期">
        <DatePicker id={id + '-start'} name="startDate" min="2024-01-01" />
      </Field>
      <Field htmlFor={id + '-limit'} label="最大保留数">
        <NumberBox id={id + '-limit'} name="limit" min={1} max={1000} step={1} defaultValue={100} />
      </Field>
      <Field htmlFor={id + '-notes'} label="备注">
        <TextArea id={id + '-notes'} name="notes" defaultValue="" />
      </Field>
      <GroupBox label="通知">
        <CheckBox name="notify" value="enabled" defaultChecked>
          完成后通知
        </CheckBox>
      </GroupBox>
      <Button type="submit" variant="primary">
        保存
      </Button>
      <Button type="reset">恢复初始值</Button>
      <output aria-live="polite">{result}</output>
    </form>
  )
}
```

### 可搜索的模型提供方选择

```tsx example=searchable-combobox
import { useId, useState } from 'react'

import { ComboBox, Field } from '@a1knla/cakeui'

export function ProviderPicker() {
  const id = useId()
  const [provider, setProvider] = useState('')
  return (
    <Field label="模型提供方" htmlFor={id}>
      <ComboBox
        id={id}
        name="provider"
        searchable
        searchPlaceholder="搜索模型提供方…"
        emptyText="没有匹配的模型提供方"
        required
        value={provider}
        onChange={(event) => setProvider(event.currentTarget.value)}
      >
        <option value="">选择模型提供方</option>
        <optgroup label="云服务">
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic</option>
        </optgroup>
        <option value="ollama">Ollama</option>
      </ComboBox>
    </Field>
  )
}
```

### 受控输入与开关

```tsx example=controlled-inputs
import { useId, useState } from 'react'

import { Field, GroupBox, RadioButton, Slider, Switch, TextBox } from '@a1knla/cakeui'

export function Preferences() {
  const id = useId()
  const [name, setName] = useState('hatsune-miku')
  const [enabled, setEnabled] = useState(true)
  const [volume, setVolume] = useState(60)
  const [mode, setMode] = useState('manual')
  return (
    <div>
      <Field htmlFor={id + '-name'} label="名称">
        <TextBox id={id + '-name'} value={name} onChange={(event) => setName(event.currentTarget.value)} />
      </Field>
      <Switch checked={enabled} onChange={(event) => setEnabled(event.currentTarget.checked)}>
        启用声音
      </Switch>
      <Field htmlFor={id + '-volume'} label={`音量 ${volume}`}>
        <Slider
          id={id + '-volume'}
          min={0}
          max={100}
          step={1}
          value={volume}
          disabled={!enabled}
          onChange={(event) => setVolume(event.currentTarget.valueAsNumber)}
        />
      </Field>
      <GroupBox label="同步模式">
        <RadioButton
          name={id + '-mode'}
          value="manual"
          checked={mode === 'manual'}
          onChange={(event) => setMode(event.currentTarget.value)}
        >
          手动
        </RadioButton>
        <RadioButton
          name={id + '-mode'}
          value="auto"
          checked={mode === 'auto'}
          onChange={(event) => setMode(event.currentTarget.value)}
        >
          自动
        </RadioButton>
      </GroupBox>
    </div>
  )
}
```

### Tabs、原生表格与应用分页

```tsx example=table-and-tabs
import { useState } from 'react'

import {
  Pagination,
  Tab,
  TabList,
  TabPanel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
} from '@a1knla/cakeui'

const files = [
  { id: '1', name: '说明.md', kind: '文档' },
  { id: '2', name: '标志.svg', kind: '设计' },
  { id: '3', name: '设置.json', kind: '配置' },
]
export function FileWorkspace() {
  const [tab, setTab] = useState('files')
  const [page, setPage] = useState(1)
  const pageSize = 2
  const visible = files.slice((page - 1) * pageSize, page * pageSize)
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabList aria-label="工作空间内容">
        <Tab value="files">文件</Tab>
        <Tab value="activity">动态</Tab>
      </TabList>
      <TabPanel value="files">
        <Table>
          <caption>工作空间文件</caption>
          <TableHead>
            <TableRow>
              <TableHeader>名称</TableHeader>
              <TableHeader>类型</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((file) => (
              <TableRow key={file.id}>
                <TableHeader scope="row">{file.name}</TableHeader>
                <TableCell>{file.kind}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pagination
          aria-label="文件分页"
          page={page}
          count={Math.ceil(files.length / pageSize)}
          onPageChange={setPage}
          previousLabel="上一页"
          nextLabel="下一页"
          pageLabel={(value) => `第 ${value} 页`}
        />
      </TabPanel>
      <TabPanel value="activity">暂无动态。</TabPanel>
    </Tabs>
  )
}
```

### Interactive 菜单打开受控 Dialog

```tsx example=interactive-dialog
import { type FormEvent, useId, useRef, useState } from 'react'

import { Button, Card, ContextMenu, Dialog, Field, MenuItem, MenuSeparator, TextBox } from '@a1knla/cakeui'

export function RenameResource() {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('设计资源')
  const [draft, setDraft] = useState(name)
  const [open, setOpen] = useState(false)
  function startRename() {
    setDraft(name)
    setOpen(true)
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft.trim()) return
    setName(draft.trim())
    setOpen(false)
  }
  return (
    <>
      <ContextMenu
        interactive
        menuLabel="资源操作"
        aria-label={`${name}，右键或 Shift F10 打开菜单`}
        menu={
          <>
            <MenuItem onClick={startRename} shortcut="F2">
              重命名
            </MenuItem>
            <MenuSeparator />
            <MenuItem disabled>共享链接暂不可用</MenuItem>
          </>
        }
      >
        <Card>{name}</Card>
      </ContextMenu>
      <Button onClick={startRename}>重命名</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="重命名资源"
        closeLabel="关闭"
        initialFocus={input}
        footer={
          <Button type="submit" form={id} variant="primary" disabled={!draft.trim()}>
            保存
          </Button>
        }
      >
        <form id={id} onSubmit={save}>
          <Field htmlFor={id + '-name'} label="名称">
            <TextBox
              ref={input}
              id={id + '-name'}
              value={draft}
              required
              onChange={(event) => setDraft(event.currentTarget.value)}
            />
          </Field>
        </form>
      </Dialog>
    </>
  )
}
```

上例的 F2 仅是菜单提示，没有绑定快捷键；触屏用户可用可见“重命名”按钮。Dialog 与 ContextMenu 为同级节点，避免把 Dialog 嵌入会参与菜单键盘事件冒泡的菜单内容。

### 日志追加与单条通知

```tsx example=logs-and-toast
import { useState } from 'react'

import { Button, LogEntry, type LogEntryProps, LogView, Toast } from '@a1knla/cakeui'

interface Entry {
  id: number
  time: string
  dateTime: string
  level: NonNullable<LogEntryProps['level']>
  message: string
}
export function ActivityLog() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [notice, setNotice] = useState({ open: false, key: 0 })
  function append() {
    const now = new Date()
    setEntries((current) => [
      ...current.slice(-199),
      {
        id: (current.at(-1)?.id ?? 0) + 1,
        time: now.toLocaleTimeString(),
        dateTime: now.toISOString(),
        level: 'success',
        message: '任务完成',
      },
    ])
    setNotice((current) => ({ open: true, key: current.key + 1 }))
  }
  return (
    <>
      <Button onClick={append}>追加日志</Button>
      <LogView follow aria-label="任务运行日志">
        {entries.map((entry, index) => (
          <LogEntry
            key={entry.id}
            level={entry.level}
            dateTime={entry.dateTime}
            time={index > 0 && entry.time === entries[index - 1].time ? undefined : entry.time}
          >
            {entry.message}
          </LogEntry>
        ))}
      </LogView>
      <Toast
        key={notice.key}
        open={notice.open}
        onOpenChange={(open) => setNotice((current) => ({ ...current, open }))}
        duration={4500}
        tone="success"
        closeLabel="关闭通知"
      >
        任务完成
      </Toast>
    </>
  )
}
```

示例限制保留 200 条日志，限制来自应用代码，LogView 不会自动截断。用于可复用的子组件示例省略重复 CSS import，宿主入口仍须引入一次样式。

## 6. 主题、变量与动效

### 主题设计器与 JSON 主题包

Gallery 的 **主题设计器** 位于 `/?page=designer`，完全在浏览器内运行：可选择 `blue` / `pink` / `gold` / `dousha` / `dousha-classic` / `grape` / `flame` 任一内置配色新建独立草稿，分别编辑 `light` 与 `dark`，实时预览真实 CakeUI 组件，显示正文、卡片、主按钮及整包对比度读数。编辑器提供当前模式全部直接颜色 token（现代主题每模式 58 个）的拾色器与 HEX 输入；`rgba()` / 8 位 HEX 等透明色自动显示不透明度滑块，编辑会保留 `--cake-base-*`、`--cake-editor-*` 等内部镜像。模板选择不会修改内置主题，草稿保存在浏览器本地存储。

设计器可导入 `application/json` 的 `.cakeui-theme.json` 文件、导出当前草稿，并把草稿应用到整个 Gallery。导出文件名是 `<id>.cakeui-theme.json`。`应用到 Gallery` 把主题包存入既有版本 2 主题配置（`scheme: 'package'`，可选字段 `themePackage`），因此刷新后仍保留，模式切换或 `ThemeSettings` 改明暗不会丢失包。显式传入 `config` 时仍优先于 `themePackage`。

**主题包格式（version 1）**是完整快照，不从种子重新推导：

```json
{
  "format": "cakeui-theme",
  "version": 1,
  "id": "my-flame",
  "name": "我的 Flame",
  "description": "以 Flame 为模板的个性化配色。",
  "basedOn": "flame",
  "modes": {
    "light": { "tokens": { "--cake-bg": "#fcf2f3", "…": "…" } },
    "dark": { "tokens": { "--cake-bg": "#211014", "…": "…" } }
  }
}
```

- `format` 必须是 `cakeui-theme`，`version` 必须是数字 `1`；`id` 是最多 64 字符的小写短横线 slug，`name` 为 1–80 字符，`description` 最多 280 字符，`basedOn` 若存在必须是 `ThemePalettePreset`（七种内置配色之一，不含 `jelly`）。未知顶层字段与未知 token 会被拒绝。
- `modes.light.tokens` 与 `modes.dark.tokens` **两个模式都必须完整**，各包含当前引擎的 111 个 `--cake-*` 变量（颜色、透明叠层、阴影、状态、线条及兼容别名）。`--cake-color-scheme` 必须与所在模式一致。值只接受非空、最长 300 字符的安全 CSS 字面值；拒绝分号、花括号、尖括号、控制字符、`url()`、`expression()` 与 `@import`。颜色字面值支持 HEX / `rgb()` / `rgba()`（内置旧主题含透明与短 HEX）。
- 除特别版 `jelly` 外的七种内置配色已全部抽象为深度冻结的主题包：`builtInThemePackages`（按 `themePresets` 顺序的只读数组）、`getBuiltInThemePackage(id)`（取只读包）与 `themePackageFromPreset(id, { id?, name?, description? })`（返回可编辑的新副本，`basedOn` 指向模板）。内置包重新生成时与对应预设的 111 个变量、23 个语义色对及空 `contrastIssues` 完全一致。
- `validateThemePackage(input)` 接受对象或 JSON 文本，返回 `{ valid, value, errors }`；`parseThemePackage(input)` 校验并返回规范化副本，失败抛含完整错误清单的 `TypeError`；`serializeThemePackage(pkgOrJson)` 输出排序稳定、两空格缩进、末尾换行的规范 JSON。三者均为纯函数，不访问 DOM、网络或存储。
- 结构合法不等于对比度合格：`parseThemePackage` 不拒绝低对比度作者配色；`generateThemePackage(pkg, mode)` 和 `generateTheme(config)` 会把每个低于 4.5:1 的语义对列入 `contrastIssues`（`reason: 'foreground-choice'`）。设计器实时显示同类读数并警告，但允许导入、导出与预览，由作者决定是否发布。
- `themePackageToConfig(pkg, { mode?, allowTextSelection? })` 转为 `ThemeConfig`：`scheme: 'package'`、嵌入规范化 `themePackage`、`options.package.mode` 缺省 `system`。`updateThemeConfig(config, { mode })` 保留包；切换到普通预设或 `resetThemeScheme` 会清除包并返回普通方案。`validateThemeConfig` / `serializeThemeConfig` / `migrateThemeConfig` 支持该可选字段，并拒绝 `scheme: 'package'` 缺失包或普通 scheme 携带包。
- `generateTheme(config)` 对包直接返回包内 111 个显式变量，不再从 `customColor` 派生；`allowTextSelection` 会覆盖 `--cake-user-select: text` 而不改写包本身。`generateThemePackage(pkg, mode)` 与 `generateTheme(config)` 返回的 `pairs` 是从 token 解析并合成透明层的语义视图，写入仍以显式 tokens 为准。23 个语义色对的背景和前景必须可解析为 CSS 颜色，循环 `var()`、未知 token、非颜色引用都会被拒绝。
- `applyThemePackage(element, pkgOrJson, options?)` 与 `applyTheme(element, themePackageToConfig(pkg, options))` 等价，返回相同的 `ThemeController`：自动响应系统深浅切换、`update()` 可换任意版本 2 配置、`destroy()` 只恢复自己写入的内联变量。`<CakeProvider themePackage={pkg | json} mode={…}>` 支持对象或 JSON 文本并同时 SSR 两模式，作为普通 `CakeProvider` 的便捷入口；`config` 仍拥有更高优先级。

主题设计器复用同一份公开 API 进行预览、导入、导出与应用，不维护第二套颜色模型；无网络、无后端、无第三方拾色器依赖。导入失败不会替换当前草稿，只在页面状态中报告。

八种预设分别有 light / dark 变体，背景模式独立于配色。可以在同页使用多个 Provider，菜单与 Dialog 保留在所属 DOM 作用域中。全量变量与十六套预设的精确值见自动生成附录。

#### 特别版主题 jelly

`<CakeProvider theme="jelly">` 是特别版：除颜色外，还更换圆角、字号、字重、描边、底部实色投影和全部动效。从 `1.0.0` 起提供，可在 [Gallery](https://gallery.vanillacake.cn/?theme=jelly) 查看。

- 生效范围是带 `data-theme="jelly"` 的 Provider，到内层其他主题的 Provider 为止。形状与动效层使用 CSS `@scope`；不支持的浏览器仍得到完整配色，形状保持标准样式。
- 使用 `applyTheme` 或静态 HTML 时，容器需要同时带 `class="cake-theme"`、`data-theme="jelly"` 与 `data-mode="light | dark | system"`；`applyTheme` 只写颜色变量，不写这些属性。
- 库不内置字体，默认按 Fredoka、寒蝉全圆体、系统圆体依次回退。需要一致的圆体时，由应用加载 `@fontsource-variable/fredoka` 与 `@chinese-fonts/hcqyt`（字体均为 OFL 1.1），也可用 `--cake-font` 换成自己的字体。
- 可定制内容较少：ThemeSettings 只保留方案、背景模式和文本选中，右键与 Alt+Shift+C 的文字颜色菜单停用；`jelly` 不进入 `builtInThemePackages`，也不能作为主题包的 `basedOn`。
- 系统开启减少动态效果时，弹跳、循环和入场动画全部停用。
- 幻灯片组件只应用配色，不改变形状与动效。

| 方案           | 参考色  | 特征                                   |
| -------------- | ------- | -------------------------------------- |
| blue           | #CFE2F5 | 保留原有蓝色配色                       |
| pink           | #F0D4E1 | AnyDrop 柔和基底、玫红强调，主按钮加深 |
| gold           | #F3D3B9 | 暖金强调，正文与辅助文字使用暖色中性色 |
| dousha         | #B37D87 | 暖粉基底、深豆沙主按钮配白字           |
| dousha-classic | #ADC89E | 米绿基底、深绿主按钮配白字             |
| grape          | #D6C8E5 | 柔和粉色基底、葡萄色强调               |
| flame          | #ED566E | 冰粉基底、深莓墨字、莓红主按钮         |

新配色与自定义颜色的 `--cake-hairline` 独立于控件 `--cake-line`：按当前卡片表面合成浅色 6% / 深色 5% 的前景色，供显式需要细线的业务布局使用；表面色对覆盖同样参与合成。Card 默认不绘制这条细线。控件边线、焦点环与文字色对保持各自语义。

参考色是生成种子，不直接填满所有控件。新配色与单色推导生成不透明语义色对，覆盖页面、分层表面、输入、强调、柔和强调、选中、禁用和 hover / active；成功、警告、危险保留独立色相。每个色对的文字由配色自身设计：正文、辅助文字、状态色和柔和强调上的同色相深色字各有层次，强调填充上的深色字取种子色相的深色，而不是统一的冷黑。auto 保留这些文字；手动 light / dark 只决定明暗，配色中已是该明暗的文字原样保留，其余换成白色或背景色相的深色，因此辅助文字与正文的层次不会被抹平。所有背景、透明度、边线和背景模式保持不变。豆沙、绿豆沙与 Flame 使用手工调校的基底：带配色色相的正文色、较轻的控件边线，以及足够深、可承载白字的主按钮填充；浅色下悬停与按下逐级加深，深色下逐级提亮。绿豆沙使用自己的米绿底色，不再沿用红豆沙底色；三者浅色模式的状态底色基于白色调和，避免状态色被特殊底色影响。柔和强调与选中保持浅色底和同色相深色文字。Flame 使用 Firefox 当前窗口取色的冰粉底 `#FCF2F3`、深莓墨字 `#211014`、亮粉强调种子 `#ED566E` 与莓红主按钮 `#C52D4F`；深色模式以 `#211014` 为底、`#FCF2F3` 为正文并继续使用莓红填充。葡萄与自定义颜色仍完全按种子推导。手动选择可能降低对比度，不会为了补偿而修改背景。

#### 纯计算与配置 API

从 `@a1knla/cakeui/theme` 导入，不依赖 React，也不在导入或计算时访问 DOM / localStorage。浏览器构建对应 `CakeUI.theme`。`ThemeConfig` 的可选 `allowTextSelection: boolean` 控制普通文字选区，缺省为关闭，可通过 createThemeConfig / updateThemeConfig 设置。当前 version=2，保存 scheme、规范化 customColor，以及按方案记忆的 options；每项含 mode、foreground、可选 `buttonBorder?: boolean`（缺省为关闭）、可选 light / dark 语义色对覆盖、textRoles 与 components；顶层 foregroundThreshold 为可选 0–100 相对亮度百分比，缺省 18，所有配色共享。旧 version=2 配置无需结构迁移；旧 foreground=light/dark 现在是全局文字选择，原有填充色保持不变。`ThemeConfig` 还有可选 `themePackage`，仅与 `scheme: 'package'` 成对出现；`createThemeConfig({ themePackage })` 自动选择该 scheme。

| API                                               | 行为                                                                                                                   |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| themePresets / resolveThemePreset(id)             | 只读八预设元数据，特别版带 `special: true`；未知 id 抛错                                                               |
| normalizeThemeColor(value)                        | #RGB / #RRGGBB（可省略 #）、逗号或空格分隔 RGB、百分比 RGB → 小写 #rrggbb；无效返回 null；拒绝 alpha、越界、混用百分比 |
| createThemeConfig(input?)                         | 默认 blue、system、auto，自定义色默认 #cfe2f5；校验失败抛 TypeError                                                    |
| validateThemeConfig(value)                        | 返回 valid 和规范化 config，或 errors；不修改输入                                                                      |
| updateThemeConfig(config, patch)                  | 返回新配置，保留其他方案选项及自定义色；切换到未配置方案用 system / auto                                               |
| resolveThemeOptions(config)                       | 当前方案的有效选项                                                                                                     |
| resetThemeScheme(config)                          | 只删除当前方案选项；custom 同时恢复默认种子；其他方案记忆保留                                                          |
| generateTheme(config, systemMode='light')         | 返回 scheme、实际 mode、pairs、variables、contrastIssues；systemMode 必须为 light / dark，由调用方提供                 |
| validateThemePackage(input)                       | 对象或 JSON 文本 → `{valid, value, errors}`；校验结构、111 项 token 白名单与安全 CSS 值                                |
| parseThemePackage(input)                          | 校验并规范化主题包，失败抛 `TypeError`；不拒绝低对比度作者配色                                                         |
| serializeThemePackage(pkgOrJson)                  | 输出稳定的两空格 JSON 与末尾换行，可无损往返                                                                           |
| builtInThemePackages / getBuiltInThemePackage(id) | 七种内置配色的只读完整包；`themePackageFromPreset(id, options?)` 返回可编辑副本                                        |
| themePackageToConfig(pkg, options?)               | 转为 `scheme: 'package'` 的完整 `ThemeConfig`，可选 `mode` 与 `allowTextSelection`                                     |
| generateThemePackage(pkg, mode?)                  | 纯计算包在指定解析模式的 `pairs`、111 个 `variables` 与 `contrastIssues`                                               |
| applyThemePackage(element, pkg, options?)         | 解析并应用到 DOM 作用域，返回支持 update / destroy 的 `ThemeController`                                                |
| themeContrast(a, b)                               | 不透明 HEX / RGB 的 WCAG 相对亮度对比度；无效抛错，不舍入阈值                                                          |
| serializeThemeConfig(config)                      | 校验并输出 JSON，不保存 DOM 派生色值或业务字段                                                                         |
| migrateThemeConfig(value)                         | 显式旧配置迁移，见下文；未知版本或非法字段抛错                                                                         |
| applyTheme(element, config)                       | 写入语义 CSS 变量，跟随系统；返回 update(config) / destroy() 控制器                                                    |
| createThemeStorage(storage, key='cakeui-theme')   | 包装 getItem / setItem 的存储对象，不自动访问浏览器存储                                                                |

```tsx example=theme-pure
import { applyTheme, createThemeConfig, generateTheme, updateThemeConfig } from '@a1knla/cakeui/theme'

export function mountTheme(scope: HTMLElement) {
  const config = createThemeConfig({ scheme: 'custom', customColor: 'rgb(82, 67, 150)', mode: 'system' })
  const light = generateTheme(config, 'light')
  console.log(light.pairs.accent, light.contrastIssues)
  // scope uses class="cake-theme" and the base stylesheet.
  const controller = applyTheme(scope, config)
  controller.update(updateThemeConfig(config, { foreground: 'light' }))
  return () => controller.destroy()
}
```

applyTheme 只管理自己写入的变量；update 用完整语义集合替换旧配置，不能残留旧方案覆盖。destroy 恢复调用前的内联值与优先级，保留其他业务变量以及应用在最后一次更新后自行改写的值。同一元素重新 applyTheme 会替换旧控制器；销毁后 update 抛错。使用 `.cake-theme` 和基础样式提供字体、布局变量、背景与文字规则；也可在自己的容器样式中消费生成变量。不要在同一元素混用 Provider 和命令式控制器。

高级覆盖通过 `pairs: { light: { accent: { background, foreground } }, dark: {...} }` 提交完整色对；仅允许 ThemePairName 中的语义名称（包括 button / buttonHover / buttonActive），两个颜色均须不透明且至少 4.5:1。覆盖在前景选择之后应用；hover / active / selected 是独立色对，应按需一起配置。直接 CSS 覆盖仍支持，但不会自动校验对比度；同一个前景跨背景使用时由调用者检查。

#### 迁移与对比度边界

旧 `theme` / `mode` 用法无需修改。migrateThemeConfig 接受裸预设字符串、JSON 字符串、无 version 的 `{ theme, mode }` 或 `{ scheme, mode, foreground, customColor }`、version=1 的同名字段及 `overrides[scheme].mode/foreground`，转为 version=2 的 options。null 表示初始默认值；未知方案、非法值、未来版本和损坏 JSON 抛错，调用者决定恢复默认或提示。只提取主题字段，不迁入顶栏、工具、登录或更新逻辑。Gallery 另按旧 themeChosen 标记迁移历史选择；通用迁移器不解释该业务标记。

默认阈值 18、auto 下，生成器保留配色文字，不足 4.5:1 时只在原有明暗方向内加深或提亮。静止、悬停与按下等同一组状态共用一次明暗决定，文字不会在悬停时由深变浅。旧预设固定的强调填充若无法在原有明暗下达到 4.5:1，保持原样并以 legacy-palette 列在 contrastIssues 中；目前七个内置预设在 auto 下的全部色对都达到 4.5:1，没有此类例外。改变阈值时按每组静止背景决定明暗；改变阈值或显式选择浅色 / 深色时尊重用户决定，不再自动纠正，低对比度以 foreground-choice 列出。开关滑块与勾选标记属于图形，不随文字设置变化：按**实际绘制**的轨道/填充色计算，白色达到 3:1 时用白色，否则使用与该填充配套的深色前景。现代配方用 `pairs.accent.foreground`；旧蓝、金的深色模式轨道为浅色 accent，因此用浅色旧配对的 accent ink `#294866` / `#513b2e`，分别与白字标记对调。校验针对明确色对，半透明叠层、图片、消费方 CSS 与整页无障碍仍需浏览器验证。焦点环独立计算。普通文字阈值见 [WCAG 对比度说明](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)。

所有主题下 CheckBox / RadioButton 仍是原生 input，使用 CSS 绘制底色与配对的勾选标记，避免浏览器自行选择相反的图标色或在深色模式下显示浅色方块。forced-colors 恢复系统控件绘制。SlideDeck 的新主题反色页内面板使用不透明交互色对，避免叠加固定透明度后降低文字对比度。

粉色主题以 AnyDrop 为样式基准：强调色 #d15776、浅色背景 #f4f1ee、深色背景 #16151a。卡片是半透明表面，弹层使用独立的不透明 `--cake-popup`；不要把卡片直接当浮层底色。发生参考项目间的样式冲突时优先修正 CakeUI，使其与 AnyDrop 一致。蓝 / 金仍保留各自配色；默认 theme 仍为 blue。开关、滑块与焦点环沿用 #d15776；主按钮是有意偏离 AnyDrop 的一处，使用加深的玫红 #c14569，悬停 #b03e60、按下 #9f3656，白字在各状态都达到 4.5:1。柔和强调上的文字为玫红深色，浅色 #9a3653、深色 #f2c4cf。

| 变量组                                                                       | 用途                                                       |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------- |
| --cake-bg / --cake-surface / --cake-popup                                    | 页面、卡片与弹层表面（旧预设卡片半透明）                   |
| --cake-control / --cake-control-hover                                        | 普通控件常态与悬停背景                                     |
| --cake-text / --cake-muted                                                   | 正文与辅助文字                                             |
| --cake-line / --cake-edge                                                    | 分隔线与内描边                                             |
| --cake-hover / --cake-backdrop / --cake-shadow                               | 轻悬停背景、模态遮罩、弹层阴影                             |
| --cake-accent / --cake-accent-soft / --cake-accent-hover / --cake-accent-ink | 主题色、填充、悬停填充与填充上的文字                       |
| --cake-success / --cake-warning / --cake-danger 及各自 -soft                 | 状态前景与背景                                             |
| --cake-item-hover / --cake-track                                             | 菜单与候选项的中性悬停底色、滑块未填充轨道                 |
| --cake-switch-fill / -thumb / -off-fill / -off-thumb                         | Switch 选中与未选中的轨道和滑块，均不透明                  |
| --cake-radius-small / -medium / -large / -dialog                             | 圆角，默认 10 / 16 / 28 / 32px；compact 8 / 12 / 24 / 32px |
| --cake-radius-item                                                           | 菜单项圆角，等于 medium 减去 6px 浮层内边距                |
| --cake-control-height                                                        | 普通控件高度基线，comfortable 38px / compact 32px          |
| --cake-font / --cake-mono                                                    | 普通字体与日志、代码等宽字体                               |
| --cake-fast / --cake-normal / --cake-slow / --cake-ease                      | 150 / 200 / 250ms 与缓出曲线                               |

新增的 `--cake-surface-strong`、`--cake-hover-subtle`、`--cake-accent-subtle`、`--cake-hairline`、`--cake-atmosphere` / `-strong` 和 `--cake-shadow-strong` 为业务布局提供同源颜色与阴影。`--cake-primary` / `--cake-primary-ink` 将主按钮填充与淡色强调背景分开。控件细节通过 button / input / card / checkbox / progress / log / tip / help 前缀变量控制；精确默认值见附录。

`.cake-theme` 作用域内移除浏览器默认 outline，交互组件用内描边表示键盘焦点；Provider 记录指针输入后隐藏非输入控件的焦点描边，包括弹窗关闭恢复到入口的焦点，下次普通键盘操作恢复。文本输入仍在聚焦时显示内描边；没有 Provider 时使用浏览器的 focus-visible 判断。可通过 --cake-focus-color 覆盖颜色（默认 --cake-focus，primary 按钮使用 --cake-on-accent），forced-colors 下使用系统 Highlight。Dialog、TabPanel 等结构容器不绘制整框焦点外边线；可聚焦的 LogView 使用滚动条颜色提示。应用自定义交互控件可提供自己的 focus-visible 样式。

主题内的原生滚动条默认隐藏滑块。滚动过程中显示，停止约 700ms 后隐藏；指针停在滑块上或滚动容器获得可见键盘焦点时也会显示。强制颜色模式使用系统滚动条。显隐保留原生拖动和滚动区域尺寸。Chromium / WebKit 通过轨道 margin 避开圆角，不增加容器 padding 或改变可视高度。Card、LogView、TextArea 和浮层分别按圆角预设轨道内缩；正文内部滚动的 Dialog 使用 2px。可在实际滚动元素设置以下变量，覆盖所继承的值；Firefox 使用标准 scrollbar-color，指针停在滚动区时显示滑块，轨道内缩不生效：

| 变量                                                      | 默认值与用途                                |
| --------------------------------------------------------- | ------------------------------------------- |
| --cake-scrollbar-size                                     | 6px，纵向宽度与横向高度                     |
| --cake-scrollbar-inset-block                              | 0px，纵向两端内缩；组件按圆角覆盖           |
| --cake-scrollbar-inset-start / --cake-scrollbar-inset-end | 回退到 inset-block，分别覆盖纵向起点 / 终点 |
| --cake-scrollbar-inset-inline                             | 0px，横向两端内缩；组件按圆角覆盖           |
| --cake-scrollbar-thumb                                    | base-muted 的 45% 混合色，可覆盖滑块颜色    |

`--cake-tone` / `--cake-tone-soft` 是组件内部按 tone 计算的派生变量，推荐修改对应主题或状态变量而不是把它们当成全局配色入口。

新增成对变量包括 surface / surface-text、popup / popup-text、control / control-text（及 hover / active）、primary / primary-ink（及 hover / active）、accent-soft / accent-ink、selected / selected-ink、disabled / disabled-ink。语义别名 accent-fill / on-accent 指向 primary / primary-ink，border 指向 line，focus 为独立焦点环。旧 accent 继续代表可放在表面上的强调前景，不等同于强调填充。组件与业务样式消费语义变量，不针对 blue / pink 等名称分支。

定制可用 Provider 的 style 设置变量（TypeScript 可用交叉类型为自定义属性建模），或者在引入 @a1knla/cakeui/style.css 之后加载应用样式，用自己的 className 调整。主题选择器可能有更高 specificity；覆盖具体主题颜色时可以限定自己的 `.app-theme.cake-theme`，需要超过带 data 属性的规则时增加明确的主题属性选择器。不要用大量 !important 遮盖层叠问题。

```scss
.app-theme.cake-theme {
  --cake-font: 'Noto Sans SC', system-ui, sans-serif;
  --cake-radius-small: 8px;
}
.app-theme.cake-theme {
  --cake-radius-dialog: 40px;
}
```

字体按本机已安装字体回退，不下载远程字体。两种密度共用一个字体栈：拉丁字形优先 Segoe UI Variable Text、Segoe UI、-apple-system、SF Pro Text、Inter Variable，中文依次为 PingFang SC、HarmonyOS Sans SC、MiSans、Noto Sans SC、Noto Sans CJK SC、Source Han Sans SC、DengXian，最后是 system-ui；中文字体列在 system-ui 之前，避免 Windows 回退到矮字形的微软雅黑。等宽字体使用 Cascadia Mono / Cascadia Code / Consolas / JetBrains Mono / Menlo / monospace，并关闭连字。使用 `font` 简写的业务样式会重置连字设置，需要时补上 `font-variant-ligatures: none`。

默认 Button 的按压与 Interactive 区域下陷幅度均为 1px，不能为了加重效果给它们再叠加独立 transform 而不检查命中与定位。输入 focus 和 focus-visible 显式取消浏览器 outline，只保留一圈内描边；按钮保留单圈键盘内描边。forced-colors 下输入用系统 Highlight outline 替代阴影，避免失去焦点指示。如果集成后出现双边框，检查消费项目更高优先级的 focus / outline / box-shadow 规则。

动效只使用 cubic-bezier(0.29, 0, 0, 1) 与 linear 两种曲线和 150 / 200 / 250ms 三档时长；Spinner、Skeleton 和不确定进度条是循环动画，使用 linear。阴影只有两种形式：模拟实线描边的 1px 扩散，以及大半径的氛围阴影。

prefers-reduced-motion: reduce 将三个时长变量设为 0，并关闭 Spinner / Skeleton 的持续动画。业务状态与事件不等待 transitionend 或 animationend；即使动画关闭也应立即完成选择、关闭、提交和焦点恢复。

## 7. 可访问性、交互验证与排错

集成时逐项考虑：原生标签关系、图标按钮名称、禁用状态、键盘路径、当前焦点、页面缩放 / 窄视口、深色模式、减少动态效果、需要复制的内容。组件提供基础语义，但不会自动为业务内容补全名字、翻译英文标签或建立数据关系。

| 现象                    | 优先检查                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| 组件没有样式            | 是否导入 @a1knla/cakeui/style.css，是否安装本仓库打包产物，构建器是否允许 CSS import      |
| 配色不是预期            | Provider 默认 blue/system；无 Provider 为 blue/light；Gallery 有独立本地持久化            |
| 无法选择正文            | 根节点默认 user-select:none；给要复制的业务区域显式 user-select:text                      |
| 输入有两个边框          | 应用 reset / 全局 input 样式叠加了 border 或 outline；检查最终 computed style             |
| ComboBox 仍为系统下拉   | 检查 multiple、size 和浏览器的 Popover 支持，以及构建后是否保留 picker 的 appearance 规则 |
| 输入无法编辑或重置      | 受控 value 没有在 onChange 更新，或 reset 只重置 DOM 未重置状态                           |
| Field 文字点击不聚焦    | htmlFor 与输入 id 是否一致；复合控件 id 是否落到真实输入上                                |
| Tabs 没有内容           | 初始 value 为空、不匹配、被禁用，或外部 CSS 覆盖 hidden                                   |
| MenuItem 点击后不关闭   | onClick 是否 preventDefault；是否在 ContextMenu.menu 的作用域内                           |
| 右键松开执行了意外动作  | 以松开实际光标坐标为准，不以焦点为准；不要让业务动作绑定两套事件                          |
| Dialog 请求关闭却仍打开 | onOpenChange 是否更新受控 open，或应用校验是否刻意阻止关闭                                |
| 提示不能通过键盘打开    | HoverTips 的 child 是否可聚焦且透传 aria-describedby；是否为 disabled 控件                |
| Toast 新内容很快消失    | 仅替换 children 不重置计时；新通知使用新 key 或重新开启                                   |
| 日志不再自动滚到底      | 用户已经上翻，距离底部不少于 24px；follow 不负责无条件抢回滚动                            |
| 构建报告导出不存在      | 对照 src/index.ts 和 Props 附录；不要按其他 UI 库命名猜测                                 |

日期选择使用 DatePicker，它只支持单个日期。基础入口目前不提供独立的日历面板、日期范围选择、树、富文本编辑器、多级菜单、拖拽系统、虚拟列表、Drawer 或 SidePanel；SlideTree 与 SlideSubmenu 是 presentation 入口中的演示导航组件，不作为通用的树和多级菜单使用。需要这些功能时先说明应用需求，再决定组合原生能力或增加独立实现，不伪造现有导出。

## 8. 仓库结构、开发与验证

```text
src/index.ts                      基础组件 / 类型入口
src/styles.scss                   基础组件 SCSS 入口
src/presentation/index.ts          HTML 幻灯片组件 / 类型入口
src/presentation/styles.scss       独立幻灯片 SCSS 入口
src/presentation/components/*/     幻灯片组件 index.tsx + index.scss
slides.html                       独立演示 / 打印入口，使用 demo/presentation.tsx
src/components/Foo/index.tsx      每个公开组件的实现与 Props
src/components/Foo/index.scss    对应样式
src/components/CakeProvider/      主题与设计变量
src/styles/_mixins.scss           输入、控件、菜单表面、状态色共享规则
src/hooks/useControllable.ts      内部受控状态辅助，不公开导出
src/focus.ts                      内部焦点停靠点查询与输入方式追踪
demo/App/components/              Gallery 专用展示与组合示例
docs/ai.md                        本文人工维护源
scripts/docs.mjs                  纯文本生成与一致性检查
public/llms.txt                   生成的简短索引
public/llms-full.txt              生成的正文 + 公开类型 + 主题变量
tests/components.test.tsx         单元 / DOM 行为验证
tests/browser/                    真实 Chrome 交互与可访问性验证
scripts/package-smoke.mjs         真实 tgz 消费、文档示例类型检查
scripts/release.mjs               npm 发布身份 / 版本 / artifact / 注册表校验
tests/release.test.mjs            发布保护的边界与失败路径测试
.github/workflows/publish.yml     GitHub OIDC 发布；手动运行只验证
docs/publishing.md               npm Trusted Publisher 配置与发布操作
deploy/                          Nginx 与远端安装脚本
scripts/deploy-gallery.ps1        Windows 部署入口
```

```sh
npm run dev            # 本地 Gallery，通常为 http://127.0.0.1:5173
npm run docs:build     # 从正文与源码重建两个纯文本文件
npm run docs:check     # 检查生成结果、组件覆盖与源码一致，不修改文件
npm run typecheck     # src / demo / tests 严格 TypeScript 检查
npm test              # DOM、原生表单、受控状态、键盘、计时和滚动
npm run test:release   # 版本 tag、包身份、注册表失败与 artifact 完整性保护
npm run build         # 组件库 ESM、声明文件与 CSS
npm run build:demo    # 检查文档后输出静态 Gallery，包含两个纯文本文件
npm run test:browser  # Chrome 真实交互、窄屏与 axe 检查
npm run test:package  # 打包、离线安装、公开导出、SSR、文档示例类型与消费构建
npm run format        # 项目格式化
npm run check         # 文档、原生配色、类型、单元 / 发布保护测试、库与 Gallery 构建、格式检查
```

Windows 浏览器测试使用已安装 Google Chrome，其他系统需要先安装 Playwright Chromium。DOM 测试不能代替原生 dialog / Popover / picker 的真实浏览器验证。自动 axe 检查不能代替完整辅助技术人工验证。

## 9. npm Trusted Publishing

`.github/workflows/publish.yml` 使用 GitHub OIDC 发布 `@a1knla/cakeui`，不需要 npm token。GitHub 托管 Ubuntu runner 使用 Node 24 与 npm 11.19.1。推送 `v<package.json.version>` tag 时自动发布；Actions 的 Run workflow 始终只做验证，即使选择 tag 也不发布。普通分支 push、PR 和 GitHub Release 事件不触发此流程。

首次使用前，在 npm 包 Settings → Trusted publishing 配置 GitHub Actions：用户 `hatsune-miku`、仓库 `cakeui`、文件名 `publish.yml`、Environment 留空，并明确允许 `npm publish`。仅有工作流文件或一次成功的手动验证不能证明 npm 侧信任已配置。npm 的新配置可能默认仅允许 `npm stage publish`，不能用于此工作流的直接发布。完整操作、官方来源与排错见仓库 [docs/publishing.md](https://github.com/hatsune-miku/cakeui/blob/main/docs/publishing.md)。

验证 job 检查文档、类型、DOM 与发布保护测试、库 / Gallery 构建、格式、真实浏览器和实际包消费。`npm run test:package -- --artifact-dir .cache/release` 在包验证成功后保留同一个 tgz 及 SHA-512 元数据。发布 job 才授予 `id-token: write`，下载本次运行的 artifact，校验包名 / 版本 / 摘要并确认 npm 中该版本不存在，然后使用 `--ignore-scripts` 发布原 tgz。稳定版使用 `latest`，预发布版使用 `next`；拒绝不匹配的 tag、过期锁文件、带 `+build` 的版本以及注册表检查异常。发布后校验官方注册表的 dist.integrity；npm 处理中的 404 每 10 秒重查，最多累计等待 5 分钟，不重试发布。已发布的版本不可重复发布，不为了测试工作流提升版本。

`package.json.repository.url` 保持 `git+https://github.com/hatsune-miku/cakeui.git`，包的 author 使用 `hatsune-miku`。公共仓库通过 Trusted Publishing 发布公共包时自动附带 provenance；OIDC 认证和 provenance 需在实际发布时验证。此工作流不自动部署 Gallery；文档或示例变动时仍按部署流程更新站点。

## 10. 文档发布

Gallery 的“AI 技术文档”阅读页与纯文本使用同一份生成结果。全文是 UTF-8 的 text/plain，内部使用 Markdown 组织章节，包含代码和表格，但不是 HTML 页面。直接 GET 即可读取，不需要登录、运行 JavaScript 或先打开 Gallery。llms.txt 是短入口，真正生成代码前应读取 llms-full.txt；它们不是要求某个 AI 平台自动发现文档的保证。

Gallery 构建会检查文档一致性，再将 public 中两个文件复制到 demo-dist。部署把 HTML、静态资源和文档作为同一版本上传并切换，避免站点更新却忘记发布新文档。纯文本路径明确使用 text/plain; charset=utf-8、no-cache，缺失文件返回 404 而不是 SPA HTML。

本地 Vite 开发与 preview 通过文档中间件提供相同的 UTF-8 纯文本响应和 404 规则；开发读取 public，preview 读取构建输出目录。不依赖浏览器自行猜测编码。

部署到 https://gallery.vanillacake.cn，复用 Ubuntu 上的 Nginx 和 Certbot / Let's Encrypt。Windows 使用 `./scripts/deploy-gallery.ps1`；已构建且内容未变化时可用 -SkipBuild。详细目录、证书续期和回退步骤见 `docs/deployment.md`。发布后验证 Gallery 链接可见、两条纯文本链接返回 200、Content-Type 正确、正文与本地生成结果一致。

以上记录的是当前实现，不承诺未验证浏览器或未来版本的相同行为。集成不同版本时以所安装包的类型与该版本源码为准。

## React Native 独立包

`packages/native` 提供 `@a1knla/cakeui-native` 基础组件源码包，由 Metro 编译；当前用于 AnyDrop 本地开发，尚未发布 npm。Web 的包名、入口、CSS 和运行依赖保持不变。原生接口见 [CakeUI Native 文档](../packages/native/README.md)。

原生 CakeProvider 提供 React context；Button 使用 onPress，TextBox 使用 onChangeText，Switch 使用 value / onValueChange，CheckBox 使用 checked / onValueChange。这些与本文 Web DOM 属性不可混用。原生组件使用 StyleSheet，不要求 SCSS；系统 Widget 由应用实现。原生颜色由 `src/theme/_generated.scss` 中粉色预设生成；更新主题后依次运行 `npm run themes:build`、`npm run native:tokens` 和 `npm run native:tokens:check` 保持一致。
