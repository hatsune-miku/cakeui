import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { ActionsDemo } from './components/ActionsDemo'
import { AiDocs } from './components/AiDocs'
import { ChoicesDemo } from './components/ChoicesDemo'
import { DataDemo } from './components/DataDemo'
import { DetailsDemo } from './components/DetailsDemo'
import { Example } from './components/Example'
import { FeedbackDemo } from './components/FeedbackDemo'
import { FormsDemo } from './components/FormsDemo'
import { Guide } from './components/Guide'
import { Icon, type IconName } from './components/Icon'
import { JellyHero } from './components/JellyHero'
import { LogsDemo } from './components/LogsDemo'
import { NavigationDemo } from './components/NavigationDemo'
import { OverlaysDemo } from './components/OverlaysDemo'
import { PresentationDemo } from './components/PresentationDemo'
import { ThemeDesigner } from './components/ThemeDesigner'
import { Tokens } from './components/Tokens'

import { version } from '../../package.json'
import {
  Button,
  type CakeMode,
  CakeProvider,
  type CakeTheme,
  Dot,
  HoverTips,
  Switch,
  TextBox,
  ThemeSettings,
  Toast,
} from '../../src'
import * as components from '../../src'
import {
  type ThemeConfig,
  type ThemeStorageAdapter,
  createThemeConfig,
  generateTheme,
  migrateThemeConfig,
  resolveThemeOptions,
  serializeThemeConfig,
  themePresets,
  updateThemeConfig,
} from '../../src/theme'
import { themeLabels } from '../theme-labels'

import './components/Icon/index.scss'
import './index.scss'
import './jelly.scss'

const componentCount = Object.keys(components).length
type Page = 'components' | 'example' | 'presentation' | 'designer' | 'tokens' | 'guide' | 'docs'
type Category = 'all' | 'basic' | 'input' | 'navigation' | 'data' | 'feedback'
const nav: { page: Page; label: string; icon: IconName }[] = [
  { page: 'components', label: '组件总览', icon: 'grid' },
  { page: 'example', label: '应用示例', icon: 'layers' },
  { page: 'presentation', label: '幻灯片', icon: 'file' },
  { page: 'designer', label: '主题设计器', icon: 'brush' },
  { page: 'tokens', label: '设计变量', icon: 'palette' },
  { page: 'guide', label: '开始使用', icon: 'code' },
  { page: 'docs', label: 'AI 技术文档', icon: 'file' },
]
const categories: { id: Category; label: string }[] = [
  { id: 'all', label: '全部组件' },
  { id: 'basic', label: '基础' },
  { id: 'input', label: '输入' },
  { id: 'navigation', label: '导航' },
  { id: 'data', label: '数据展示' },
  { id: 'feedback', label: '反馈与浮层' },
]
const swatches = new Map(
  themePresets.map((preset) => [
    preset.id,
    generateTheme(createThemeConfig({ scheme: preset.id, mode: 'light' })).pairs.accent.background,
  ])
)
const searchShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
const themeStorageKey = 'cakeui-theme-settings'
function readPage(): Page {
  const page = new URLSearchParams(window.location.search).get('page')
  return nav.find((item) => item.page === page)?.page ?? 'components'
}
function readSettings() {
  try {
    const data = JSON.parse(localStorage.getItem('cakeui-demo-settings') ?? '{}')
    const themeChosen = data.themeChosen === true && ['pink', 'blue', 'gold'].includes(data.theme)
    return {
      theme: (themeChosen ? data.theme : 'blue') as CakeTheme,
      themeChosen,
      mode: (['light', 'dark', 'system'].includes(data.mode) ? data.mode : 'light') as CakeMode,
    }
  } catch {
    return { theme: 'blue' as CakeTheme, themeChosen: false, mode: 'light' as CakeMode }
  }
}
function defaultThemeConfig() {
  const previous = readSettings()
  return createThemeConfig({ scheme: previous.theme, mode: previous.mode })
}
/** `?theme=jelly` opens one preset without replacing the saved settings until the visitor changes something. */
function readLinkedTheme() {
  const id = new URLSearchParams(window.location.search).get('theme')
  const preset = themePresets.find((item) => item.id === id)
  return preset ? createThemeConfig({ scheme: preset.id, mode: readSettings().mode }) : null
}
function readInitialTheme() {
  const linked = readLinkedTheme()
  if (linked) return linked
  try {
    const saved = localStorage.getItem(themeStorageKey)
    if (saved) return migrateThemeConfig(saved)
  } catch {
    // ThemeSettings loads the same value next and reports why it could not be read.
  }
  return defaultThemeConfig()
}
const themeStorage: ThemeStorageAdapter = {
  load: () => readLinkedTheme() ?? localStorage.getItem(themeStorageKey) ?? defaultThemeConfig(),
  save: (config) => {
    const url = new URL(window.location.href)
    if (url.searchParams.has('theme')) {
      url.searchParams.delete('theme')
      window.history.replaceState(null, '', url)
    }
    localStorage.setItem(themeStorageKey, serializeThemeConfig(config))
  },
}
function describeStorageFailure(error: unknown) {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') return '浏览器存储空间已满'
  if (error instanceof DOMException && error.name === 'SecurityError') return '浏览器禁止此页面使用本地存储'
  return error instanceof Error ? error.message : String(error)
}
function useSystemDark() {
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function update() {
      setDark(media.matches)
    }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return dark
}
export function App() {
  const [themeConfig, setThemeConfig] = useState(readInitialTheme)
  const settings = { theme: themeConfig.scheme, mode: resolveThemeOptions(themeConfig).mode }
  const systemDark = useSystemDark()
  const dark = settings.mode === 'dark' || (settings.mode === 'system' && systemDark)
  const [page, setPage] = useState<Page>(readPage)
  const [category, setCategory] = useState<Category>('all')
  const [query, setQuery] = useState('')
  const [compact, setCompact] = useState(false)
  const [sidebar, setSidebar] = useState(false)
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 700px)').matches)
  const app = useRef<HTMLDivElement>(null)
  const sidebarElement = useRef<HTMLElement>(null)
  const [toast, setToast] = useState({ open: false, message: '', key: 0 })
  const search = useRef<HTMLInputElement>(null)
  const pageLabel = nav.find((item) => item.page === page)?.label
  useLayoutEffect(() => {
    // Scrollbars, overscroll and the browser toolbar sit outside the provider's element.
    if (!app.current) return
    const style = getComputedStyle(app.current)
    document.documentElement.style.colorScheme = style.colorScheme
    document.body.style.background = style.backgroundColor
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', style.backgroundColor)
  }, [serializeThemeConfig(themeConfig), systemDark])
  useEffect(() => {
    // The token page previews every preset, so it needs the special edition's fonts as well.
    if (settings.theme === 'jelly' || page === 'tokens') void import('../jelly-fonts')
  }, [settings.theme, page])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 700px)')
    function update() {
      setMobile(media.matches)
    }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    function restorePage() {
      setPage(readPage())
      setQuery('')
    }
    window.addEventListener('popstate', restorePage)
    return () => window.removeEventListener('popstate', restorePage)
  }, [])
  useEffect(() => {
    if (!mobile || !sidebar) return
    const previous = document.activeElement as HTMLElement | null
    sidebarElement.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus()
    return () => previous?.focus()
  }, [mobile, sidebar])
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        search.current?.focus()
      }
      if (event.key === 'Escape') setSidebar(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  function navigate(next: Page) {
    if (next !== page) {
      const url = new URL(window.location.href)
      if (next === 'components') url.searchParams.delete('page')
      else url.searchParams.set('page', next)
      window.history.pushState(null, '', url)
      setPage(next)
      window.scrollTo({ top: 0 })
    }
    setQuery('')
    setSidebar(false)
  }
  function notify(message: string) {
    setToast((current) => ({ open: true, message, key: current.key + 1 }))
  }
  function applyThemeConfig(next: ThemeConfig) {
    setThemeConfig(next)
    try {
      themeStorage.save(next)
    } catch (error) {
      notify(`主题未保存，因为${describeStorageFailure(error)}。当前外观已保留。`)
    }
  }
  const sections = [
    // Cells in a row stretch to one height, so sections of similar content height sit side by side.
    { id: 'actions', category: 'basic', search: '按钮 提示 Button HoverTips WhatsThis', content: <ActionsDemo /> },
    {
      id: 'navigation',
      category: 'navigation',
      search: '导航 标签页 Tabs TabList TabPanel Breadcrumb Pagination',
      content: <NavigationDemo />,
    },
    {
      id: 'forms',
      category: 'input',
      search: '输入 表单 日期 日历 TextBox TextArea NumberBox ComboBox DatePicker Field',
      content: <FormsDemo />,
    },
    {
      id: 'choices',
      category: 'input',
      search: '开关 选项 CheckBox Switch RadioButton Slider GroupBox',
      content: <ChoicesDemo />,
    },
    {
      id: 'feedback',
      category: 'feedback',
      search: '状态 反馈 Dot Tag Badge ProgressBar Spinner Skeleton Alert',
      content: <FeedbackDemo />,
    },
    {
      id: 'overlays',
      category: 'feedback',
      search: '浮层 菜单 Dialog ContextMenu MenuItem MenuSeparator Toast',
      content: <OverlaysDemo notify={notify} />,
    },
    {
      id: 'data',
      category: 'data',
      search: '列表 表格 头像 Table TableHead TableBody TableRow TableHeader TableCell ListView ListItem Avatar Dot',
      content: <DataDemo />,
    },
    { id: 'logs', category: 'data', search: '日志 LogView LogEntry', content: <LogsDemo /> },
    {
      id: 'details',
      category: 'basic',
      search: '容器 分组 细边框 透明 圆形头像 折叠 Group Avatar circle Card Accordion AccordionItem Separator',
      content: <DetailsDemo />,
    },
  ]
  const filtered = sections.filter(
    (section) =>
      (category === 'all' || section.category === category) &&
      section.search.toLowerCase().includes(query.trim().toLowerCase())
  )
  return (
    <CakeProvider
      ref={app}
      locale="zh-CN"
      config={themeConfig}
      onThemeChange={setThemeConfig}
      density={compact ? 'compact' : 'comfortable'}
      className="demo-app"
    >
      <a className="demo-skip" href="#main">
        跳转到内容
      </a>
      <aside
        ref={sidebarElement}
        inert={mobile && !sidebar}
        className="demo-sidebar"
        data-open={sidebar}
        aria-label="主导航"
        onKeyDown={(event) => {
          if (!mobile || !sidebar || event.key !== 'Tab') return
          const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button'))
          const first = items[0]
          const last = items.at(-1)
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first?.focus()
          }
        }}
      >
        <nav className="demo-nav">
          {nav.map((item) => (
            <button
              type="button"
              key={item.page}
              className="demo-nav-item"
              aria-current={page === item.page ? 'page' : undefined}
              onClick={() => navigate(item.page)}
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="demo-sidebar-group">
          {categories.slice(1).map((item) => (
            <button
              type="button"
              className="demo-index-link"
              aria-current={page === 'components' && category === item.id ? 'true' : undefined}
              key={item.id}
              onClick={() => {
                navigate('components')
                setCategory(item.id)
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="demo-sidebar-version">{version}</span>
      </aside>
      {sidebar && (
        <button
          className="demo-sidebar-backdrop"
          tabIndex={-1}
          aria-label="关闭导航"
          onClick={() => setSidebar(false)}
        />
      )}
      <div className="demo-workspace" inert={mobile && sidebar}>
        <header className="demo-topbar">
          <Button
            className="demo-mobile-toggle"
            variant="ghost"
            aria-label="展开导航"
            aria-expanded={sidebar}
            onClick={() => setSidebar(!sidebar)}
          >
            <Icon name="menu" />
          </Button>
          <h1 className="demo-title">{pageLabel}</h1>
          <div className="demo-topbar-tools">
            {page !== 'designer' && (
              <div className="demo-search">
                <Icon name="search" size={15} />
                <TextBox
                  ref={search}
                  aria-label="搜索组件"
                  placeholder="搜索组件…"
                  value={query}
                  onChange={(event) => {
                    if (page !== 'components') navigate('components')
                    setCategory('all')
                    setQuery(event.target.value)
                  }}
                />
                <kbd className="demo-shortcut">{searchShortcut}</kbd>
              </div>
            )}
            <HoverTips content="切换明暗模式">
              <Button
                variant="ghost"
                aria-label={dark ? '切换浅色模式' : '切换深色模式'}
                onClick={() => applyThemeConfig(updateThemeConfig(themeConfig, { mode: dark ? 'light' : 'dark' }))}
              >
                <Icon name={dark ? 'sun' : 'moon'} size={17} />
              </Button>
            </HoverTips>
          </div>
        </header>
        <main className={page === 'designer' ? 'demo-main demo-main-designer' : 'demo-main'} id="main" tabIndex={-1}>
          <div className="demo-controls">
            <div className="demo-theme-options" role="group" aria-label="主题配色">
              {themePresets.map((item) => (
                <button
                  type="button"
                  className="demo-theme-button"
                  data-theme={item.id}
                  aria-pressed={settings.theme === item.id}
                  onClick={() =>
                    applyThemeConfig(updateThemeConfig(themeConfig, { scheme: item.id, mode: settings.mode }))
                  }
                  key={item.id}
                >
                  <span className="demo-theme-swatch" style={{ background: swatches.get(item.id) }} />
                  {item.name}
                </button>
              ))}
            </div>
            <div className="demo-control-tools">
              <ThemeSettings labels={themeLabels} storage={themeStorage} />
              <Switch checked={compact} onChange={(event) => setCompact(event.target.checked)}>
                紧凑间距
              </Switch>
            </div>
          </div>
          {page === 'components' && (
            <>
              {settings.theme === 'jelly' && <JellyHero />}
              <div className="demo-categories" role="group" aria-label="组件分类">
                {categories.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className="demo-category"
                    aria-pressed={category === item.id}
                    onClick={() => setCategory(item.id)}
                  >
                    {item.label}
                    {item.id === 'all' && <span className="demo-category-count">{componentCount}</span>}
                  </button>
                ))}
              </div>
              <div className="demo-gallery">
                {filtered.map((section) => (
                  <div className="demo-gallery-item" data-wide={section.id === 'data'} key={section.id}>
                    {section.content}
                  </div>
                ))}
              </div>
              {!filtered.length && (
                <div className="demo-empty">
                  <Icon name="search" size={24} />
                  <p>没有匹配 {query} 的组件。</p>
                  <Button
                    onClick={() => {
                      setQuery('')
                      setCategory('all')
                    }}
                  >
                    查看全部组件
                  </Button>
                </div>
              )}
            </>
          )}
          {page === 'example' && <Example />}
          {page === 'designer' && (
            <ThemeDesigner activeConfig={themeConfig} onApply={applyThemeConfig} onNotify={notify} />
          )}
          {page === 'presentation' && (
            <PresentationDemo
              theme={
                themePresets.some((preset) => preset.id === settings.theme) ? (settings.theme as CakeTheme) : 'blue'
              }
              mode={settings.mode}
            />
          )}
          {page === 'tokens' && <Tokens />}
          {page === 'guide' && <Guide />}
          {page === 'docs' && <AiDocs />}
          <footer className="demo-footer">
            <a className="demo-link" href="https://github.com/hatsune-miku/cakeui">
              GitHub
            </a>
            <a className="demo-link" href="/?page=docs">
              AI 技术文档
            </a>
            <a className="demo-link" href="https://www.npmjs.com/package/@a1knla/cakeui">
              npm
            </a>
          </footer>
        </main>
      </div>
      <Toast
        key={toast.key}
        open={toast.open}
        onOpenChange={(open) => setToast((current) => ({ ...current, open }))}
        closeLabel="关闭通知"
      >
        <Dot tone="success" />
        {toast.message}
      </Toast>
    </CakeProvider>
  )
}
