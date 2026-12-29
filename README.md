# CakeUI

React 19 组件库，使用 TypeScript 和 SCSS，提供 53 个基础组件、21 个 HTML 幻灯片组件、七种配色、一款特别版主题和单强调色自定义主题。

[Gallery](https://gallery.vanillacake.cn) · [技术文档](https://gallery.vanillacake.cn/?page=docs) · [npm](https://www.npmjs.com/package/@a1knla/cakeui)

## npm

```sh
npm install @a1knla/cakeui
```

需要 React 19+，以及支持原生 dialog 和 Popover API 的现代浏览器。

```tsx
import { Button, CakeProvider } from '@a1knla/cakeui'
import '@a1knla/cakeui/style.css'

export function App() {
  return (
    <CakeProvider theme="blue" mode="system">
      <Button variant="primary" onClick={() => console.log('保存')}>
        保存
      </Button>
    </CakeProvider>
  )
}
```

`theme`：`blue` / `pink` / `gold` / `dousha` / `dousha-classic` / `grape` / `flame` / `jelly`；`mode`：`light` / `dark` / `system`。单色主题用 `<CakeProvider accentColor="#70569b">`，可在容器中放入 `ThemeSettings` 预览、应用和取消。支持全局文字明暗阈值、按用途覆盖与长按右键调整单个组件；已有主题存储适配器会保存这些偏好，`locale="zh-CN"` 使用中文调整界面。纯计算接口从 `@a1knla/cakeui/theme` 导入；[配置、存储适配器和迁移说明](docs/ai.md#6-主题变量与动效)。组件支持原生 HTML 属性，通过 JSX children 组合。`flame` 以 Firefox 的冰粉基底、深莓墨字与莓红主色组成 **Flame** 配色。`jelly` 是卡通风格的[特别版](docs/ai.md#特别版主题-jelly)，同时更换圆角、圆体字和弹簧动效，可在 [Gallery](https://gallery.vanillacake.cn/?theme=jelly) 查看，从 1.0.0 起提供。

[Gallery 主题设计器](https://gallery.vanillacake.cn/?page=designer) 可以选一个内置配色作为模板，在网页上逐个调整浅色与深色的完整颜色并实时预览。除 `jelly` 外的七种内置配色都可导出为 JSON 主题包；主题包可通过 `parseThemePackage` / `serializeThemePackage` 读写，用 `applyThemePackage`、`themePackageToConfig` 或 `<CakeProvider themePackage={pkg}>` 应用。包内同时保存两套模式各 111 个精确 token，解析、应用与存储均不依赖设计器。

HTML 幻灯片使用独立入口 `@a1knla/cakeui/presentation` 和样式 `@a1knla/cakeui/presentation/style.css`，支持固定比例、连续阅读、键盘翻页、全屏和打印。参见[示例](https://gallery.vanillacake.cn/?page=presentation)与[API / 完整代码](docs/ai.md#41-html-幻灯片组件)。

从 0.11.0 起，制作年度汇报时可以给 SlideReport 传入页面内容，直接使用豆沙主题、得意黑标题、页面树、计时器和备注。[示例源码](demo/report.tsx) · [页面类型与交互](docs/ai.md#slidereport)

```tsx
import { SlideReport } from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/report.css'

export function AnnualReport() {
  return (
    <SlideReport
      standalone
      period="2027"
      author="编辑组"
      pages={[
        { id: 'intro', type: 'cover', title: '年度回顾', subtitle: '2027' },
        { id: 'work', type: 'rows', title: '重点工作', rows: [['地图', '标明各个路口的地标。']] },
      ]}
    />
  )
}
```

需要把可维护的 React / TypeScript 工程交付为单个离线 HTML，可使用本仓库独立的 [Presentation Toolkit](presentation-toolkit/README.md)。

## CDN

普通 HTML 直接引用，无需安装 npm 或另引 React：

```html
<link rel="stylesheet" href="https://vanillacake.cn/cakeui-dist/cakeui.css" />
<div id="app"></div>
<script src="https://vanillacake.cn/cakeui-dist/cakeui.min.js"></script>
<script>
  const { React, createRoot, Button } = CakeUI
  createRoot(document.getElementById('app')).render(React.createElement(Button, null, '保存'))
</script>
```

基础组件从 `CakeUI` 取用，幻灯片从 `CakeUI.presentation` 取用，纯主题接口从 `CakeUI.theme` 取用；样式包含两类组件。[完整示例](https://gallery.vanillacake.cn/browser.html) · [CDN / npm 用法对照](docs/ai.md#2-安装入口与执行环境)。默认 CDN 地址随稳定发版更新；长期保存的演示可用 `releases/0.4.0/` 固定 JS 和 CSS。

## 文档

- [API 与示例](docs/ai.md)
- [AI 文档索引](https://gallery.vanillacake.cn/llms.txt) · [完整纯文本](https://gallery.vanillacake.cn/llms-full.txt)
- [发布](docs/publishing.md) · [部署](docs/deployment.md) · [设计记录](docs/design.md)

## 开发

需要 Node.js 22.12+ 和 npm。

```sh
npm ci
npm run dev
```

提交前运行 `npm run check`、`npm run test:browser` 和 `npm run test:package`。

React Native 基础子集正在独立包中开发，见 [CakeUI Native](packages/native/README.md)。
