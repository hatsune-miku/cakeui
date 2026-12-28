import { useLayoutEffect, useRef } from 'react'

import type { SlideReportTheme as Palette, SlideReportFont as TitleFont } from './types'

import { type SlidePlayback, SlidePlaybackMenu } from '../SlidePlaybackMenu'
import { SlideSubmenu } from '../SlideSubmenu'

const titleFonts: { id: TitleFont; label: string }[] = [
  { id: 'original', label: '原字体' },
  { id: 'smiley', label: 'smiley-sans' },
]
export interface MenuPoint {
  x: number
  y: number
  index: number
}
const palettes: { id: Palette; label: string }[] = [
  { id: 'blue', label: '蓝色' },
  { id: 'pink', label: '粉色' },
  { id: 'gold', label: '金色' },
  { id: 'dousha', label: '豆沙' },
]

export function ReportMenu({
  point,
  palette,
  titleFont,
  reading,
  playback,
  onPlayback,
  pageNotesVisible,
  onClose,
  onPalette,
  onTitleFont,
  onOutline,
  onReading,
  onNotes,
  onPageNotes,
}: {
  point: MenuPoint
  palette: Palette
  titleFont: TitleFont
  reading: boolean
  playback: SlidePlayback
  onPlayback: (playback: SlidePlayback) => void
  pageNotesVisible: boolean
  onClose: (restoreFocus?: boolean) => void
  onPalette: (palette: Palette) => void
  onTitleFont: (font: TitleFont) => void
  onOutline: () => void
  onReading: () => void
  onNotes: () => void
  onPageNotes: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useLayoutEffect(() => {
    const menu = ref.current!
    menu.showPopover()
    const rect = menu.getBoundingClientRect()
    menu.style.left = `${Math.max(8, Math.min(point.x, innerWidth - rect.width - 8))}px`
    menu.style.top = `${Math.max(8, Math.min(point.y, innerHeight - rect.height - 8))}px`
    menu.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
    const origins = [document.scrollingElement, ...document.querySelectorAll('.cake-slide-content')]
      .filter((node): node is Element => !!node)
      .map((node) => ({ node, top: node.scrollTop, left: node.scrollLeft }))
    const outside = (event: PointerEvent) => {
      if (!menu.contains(event.target as Node)) closeRef.current(false)
    }
    const dismiss = (event: Event) => {
      if (!menu.contains(event.target as Node)) closeRef.current(false)
    }
    const scrolled = (event: Event) => {
      if (
        !menu.contains(event.target as Node) &&
        origins.some(({ node, top, left }) => node.scrollTop !== top || node.scrollLeft !== left)
      )
        closeRef.current(false)
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('scroll', scrolled, true)
    window.addEventListener('resize', dismiss)
    window.addEventListener('blur', dismiss)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('scroll', scrolled, true)
      window.removeEventListener('resize', dismiss)
      window.removeEventListener('blur', dismiss)
      if (menu.matches(':popover-open')) menu.hidePopover()
    }
  }, [point])
  const act = (callback: () => void) => {
    onClose()
    callback()
  }
  return (
    <div
      ref={ref}
      popover="manual"
      role="menu"
      aria-label="演示菜单"
      className="report-menu"
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape' || event.key === 'Tab') {
          event.preventDefault()
          onClose()
        } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault()
          const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button')].filter(
            (item) => item.closest('[role="menu"]') === event.currentTarget
          )
          const current = items.indexOf(document.activeElement as HTMLButtonElement)
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? items.length - 1
                : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
          items[next].focus()
        }
      }}
    >
      <button type="button" role="menuitem" onClick={() => act(onOutline)}>
        目录
      </button>
      <SlidePlaybackMenu
        aria-label="播放方式"
        value={reading ? undefined : playback}
        labels={{ flat: '平铺播放', tree: '树形播放' }}
        onValueChange={(value) => act(() => onPlayback(value))}
      />
      <button type="button" role="menuitem" onClick={() => act(onReading)}>
        {reading ? '切换演示' : '连续阅读'}
      </button>
      <button type="button" role="menuitem" onClick={() => act(onNotes)}>
        当前页来源
      </button>
      <button type="button" role="menuitemcheckbox" aria-checked={pageNotesVisible} onClick={() => act(onPageNotes)}>
        页面备注{' '}
        <span className="menu-check" aria-hidden="true">
          {pageNotesVisible ? '✓' : ''}
        </span>
      </button>
      <div role="separator" className="menu-divider" />
      <div role="group" aria-label="配色" className="menu-colors">
        {palettes.map((item) => (
          <button
            type="button"
            key={item.id}
            role="menuitemradio"
            className="palette-button"
            data-palette={item.id}
            aria-label={item.label + '配色'}
            aria-checked={palette === item.id}
            onClick={() => act(() => onPalette(item.id))}
          >
            <span aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
      <div role="separator" className="menu-divider" />
      <SlideSubmenu label="标题字体" menuLabel="标题字体" backLabel="返回演示菜单">
        {titleFonts.map((item) => (
          <button
            type="button"
            key={item.id}
            role="menuitemradio"
            aria-checked={titleFont === item.id}
            className="menu-font-option"
            onClick={() => act(() => onTitleFont(item.id))}
          >
            {item.label}
            <span className="menu-check" aria-hidden="true">
              {titleFont === item.id ? '✓' : ''}
            </span>
          </button>
        ))}
      </SlideSubmenu>
      <div role="separator" className="menu-divider" />
      <button type="button" role="menuitem" onClick={() => act(() => requestAnimationFrame(() => window.print()))}>
        打印 / PDF
      </button>
    </div>
  )
}
