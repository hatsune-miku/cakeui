import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { Modal, type ModalState } from './Modal'
import { PageBody } from './PageBody'
import { PageNote } from './PageNote'
import { PresentationTimer } from './PresentationTimer'
import { type MenuPoint, ReportMenu } from './ReportMenu'
import { TreeNavigation } from './TreeNavigation'
import { usePreference } from './preferences'
import { buildTree, layerNavigation, treeNumber } from './tree'
import type { SlideReportFont, SlideReportProps, SlideReportTheme } from './types'

import { Slide } from '../Slide'
import { SlideDeck } from '../SlideDeck'
import { SlideFooter } from '../SlideFooter'
import { SlideNavigator } from '../SlideNavigator'
import type { SlidePlayback } from '../SlidePlaybackMenu'

const palettes: SlideReportTheme[] = ['blue', 'pink', 'gold', 'dousha']
const fonts: SlideReportFont[] = ['original', 'smiley']
const modes: SlidePlayback[] = ['flat', 'tree']

export function SlideReport(props: SlideReportProps) {
  if (!props.pages.length) return <div className="cake-slide-deck-empty">暂无页面</div>
  return <Report key={props.storageKey} {...props} />
}
function Report({
  pages: input,
  author,
  role,
  period,
  title,
  assets,
  sources,
  storageKey,
  standalone = false,
  defaultPlayback = 'tree',
  defaultTheme = 'dousha',
  defaultTitleFont = 'smiley',
  defaultNotesVisible = true,
  timerMinutes = 20,
  defaultPageId,
  onPageChange,
  className,
}: SlideReportProps) {
  const pageTree = useMemo(() => buildTree(input), [input])
  const pages = pageTree.order.map((item) => item.page)
  const parts = pages.filter((p) => p.type === 'part')
  const pageCount = pageTree.roots.length
  const prefix = storageKey ? 'cake-report:' + encodeURIComponent(storageKey) + ':' : ''
  const [current, setCurrent] = useState(defaultPageId)
  const item = (current && pageTree.byId.get(current)) || pageTree.order[0]
  const index = item.index
  const id = useId()
  const [playback, setPlayback] = usePreference(prefix, 'playback', defaultPlayback, modes)
  const [palette, setPalette] = usePreference(prefix, 'palette', defaultTheme, palettes)
  const [titleFont, setTitleFont] = usePreference(prefix, 'font', defaultTitleFont, fonts)
  const [reading, setReading] = useState(false)
  const [ready, setReady] = useState(false)
  const [canFullscreen, setCanFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const [fullscreenHost, setFullscreenHost] = useState<Element | null>(null)
  const [pageNotesVisible, setPageNotesVisible] = useState(defaultNotesVisible)
  const [modal, setModal] = useState<ModalState | null>(null)
  const [menu, setMenu] = useState<MenuPoint | null>(null)
  const menuFocus = useRef<HTMLElement | null>(null)
  const deckRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const navigationVersion = useRef(0)
  const layer =
    playback === 'tree'
      ? layerNavigation(item, pageTree.roots)
      : {
          siblings: pageTree.order,
          previous: pageTree.order[index - 1],
          next: pageTree.order[index + 1],
          parent: undefined,
          child: undefined,
        }
  function setIndex(next: number) {
    if (pages[next]) setCurrent(pages[next].id)
  }
  function scrollSlide(next: number) {
    deckRef.current
      ?.querySelector<HTMLElement>('.cake-slide-deck-page > [data-page="' + (next + 1) + '"]')
      ?.scrollIntoView({ block: 'start' })
  }
  useEffect(() => {
    const host = hostRef.current!
    setCanFullscreen(document.fullscreenEnabled !== false && typeof host.requestFullscreen === 'function')
    function sync() {
      const active = document.fullscreenElement === host
      setFullscreenHost(active ? host : null)
      if (active) setPageNotesVisible(false)
    }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  useEffect(() => {
    const query = window.matchMedia?.('(max-width:640px)')
    const resize = () => setReading(Boolean(query?.matches))
    resize()
    if (standalone) {
      const hash = location.hash.slice(1)
      if (hash && pageTree.byId.has(decodeId(hash))) setCurrent(decodeId(hash))
      if (!query?.matches && self === top) deckRef.current?.focus({ preventScroll: true })
    }
    setReady(true)
    query?.addEventListener('change', resize)
    return () => query?.removeEventListener('change', resize)
  }, [standalone])
  function decodeId(hash: string) {
    try {
      return decodeURIComponent(hash)
    } catch {
      return hash
    }
  }
  useEffect(() => {
    if (!standalone) return
    function followHash() {
      const target = pageTree.byId.get(decodeId(location.hash.slice(1)))
      if (target) navigate(target.index)
    }
    window.addEventListener('hashchange', followHash)
    return () => window.removeEventListener('hashchange', followHash)
  }, [pageTree, standalone, reading])
  const lastId = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!ready || lastId.current === item.page.id) return
    lastId.current = item.page.id
    if (standalone) {
      try {
        history.replaceState(history.state, '', '#' + encodeURIComponent(item.page.id))
      } catch {
        /* sandboxed previews */
      }
    }
    onPageChange?.(item.page.id)
  }, [item.page.id, ready, onPageChange, standalone])
  useEffect(() => {
    if (!reading) return
    if (standalone && index) scrollSlide(index)
    let frame = 0
    function update() {
      frame = 0
      let best = -1
      let distance = Infinity
      deckRef.current?.querySelectorAll('.cake-slide-deck-page > .report-slide').forEach((node, i) => {
        const rect = node.getBoundingClientRect()
        if (rect.bottom > 90 && rect.top < innerHeight && Math.abs(rect.top - 100) < distance) {
          best = i
          distance = Math.abs(rect.top - 100)
        }
      })
      if (best >= 0) setIndex(best)
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [reading, pageTree, standalone])
  async function toggleFullscreen() {
    setFullscreenError(false)
    try {
      if (document.fullscreenElement === hostRef.current) await document.exitFullscreen()
      else await hostRef.current?.requestFullscreen()
    } catch {
      setFullscreenError(true)
    }
  }
  function choosePlayback(next: SlidePlayback) {
    navigationVersion.current++
    setPlayback(next)
    if (reading) toggleReading()
    else requestAnimationFrame(() => deckRef.current?.focus({ preventScroll: true }))
  }
  function navigate(next: number) {
    if (next < 0 || next >= pages.length) return
    const navigation = ++navigationVersion.current
    setIndex(next)
    setModal(null)
    requestAnimationFrame(() => {
      if (navigation !== navigationVersion.current) return
      if (reading) scrollSlide(next)
      else deckRef.current?.focus({ preventScroll: true })
    })
  }
  function toggleReading(next = index) {
    setReading(!reading)
    requestAnimationFrame(() => {
      if (!reading) scrollSlide(next)
      else {
        if (standalone) window.scrollTo({ top: 0 })
        deckRef.current?.focus({ preventScroll: true })
      }
    })
  }
  function showNotes(next: number) {
    setModal({ mode: 'notes', index: next })
  }
  function openMenu(x: number, y: number, target: EventTarget | null) {
    const slide = target instanceof Element ? target.closest<HTMLElement>('.report-slide') : null
    const next = slide ? Number(slide.dataset.page) - 1 : index
    menuFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : deckRef.current
    setMenu({ x, y, index: next })
  }
  function closeMenu(restoreFocus = true) {
    setMenu(null)
    if (restoreFocus) menuFocus.current?.focus({ preventScroll: true })
  }
  function renderOverlay(node: ReactNode) {
    return fullscreenHost ? createPortal(node, fullscreenHost) : node
  }
  const deck = (
    <SlideDeck
      ref={deckRef}
      className="presentation-deck"
      index={index}
      onIndexChange={navigate}
      controls={false}
      focusIndicator="none"
      keyboard={false}
      view={reading ? 'document' : 'presentation'}
      ratio="16:9"
      theme={palette === 'dousha' ? 'blue' : palette}
      data-palette={palette}
      mode="light"
      labels={{
        previous: '上一页',
        next: '下一页',
        enterFullscreen: '全屏',
        exitFullscreen: '退出全屏',
        fullscreenUnavailable: '当前浏览器无法进入全屏',
        empty: '暂无页面',
        slide: '内容节点',
      }}
      aria-label={title ?? pages[0].title}
    >
      {pages.map((page, i) => (
        <Slide
          key={page.id}
          id={id + '-slide-' + page.id}
          data-page={i + 1}
          data-project={page.project}
          className={
            'report-slide ' +
            (['steps', 'timeline'].includes(page.type) ? 'layout-' + page.type : page.type) +
            (page.density ? ' ' + page.density : '') +
            ' ' +
            (page.className ?? '')
          }
          aria-label={page.title.replaceAll('\n', '')}
          tone={page.type === 'chapter' ? 'inverted' : ['part', 'closing'].includes(page.type) ? 'accent' : 'paper'}
        >
          <div className="slide-masthead" aria-hidden="true">
            <span>{period}</span>
            <span>{[author, role].filter(Boolean).join(' / ')}</span>
          </div>
          <PageBody
            page={page}
            parts={parts}
            byline={[role, author].filter(Boolean).join(' / ')}
            image={page.type === 'visual' ? assets?.[page.image] : undefined}
            onImage={() => setModal({ mode: 'image', index: i })}
          />
          <SlideFooter page={treeNumber(pageTree.order[i]) + ' / ' + pageCount} source={page.evidenceNote}>
            {page.type === 'cover' ? null : page.type === 'closing' ? (
              <span className="closing-author">{[author, role].filter(Boolean).join(' · ')}</span>
            ) : (
              page.section
            )}
          </SlideFooter>
          {pageNotesVisible && page.pageNote && (
            <PageNote id={prefix ? prefix + 'note:' + page.id : ''} text={page.pageNote} title={page.title} />
          )}
        </Slide>
      ))}
    </SlideDeck>
  )
  return (
    <div
      className={'cake-report ' + (className ?? '')}
      data-report-theme={palette}
      data-report-title-font={titleFont}
      data-standalone={standalone}
    >
      <div
        className={'app-shell' + (reading ? ' is-reading' : '')}
        onContextMenu={(event) => {
          if (modal || (event.target as Element).closest('.report-menu')) return
          event.preventDefault()
          openMenu(event.clientX, event.clientY, event.target)
        }}
        onKeyDown={(event) => {
          if (modal || menu || !(event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) return
          event.preventDefault()
          const rect = (event.target as HTMLElement).getBoundingClientRect()
          openMenu(Math.max(8, rect.left + 16), Math.max(8, rect.top + 16), event.target)
        }}
      >
        <div
          className="deck-wrap"
          ref={hostRef}
          data-playback={reading ? 'document' : playback}
          data-has-ancestors={item.ancestors.length > 0}
          onKeyDown={(event) => {
            if (
              event.defaultPrevented ||
              event.nativeEvent.isComposing ||
              reading ||
              modal ||
              menu ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              (event.target as Element).closest(
                'input, textarea, select, summary, [role="slider"], [role="textbox"], [role="combobox"], [role="listbox"], [role="tablist"], [contenteditable]:not([contenteditable="false"]), [role="menu"], dialog, audio, video, pre'
              )
            )
              return
            if (event.key === ' ' && (event.target as Element).closest('button, a, [role="button"]')) return
            const target =
              event.key === 'ArrowLeft' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)
                ? layer.previous
                : event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' '
                  ? layer.next
                  : event.key === 'ArrowUp'
                    ? pageTree.order[index - 1]
                    : event.key === 'ArrowDown'
                      ? pageTree.order[index + 1]
                      : event.key === 'Home'
                        ? layer.siblings[0]
                        : event.key === 'End'
                          ? layer.siblings.at(-1)
                          : undefined
            if (
              ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' ', 'Home', 'End'].includes(
                event.key
              )
            )
              event.preventDefault()
            if (target) navigate(target.index)
          }}
        >
          <SlideNavigator
            className="report-navigator"
            aria-label="汇报主线"
            index={item.path[0] - 1}
            onIndexChange={(rootIndex) => navigate(pageTree.roots[rootIndex].index)}
            context={
              <>
                <span>
                  主线 {item.path[0]} / {pageCount}
                </span>
                <button
                  type="button"
                  className="report-touch-menu"
                  onClick={(e) => openMenu(e.clientX, e.clientY, e.target)}
                >
                  演示菜单
                </button>
                {item.ancestors.length > 0 && (
                  <span>
                    {' '}
                    ·{' '}
                    {[...item.ancestors, item]
                      .map((node) => `${treeNumber(node)} ${node.page.title.replaceAll('\n', '')}`)
                      .join(' › ')}
                  </span>
                )}
                {!reading && playback === 'tree' && (item.ancestors.length > 0 || item.children.length > 0) && (
                  <span> · 左侧为本节页面树，缩进表示子页</span>
                )}
              </>
            }
          >
            {pageTree.roots.map((root) => (
              <span key={root.page.id}>
                {treeNumber(root)} {root.page.title.replaceAll('\n', '')}
              </span>
            ))}
          </SlideNavigator>
          {reading || playback === 'flat' ? (
            deck
          ) : (
            <TreeNavigation item={item} palette={palette} onNavigate={navigate}>
              {deck}
            </TreeNavigation>
          )}
          {!reading && (
            <div className="cake-slide-deck-controls report-controls">
              <button
                type="button"
                className="cake-slide-deck-button"
                disabled={!layer.previous}
                onClick={() => layer.previous && navigate(layer.previous.index)}
              >
                上一页
              </button>
              <span className="report-counter" role="status" aria-live="polite">
                {treeNumber(item)} / {pageCount}
              </span>
              <button
                type="button"
                className="cake-slide-deck-button"
                disabled={!layer.next}
                onClick={() => layer.next && navigate(layer.next.index)}
              >
                下一页
              </button>
              {item.parent && (
                <button type="button" className="cake-slide-deck-button" onClick={() => navigate(item.parent!.index)}>
                  返回上级
                </button>
              )}
              {layer.child && (
                <button type="button" className="cake-slide-deck-button" onClick={() => navigate(layer.child.index)}>
                  进入子页
                </button>
              )}
              <div className="report-session-controls">
                {timerMinutes !== false && Number.isFinite(timerMinutes) && timerMinutes > 0 && (
                  <PresentationTimer minutes={timerMinutes} storageKey={prefix ? prefix + 'timer' : undefined} />
                )}
                <button
                  type="button"
                  className="cake-slide-deck-button report-fullscreen"
                  disabled={!canFullscreen}
                  onClick={() => void toggleFullscreen()}
                >
                  {fullscreenHost ? '退出全屏' : '全屏'}
                </button>
              </div>
            </div>
          )}
          {fullscreenError && (
            <p className="fullscreen-error" role="alert">
              当前浏览器无法进入全屏
            </p>
          )}
        </div>
        {menu &&
          pages[menu.index] &&
          renderOverlay(
            <ReportMenu
              point={menu}
              palette={palette}
              titleFont={titleFont}
              reading={reading}
              playback={playback}
              onPlayback={choosePlayback}
              pageNotesVisible={pageNotesVisible}
              onClose={closeMenu}
              onPalette={setPalette}
              onTitleFont={setTitleFont}
              onOutline={() => setModal({ mode: 'outline', index: menu.index })}
              onNotes={() => showNotes(menu.index)}
              onPageNotes={() => setPageNotesVisible(!pageNotesVisible)}
              onReading={() => {
                setIndex(menu.index)
                toggleReading(menu.index)
              }}
            />
          )}
        {modal &&
          pages[modal.index] &&
          renderOverlay(
            <Modal
              pages={pages}
              order={pageTree.order}
              sources={sources}
              assets={assets}
              key={modal.mode + modal.index}
              state={modal}
              onClose={() => setModal(null)}
              onNavigate={navigate}
            />
          )}
      </div>
    </div>
  )
}
