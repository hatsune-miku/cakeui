import { type ReactNode, useLayoutEffect, useRef } from 'react'

import { type TreeItem, treeNumber } from './tree'
import type { SlideReportPage as Page, SlideReportTheme as Palette } from './types'

import { SlideTree } from '../SlideTree'
import { SlideTreeItem } from '../SlideTreeItem'

// Clone the rendered DOM so custom content and effects only mount once.
function Thumbnail({ item, palette }: { item: TreeItem<Page>; palette: Palette }) {
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = host.current!
    const source = element
      .closest('.tree-layout')
      ?.querySelector<HTMLElement>('.tree-current .report-slide[data-page="' + (item.index + 1) + '"]')
    if (!source || typeof ResizeObserver === 'undefined') return
    const canvas = document.createElement('div')
    canvas.className = 'cake-slide-deck presentation-deck thumbnail-canvas'
    canvas.dataset.theme = palette === 'dousha' ? 'blue' : palette
    canvas.dataset.palette = palette
    canvas.dataset.mode = 'light'
    canvas.dataset.view = 'presentation'
    Object.assign(canvas.style, {
      width: '1280px',
      height: '720px',
      transformOrigin: 'top left',
      pointerEvents: 'none',
    })
    canvas.inert = true
    element.replaceChildren(canvas)
    function copy() {
      const clone = source!.cloneNode(true) as HTMLElement
      clone.removeAttribute('id')
      clone.querySelectorAll('.page-note,iframe,video,audio,script,object,embed').forEach((el) => el.remove())
      clone.querySelectorAll('[id],[name],[autofocus]').forEach((el) => {
        el.removeAttribute('id')
        el.removeAttribute('name')
        el.removeAttribute('autofocus')
      })
      canvas.replaceChildren(clone)
    }
    function resize() {
      canvas.style.transform = `scale(${element.clientWidth / 1280})`
    }
    copy()
    resize()
    const changes = new MutationObserver(copy)
    changes.observe(source, { subtree: true, childList: true, characterData: true, attributes: true })
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    return () => {
      canvas.remove()
      changes.disconnect()
      observer.disconnect()
    }
  }, [item, palette])
  return <div className="tree-thumbnail-window" ref={host} aria-hidden="true" inert />
}

export function TreeNavigation({
  item,
  palette,
  onNavigate,
  children,
}: {
  item: TreeItem<Page>
  palette: Palette
  onNavigate: (index: number) => void
  children: ReactNode
}) {
  const sidebar = useRef<HTMLElement>(null)
  const sidebarAnimation = useRef<Animation | null>(null)
  const lastLayout = useRef<{ visible: boolean; width: number } | null>(null)
  const root = item.ancestors[0] ?? item
  const visible = root.children.length > 0
  useLayoutEffect(() => {
    const region = sidebar.current!
    const previous = lastLayout.current
    const from =
      sidebarAnimation.current?.playState === 'running' ? region.getBoundingClientRect().width : (previous?.width ?? 0)
    sidebarAnimation.current?.cancel()
    const width = region.getBoundingClientRect().width
    lastLayout.current = { visible, width }
    if (
      region.animate &&
      previous &&
      previous.visible !== visible &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      sidebarAnimation.current = region.animate([{ flexBasis: `${from}px` }, { flexBasis: `${width}px` }], {
        duration: 360,
        easing: 'cubic-bezier(0.29, 0, 0, 1)',
      })
    }
  }, [visible])
  useLayoutEffect(() => {
    const region = sidebar.current!
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (lastLayout.current && sidebarAnimation.current?.playState !== 'running') {
        lastLayout.current.width = region.getBoundingClientRect().width
      }
    })
    observer.observe(region)
    return () => {
      observer.disconnect()
      sidebarAnimation.current?.cancel()
    }
  }, [])
  function renderItem(node: TreeItem<Page>): ReactNode {
    return (
      <SlideTreeItem
        key={node.page.id}
        className="tree-thumbnail"
        data-thumb-id={node.page.id}
        current={item === node}
        aria-label={`${treeNumber(node)} ${node.page.title.replaceAll('\n', '')}`}
        onClick={() => onNavigate(node.index)}
        thumbnail={<Thumbnail item={node} palette={palette} />}
        label={
          <span className="tree-thumbnail-caption">
            <span className="tree-node-number">{treeNumber(node)}</span>
            <span>{node.page.title.replaceAll('\n', '')}</span>
          </span>
        }
      >
        {node.children.map(renderItem)}
      </SlideTreeItem>
    )
  }
  return (
    <div className="tree-layout">
      <aside className="tree-sidebar" aria-label="页面缩略图" ref={sidebar} aria-hidden={!visible} inert={!visible}>
        <SlideTree
          key={root.page.id}
          aria-label={`${root.page.title.replaceAll('\n', '')}的页面树`}
          labels={{ expand: '展开子页', collapse: '收起子页' }}
        >
          {visible && renderItem(root)}
        </SlideTree>
      </aside>
      <div className="tree-current" data-node-id={item.page.id}>
        {children}
      </div>
    </div>
  )
}
