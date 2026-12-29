import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from 'react'

import {
  designerGroups,
  draftStorageKey,
  fieldsForTokens,
  newTemplateDraft,
  parseDesignerColor,
  readSavedDraft,
  recolor,
  replacePackageToken,
} from './model'

import { Alert, Badge, Button, CheckBox, Dot, ProgressBar, Switch, Tag, TextArea, TextBox } from '../../../../src'
import {
  type ResolvedThemeMode,
  type ThemeConfig,
  type ThemePackage,
  type ThemePalettePreset,
  type ThemePresetInfo,
  builtInThemePackages,
  createThemeConfig,
  generateTheme,
  parseThemePackage,
  resolveThemeOptions,
  resolveThemePreset,
  serializeThemePackage,
  themeContrast,
  themePackageToConfig,
  themePresets,
} from '../../../../src/theme'
import { Icon } from '../Icon'

import './index.scss'

export interface ThemeDesignerProps {
  activeConfig: ThemeConfig
  onApply: (config: ThemeConfig) => void
  onNotify?: (message: string) => void
}

// Special editions carry more than color, so only plain palettes can start a JSON package.
const palettes = themePresets.filter((preset) => !preset.special) as (ThemePresetInfo & { id: ThemePalettePreset })[]
const templateSwatches = new Map(
  palettes.map((preset) => {
    const theme = generateTheme(createThemeConfig({ scheme: preset.id, mode: 'light' }))
    return [
      preset.id,
      {
        canvas: theme.pairs.canvas.background,
        primary: theme.pairs.accent.background,
        soft: theme.pairs.accentSoft.background,
        ink: theme.pairs.canvas.foreground,
      },
    ]
  })
)
const swatchById = new Map(builtInThemePackages.map((pkg) => [pkg.id, pkg]))

function cloneApplied(config: ThemeConfig): { draft: ThemePackage; mode: ResolvedThemeMode } | null {
  if (config.scheme !== 'package' || !config.themePackage) return null
  const optionMode = resolveThemeOptions(config).mode
  return { draft: parseThemePackage(config.themePackage), mode: optionMode === 'dark' ? 'dark' : 'light' }
}
function firstDraft(config: ThemeConfig) {
  const saved = readSavedDraft()
  if (saved) return saved
  const applied = cloneApplied(config)
  if (applied) return applied
  const template = palettes.find((preset) => preset.id === config.scheme)?.id ?? 'flame'
  return {
    draft: newTemplateDraft(template),
    mode: resolveThemeOptions(config).mode === 'dark' ? ('dark' as const) : ('light' as const),
  }
}
function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}
function downloadText(name: string, text: string) {
  const href = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.download = name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(href), 1000)
}

interface ColorControlProps {
  token: string
  label: string
  value: string
  onChange: (value: string) => void
}

function ColorControl({ token, label, value, onChange }: ColorControlProps) {
  const id = useId()
  const parsed = parseDesignerColor(value)!
  const [text, setText] = useState(parsed.value)
  useEffect(() => setText(parsed.value), [parsed.value])
  function commit(raw: string) {
    const color = parseDesignerColor(raw)
    if (!color) {
      setText(parsed.value)
      return
    }
    onChange(color.value)
    setText(color.value)
  }
  function setAlpha(percent: number) {
    const color = parseDesignerColor(recolor(parsed.hex, Math.round((percent / 100) * 255)))!
    onChange(color.value)
  }
  return (
    <div className="designer-color" data-token={token}>
      <div className="designer-color-head">
        <label htmlFor={id + '-hex'}>{label}</label>
        <code>{token}</code>
      </div>
      <div className="designer-color-controls">
        <span
          className="designer-picker"
          data-translucent={parsed.alpha < 255}
          style={{ '--picker-color': parsed.value } as CSSProperties}
        >
          <input
            type="color"
            aria-label={`${label}拾色器`}
            value={parsed.hex}
            onChange={(event) => onChange(recolor(event.currentTarget.value, parsed.alpha))}
          />
        </span>
        <TextBox
          id={id + '-hex'}
          className="designer-color-text"
          aria-label={`${label}色值`}
          value={text}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => setText(event.currentTarget.value)}
          onBlur={(event) => commit(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
            if (event.key === 'Escape') {
              setText(parsed.value)
              event.currentTarget.blur()
            }
          }}
        />
        {parsed.alpha < 255 && (
          <label className="designer-alpha" htmlFor={id + '-alpha'}>
            <span className="visually-hidden">{label}不透明度</span>
            <input
              id={id + '-alpha'}
              type="range"
              min={0}
              max={100}
              value={Math.round((parsed.alpha / 255) * 100)}
              onChange={(event) => setAlpha(Number(event.currentTarget.value))}
            />
            <output>{Math.round((parsed.alpha / 255) * 100)}%</output>
          </label>
        )}
      </div>
    </div>
  )
}

export function ThemeDesigner({ activeConfig, onApply, onNotify }: ThemeDesignerProps) {
  const [initial] = useState(() => firstDraft(activeConfig))
  const [draft, setDraft] = useState<ThemePackage>(initial.draft)
  const [mode, setMode] = useState<ResolvedThemeMode>(initial.mode)
  const [status, setStatus] = useState<{ tone: 'success' | 'danger' | 'accent'; message: string } | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const nameId = useId()
  const idId = useId()
  const descriptionId = useId()
  const template = draft.basedOn ? resolveThemePreset(draft.basedOn) : null

  useEffect(() => {
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify({ draft, mode }))
    } catch {
      // A blocked or full storage only loses the convenience draft; Export still preserves it.
    }
  }, [draft, mode])

  const previewPackage = useMemo<ThemePackage>(() => ({ ...draft, name: draft.name.trim() || '未命名主题' }), [draft])
  const generated = useMemo(
    () => generateTheme(themePackageToConfig(previewPackage, { mode }), mode),
    [previewPackage, mode]
  )
  const fields = fieldsForTokens(draft.modes[mode].tokens)
  const activeApplied = activeConfig.scheme === 'package' && activeConfig.themePackage
  const applied =
    activeApplied &&
    resolveThemeOptions(activeConfig).mode === mode &&
    serializeThemePackage(activeConfig.themePackage!) === serializeThemePackage(draft)

  function chooseTemplate(id: ThemePalettePreset) {
    setDraft(newTemplateDraft(id))
    setStatus({ tone: 'accent', message: `已新建 ${resolveThemePreset(id).name} 主题包草稿。` })
  }
  function changeToken(token: string, color: string) {
    setDraft((current) => replacePackageToken(current, mode, token, color))
    setStatus(null)
  }
  function exportPackage() {
    try {
      const text = serializeThemePackage(draft)
      downloadText(draft.id + '.cakeui-theme.json', text)
      setStatus({ tone: 'success', message: `已导出 ${draft.id}.cakeui-theme.json` })
      onNotify?.('主题包已导出')
    } catch (error) {
      setStatus({ tone: 'danger', message: '无法导出：' + errorMessage(error) })
    }
  }
  async function importPackage(file: File) {
    try {
      const pkg = parseThemePackage(await file.text())
      setDraft(pkg)
      setStatus({ tone: 'success', message: `已导入「${pkg.name}」：${pkg.id} · light / dark 两套颜色。` })
      onNotify?.(`已导入主题包「${pkg.name}」`)
    } catch (error) {
      setStatus({ tone: 'danger', message: '导入失败：' + errorMessage(error) })
    }
  }
  function applyDraft() {
    try {
      const pkg = parseThemePackage(draft)
      setDraft(pkg)
      onApply(themePackageToConfig(pkg, { mode }))
      const warnings = generateTheme(themePackageToConfig(pkg, { mode }), mode).contrastIssues.length
      const message = warnings
        ? `已将「${pkg.name}」应用到 Gallery；当前模式有 ${warnings} 个色对低于 4.5:1。`
        : `已将「${pkg.name}」应用到 Gallery，light / dark 两套颜色均已保存。`
      setStatus({ tone: warnings ? 'accent' : 'success', message })
      onNotify?.(`已应用主题包「${pkg.name}」`)
    } catch (error) {
      setStatus({ tone: 'danger', message: '无法应用：' + errorMessage(error) })
    }
  }
  async function restoreApplied() {
    const appliedDraft = cloneApplied(activeConfig)
    if (appliedDraft) {
      setDraft(appliedDraft.draft)
      setMode(appliedDraft.mode)
      setStatus({ tone: 'accent', message: '已还原为 Gallery 当前应用的主题包草稿。' })
    } else {
      const id = palettes.find((preset) => preset.id === activeConfig.scheme)?.id ?? 'blue'
      setDraft(newTemplateDraft(id))
      setStatus({ tone: 'accent', message: '已从当前内置主题重新创建草稿。' })
    }
  }

  const readings = [
    ['正文 / 页面', themeContrast(generated.pairs.canvas.foreground, generated.pairs.canvas.background)],
    ['正文 / 卡片', themeContrast(generated.pairs.surface.foreground, generated.pairs.surface.background)],
    ['主按钮文字', themeContrast(generated.pairs.accent.foreground, generated.pairs.accent.background)],
  ] as const

  return (
    <div className="demo-designer">
      <section className="designer-hero">
        <div>
          <p>
            从内置配色复制一个模板，在浅色与深色中逐个校准颜色，实时预览真实组件；完成后
            <strong> 应用到 Gallery </strong>，或导出可移植的 JSON 主题包。
          </p>
        </div>
        <div className="designer-actions">
          <input
            ref={fileInput}
            className="visually-hidden"
            type="file"
            accept=".json,application/json"
            aria-label="选择要导入的主题包 JSON"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) void importPackage(file)
            }}
          />
          <Button onClick={() => fileInput.current?.click()}>
            <Icon name="upload" size={16} />
            导入 JSON
          </Button>
          <Button onClick={exportPackage}>
            <Icon name="download" size={16} />
            导出 JSON
          </Button>
          <Button variant="primary" onClick={applyDraft}>
            <Icon name={applied ? 'check' : 'brush'} size={16} />
            {applied ? '已应用到 Gallery' : '应用到 Gallery'}
          </Button>
        </div>
      </section>

      {status && (
        <Alert className="designer-status" tone={status.tone}>
          <Icon name={status.tone === 'danger' ? 'close' : status.tone === 'success' ? 'check' : 'sliders'} size={16} />
          <span>{status.message}</span>
        </Alert>
      )}

      <section className="designer-templates" aria-labelledby={titleId}>
        <div className="designer-section-head">
          <div>
            <h2 id={titleId}>选择内置主题作为模板</h2>
            <p>选择会新建一份独立副本，不会改写内置主题。</p>
          </div>
        </div>
        <div className="designer-template-grid" role="group" aria-label="内置主题模板">
          {palettes.map((preset) => {
            const swatch = templateSwatches.get(preset.id)!
            const pkg = swatchById.get(preset.id)!
            const active = draft.basedOn === preset.id
            return (
              <button
                type="button"
                className="designer-template"
                key={preset.id}
                aria-pressed={active}
                onClick={() => chooseTemplate(preset.id)}
                title={pkg.description}
              >
                <span
                  className="designer-template-art"
                  aria-hidden="true"
                  style={
                    {
                      '--sample-bg': swatch.canvas,
                      '--sample-primary': swatch.primary,
                      '--sample-soft': swatch.soft,
                      '--sample-ink': swatch.ink,
                    } as CSSProperties
                  }
                >
                  <i />
                  <b />
                  <em />
                </span>
                <span className="designer-template-copy">
                  <b>{preset.name}</b>
                  <small>{preset.id}</small>
                </span>
                {active && <Icon name="check" size={14} />}
              </button>
            )
          })}
        </div>
      </section>

      <div className="designer-workspace">
        <aside className="designer-preview-column" aria-label="实时主题预览">
          <div className="designer-preview-sticky">
            <div className="designer-panel-head">
              <div>
                <h3>{mode === 'light' ? '浅色预览' : '深色预览'}</h3>
              </div>
              <div className="designer-mode" role="group" aria-label="编辑与预览模式">
                {(['light', 'dark'] as const).map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-pressed={mode === item}
                    onClick={() => {
                      setMode(item)
                      setStatus(null)
                    }}
                  >
                    <Icon name={item === 'light' ? 'sun' : 'moon'} size={14} />
                    {item === 'light' ? '浅色' : '深色'}
                  </button>
                ))}
              </div>
            </div>
            <div
              className="cake-theme designer-preview"
              data-mode={mode}
              data-density="comfortable"
              style={generated.variables as CSSProperties}
            >
              <div className="designer-preview-top">
                <div className="designer-preview-brand">
                  <span className="designer-preview-mark">
                    <Dot tone="accent" />
                  </span>
                  <span>
                    <b>{draft.name.trim() || '未命名主题'}</b>
                    <small>{draft.description?.trim() || '由 CakeUI 主题设计器创建'}</small>
                  </span>
                </div>
                <Badge>v1.0</Badge>
              </div>
              <div className="designer-preview-hero">
                <h4>Preview 效果预览</h4>
                <p>这是一张使用当前主题包渲染的真实组件预览；切换浅色或深色查看两套独立配色。</p>
                <div className="designer-preview-actions">
                  <Button variant="primary">开始使用</Button>
                  <Button>查看详情</Button>
                  <Button variant="ghost">稍后再说</Button>
                </div>
              </div>
              <div className="designer-preview-form">
                <TextBox defaultValue="hello@cakeui.design" aria-label="预览邮箱" />
                <Button variant="primary">订阅更新</Button>
              </div>
              <div className="designer-preview-tags">
                <Tag tone="accent">主题包</Tag>
                <Tag tone="success">已保存</Tag>
                <Tag tone="warning">低对比度警告</Tag>
                <Tag tone="danger">需检查</Tag>
                <Tag>草稿</Tag>
              </div>
              <Alert tone="success">
                <Icon name="check" size={15} />
                JSON 主题包可导入、导出，并由 CakeUI 直接解析与应用。
              </Alert>
              <Alert tone="danger">
                <Icon name="circle" size={15} />
                红色状态使用当前主题包的 danger 色对。
              </Alert>
              <div className="designer-preview-progress">
                <div className="designer-preview-progress-head">
                  <b>调色进度</b>
                  <span>72%</span>
                </div>
                <ProgressBar value={72} aria-label="预览进度" />
              </div>
              <div className="designer-preview-checks">
                <Switch defaultChecked aria-label="预览开关" />
                <CheckBox defaultChecked>同步到深色模式</CheckBox>
                <CheckBox>允许文本选中</CheckBox>
              </div>
              <div className="designer-preview-palette" aria-label="当前配色速览">
                {(['canvas', 'accent', 'accentSoft', 'surface', 'accentHover', 'accentActive'] as const).map((name) => (
                  <span key={name} title={name}>
                    <i
                      style={{
                        background: generated.pairs[name].background,
                        color: generated.pairs[name].foreground,
                      }}
                    >
                      Aa
                    </i>
                    <small>{generated.pairs[name].background}</small>
                  </span>
                ))}
              </div>
            </div>
            <div className="designer-readings">
              {readings.map(([label, ratio]) => (
                <div key={label} className="designer-reading" data-low={ratio < 4.5}>
                  <span>{label}</span>
                  <strong>{ratio.toFixed(2)} : 1</strong>
                </div>
              ))}
              <div className="designer-reading" data-low={generated.contrastIssues.length > 0}>
                <span>整包检查</span>
                <strong>
                  {generated.contrastIssues.length ? `${generated.contrastIssues.length} 项低于 4.5` : '全部 ≥ 4.5'}
                </strong>
              </div>
            </div>
            {generated.contrastIssues.length > 0 && (
              <p className="designer-warning" role="status">
                当前{mode === 'light' ? '浅色' : '深色'}有 {generated.contrastIssues.length} 组语义文字低于 4.5:1：
                {generated.contrastIssues.map((issue) => issue.pair).join('、')}。仍可导出，但建议校准后再发布。
              </p>
            )}
          </div>
        </aside>

        <section className="designer-editor" aria-labelledby="designer-editor-title">
          <div className="designer-editor-top">
            <div>
              <h3 id="designer-editor-title">编辑{mode === 'light' ? '浅色' : '深色'}颜色</h3>
              <p>
                当前模式有 {fields.length} 个可编辑颜色
                token。修改立即反映在左侧预览；另一套模式保留自己的颜色，可随时切换继续编辑。
              </p>
            </div>
          </div>
          <div className="designer-meta">
            <div className="designer-field">
              <label htmlFor={nameId}>主题名称</label>
              <TextBox
                id={nameId}
                value={draft.name}
                maxLength={80}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  setDraft((current) => ({ ...current, name: value }))
                  setStatus(null)
                }}
              />
            </div>
            <div className="designer-field">
              <label htmlFor={idId}>主题标识</label>
              <TextBox id={idId} value={draft.id} readOnly />
              <small>{template ? `模板：${template.name}` : '导入的主题包'}</small>
            </div>
            <div className="designer-field designer-field-wide">
              <label htmlFor={descriptionId}>说明（可选）</label>
              <TextArea
                id={descriptionId}
                rows={2}
                value={draft.description ?? ''}
                maxLength={280}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  setDraft((current) => ({ ...current, description: value }))
                  setStatus(null)
                }}
              />
            </div>
          </div>
          <div className="designer-editor-note">
            <span>
              <Icon name="palette" size={15} />
              透明色可编辑 8 位 HEX；带透明度的 token 会出现不透明度滑块。
            </span>
            <Button size="small" variant="ghost" onClick={restoreApplied}>
              <Icon name="copy" size={14} />
              还原为已应用主题
            </Button>
          </div>
          {designerGroups.map((group) => {
            const groupFields = fields.filter((field) => field.group === group.id)
            if (!groupFields.length) return null
            return (
              <section className="designer-color-group" key={group.id} aria-labelledby={`designer-group-${group.id}`}>
                <div className="designer-color-group-head">
                  <div>
                    <h4 id={`designer-group-${group.id}`}>{group.title}</h4>
                    <p>{group.caption}</p>
                  </div>
                  <span>{groupFields.length}</span>
                </div>
                <div className="designer-color-grid">
                  {groupFields.map((field) => (
                    <ColorControl
                      key={field.token}
                      token={field.token}
                      label={field.label}
                      value={draft.modes[mode].tokens[field.token]}
                      onChange={(value) => changeToken(field.token, value)}
                    />
                  ))}
                </div>
              </section>
            )
          })}
          <div className="designer-export-note">
            <Icon name="box" size={17} />
            <span>
              导出的 <code>{draft.id}.cakeui-theme.json</code> 含 light / dark 各 111 个 token，可直接交给
              <code> parseThemePackage() </code>、<code>applyThemePackage()</code> 或
              <code> &lt;CakeProvider themePackage={'{…}'}&gt;</code> 使用。
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}
