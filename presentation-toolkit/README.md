# CakeUI Presentation Toolkit

把 React / TypeScript / SCSS 演示工程构建为单个离线 HTML。提供开发预览，以及可选的结构化可视化编辑器；内容与素材保留为普通工程文件。

```sh
cd presentation-toolkit
npm ci
npm test
# 在演示工程内安装本目录，再创建 presentation.config.json
npm install /path/to/cakeui/presentation-toolkit
npx cake-presentation build
npx cake-presentation dev
# 配置 editor 后使用
npx cake-presentation edit
```

`dev` 保存后自动重新构建并刷新浏览器；编译错误会在预览中显示，修复后自动恢复。

`edit` 默认打开本机服务 `http://127.0.0.1:4174`：选择页面、编辑文字与列表、调整模板参数、上传图片、排序、复制、删除、撤销和导出。编辑器以实际应用渲染草稿，点击保存后才回写 JSON 与素材文件；旧内容自动备份。接入需要内容文件清单和字段 schema，见[编辑器配置](docs/editor.md)。

```json
{ "entry": "src/main.tsx", "outfile": "report.html", "title": "项目汇报", "lang": "zh-CN" }
```

React、React DOM 与 CakeUI 由演示工程安装，使用正常 `@a1knla/cakeui/presentation` 导入。尚未发布的 CakeUI 功能使用本地构建的 tgz，见[安装流程](../docs/ai.md#本地打包安装与离线文件)。本工具目前是本地独立工程，没有发布 npm 包。

[配置、资源与维护说明](docs/usage.md) · [TSX 起点](example/main.tsx)

### 年度汇报起点

将 [example/report](example/report) 复制到自己的演示目录。安装 React 19、React DOM 19、含 SlideReport 的 CakeUI 包和本工具后，在演示目录执行 `npx cake-presentation edit` 预览和编辑，执行 `npx cake-presentation build` 导出单文件。

用 `metadata.json` 修改期次、署名与独立的 storageKey，用 `presentation.config.json` 修改文档标题和输出路径。正文写在 `pages.json`，本地图片清单在 `assets.json`。示例提供 22 种 JSON 版式的表单，包括趋势折线和堆叠柱图。表格和对比默认三列，柱图默认两个系列，其他列数请同步调整 `editor.json` 的 columns。启用树形编排时在 JSON 中增删、移动页面或指定 parentId。自定义 JSX 和更复杂的图表可直接写在入口中。
