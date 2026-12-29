import { useContext, useState } from 'react'

import { createExampleSlides, slideNames } from './slides'

import { ContextMenu } from '../../../../src/components/ContextMenu'
import { MenuContext } from '../../../../src/components/ContextMenu/context'
import { MenuItem } from '../../../../src/components/MenuItem'
import { SlideDeck, type SlideDeckProps, type SlideRatio, type SlideReportFont } from '../../../../src/presentation'
import { TitleFontMenu, fontNames, titleFonts } from '../../../../src/presentation/components/SlideReport/TitleFontMenu'
import { usePreference } from '../../../../src/presentation/components/SlideReport/preferences'
import { ThemeContext } from '../../../../src/theme/context'

import '../../../../src/presentation/styles.scss'
import './index.scss'

export const presentationLabels = {
  previous: '上一页',
  next: '下一页',
  enterFullscreen: '全屏演示',
  exitFullscreen: '退出全屏',
  fullscreenUnavailable: '浏览器未允许全屏，请使用独立演示页或浏览器全屏。',
  empty: '暂无幻灯片',
  slide: '第',
}

function DemoFontMenu({ value, onSelect }: { value: SlideReportFont; onSelect: (font: SlideReportFont) => void }) {
  const close = useContext(MenuContext)
  return (
    <TitleFontMenu
      value={value}
      onSelect={(font) => {
        onSelect(font)
        close?.()
      }}
    />
  )
}

export function PresentationDemo({
  theme = 'blue',
  mode = 'light',
  standalone = false,
}: Pick<SlideDeckProps, 'theme' | 'mode'> & { standalone?: boolean }) {
  const themeScope = useContext(ThemeContext)
  const [index, setIndex] = useState(0)
  const [view, setView] = useState<'presentation' | 'document'>('presentation')
  const [titleFont, setTitleFont] = usePreference('cake-gallery:slides:', 'title-font', 'original', titleFonts)
  const [ratio, setRatio] = useState<SlideRatio>('16:9')
  return (
    <div className="presentation-demo">
      <div className="presentation-demo-toolbar">
        <div className="presentation-demo-options" role="group" aria-label="浏览方式">
          <button
            type="button"
            className="presentation-demo-button"
            aria-pressed={view === 'presentation'}
            onClick={() => setView('presentation')}
          >
            逐页演示
          </button>
          <button
            type="button"
            className="presentation-demo-button"
            aria-pressed={view === 'document'}
            onClick={() => setView('document')}
          >
            连续阅读
          </button>
        </div>
        <div className="presentation-demo-options" role="group" aria-label="画布比例">
          {(['16:9', '4:3', '16:10'] as const).map((item) => (
            <button
              type="button"
              key={item}
              className="presentation-demo-button"
              aria-pressed={ratio === item}
              onClick={() => setRatio(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="presentation-demo-options presentation-demo-fonts" role="group" aria-label="标题字体">
          <span>标题字体</span>
          {titleFonts.map((font) => (
            <button
              key={font}
              type="button"
              className="presentation-demo-button"
              aria-pressed={titleFont === font}
              onClick={() => setTitleFont(font)}
            >
              <span data-font-preview={font}>{fontNames[font]}</span>
            </button>
          ))}
        </div>
        {standalone ? (
          <button type="button" className="presentation-demo-button" onClick={() => window.print()}>
            打印 / PDF
          </button>
        ) : (
          <a
            className="presentation-demo-link"
            href={`/slides.html?theme=${theme}&mode=${mode}`}
            target="_blank"
            rel="noreferrer"
          >
            独立演示 / 打印
          </a>
        )}
        <a className="presentation-demo-link" href="/report.html" target="_blank" rel="noreferrer">
          年度汇报模板
        </a>
        <span className="presentation-demo-menu-hint">右键画布打开演示菜单</span>
      </div>
      <ContextMenu
        className="presentation-demo-canvas"
        tabIndex={-1}
        menuLabel="演示菜单"
        menu={
          <>
            <DemoFontMenu value={titleFont} onSelect={setTitleFont} />
            <MenuItem onClick={() => setView(view === 'presentation' ? 'document' : 'presentation')}>
              {view === 'presentation' ? '连续阅读' : '逐页演示'}
            </MenuItem>
            {standalone && <MenuItem onClick={() => requestAnimationFrame(() => window.print())}>打印 / PDF</MenuItem>}
          </>
        }
      >
        <SlideDeck
          data-title-font={titleFont}
          config={standalone ? undefined : themeScope?.current}
          aria-label="HTML 幻灯片示例"
          index={index}
          onIndexChange={setIndex}
          view={view}
          ratio={ratio}
          theme={theme}
          mode={mode}
          labels={presentationLabels}
        >
          {createExampleSlides()}
        </SlideDeck>
      </ContextMenu>
      <div className="presentation-demo-outline" role="group" aria-label="选择幻灯片">
        {slideNames.map((name, position) => (
          <button
            type="button"
            key={name}
            className="presentation-demo-page"
            aria-pressed={position === index}
            onClick={() => {
              setIndex(position)
              setView('presentation')
            }}
          >
            <span className="presentation-demo-page-number">{String(position + 1).padStart(2, '0')}</span>
            {name}
          </button>
        ))}
      </div>
      <p className="presentation-demo-help">
        聚焦画布后，按 Shift + F10 打开演示菜单。用 ← / →、Page Up / Down、空格翻页，Home / End
        跳至首尾。窄屏可切换连续阅读。
      </p>
      {!standalone && (
        <a className="presentation-demo-link" href="/browser.html" target="_blank" rel="noreferrer">
          普通 HTML / 外部 script 引用示例
        </a>
      )}
      {!standalone && (
        <details className="presentation-demo-source">
          <summary className="presentation-demo-summary">导入与最小示例</summary>
          <pre className="presentation-demo-code">
            <code>{`import { SlideDeck, Slide, SlideHeader, SlideText } from '@a1knla/cakeui/presentation'\nimport '@a1knla/cakeui/presentation/style.css'\n\n<SlideDeck aria-label="项目汇报">\n  <Slide aria-label="本周进展">\n    <SlideHeader title="本周进展" />\n    <SlideText>完成组件与文档。</SlideText>\n  </Slide>\n</SlideDeck>`}</code>
          </pre>
          <a className="presentation-demo-link" href="/?page=docs">
            完整 API 与维护文档
          </a>
        </details>
      )}
    </div>
  )
}
