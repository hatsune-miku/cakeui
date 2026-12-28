import { type CSSProperties, Fragment, useEffect, useId, useRef } from 'react'

import { type TreeItem, treeNumber } from './tree'
import type { SlideReportPage as Page, SlideReportProps } from './types'

export type ModalState = { mode: 'outline' | 'image' | 'notes'; index: number }
export function Modal({
  pages,
  order,
  sources,
  assets,
  state,
  onClose,
  onNavigate,
}: {
  pages: Page[]
  order: TreeItem<Page>[]
  sources: SlideReportProps['sources']
  assets: SlideReportProps['assets']
  state: ModalState
  onClose: () => void
  onNavigate: (index: number) => void
}) {
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const page = pages[state.index]
  const outline = state.mode === 'outline'
  const image = state.mode === 'image'
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => {
      if (node.open) node.close()
    }
  }, [])
  let section: string | undefined
  return (
    <dialog
      ref={ref}
      className={'dialog' + (image ? ' lightbox' : '')}
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) {
          const rect = ref.current!.getBoundingClientRect()
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            onClose()
        }
      }}
    >
      <div className="dialog-head">
        <h2 id={titleId}>
          {outline ? '目录' : image ? page.title + ' · 配图' : `${treeNumber(order[state.index])} / 备注与来源`}
        </h2>
        <button type="button" className="dialog-close" onClick={onClose} aria-label="关闭弹窗">
          关闭
        </button>
      </div>
      <div className="dialog-body">
        {outline ? (
          pages.map((item, i) => {
            const showSection = item.section !== section
            section = item.section
            return (
              <Fragment key={item.id}>
                {showSection && section && <h3 className="outline-group">{section}</h3>}
                <button
                  type="button"
                  className="outline-link"
                  data-depth={order[i].ancestors.length}
                  style={{ '--outline-depth': order[i].ancestors.length } as CSSProperties}
                  aria-current={i === state.index ? 'page' : undefined}
                  onClick={() => onNavigate(i)}
                >
                  <span>{treeNumber(order[i])}</span>
                  <span>{item.title.replaceAll('\n', '')}</span>
                </button>
              </Fragment>
            )
          })
        ) : image && page.type === 'visual' ? (
          <img src={assets?.[page.image] ?? page.image} alt={page.imageAlt} />
        ) : (
          <>
            <h3 className="notes-title">{page.title.replaceAll('\n', '')}</h3>
            <p className="notes-copy">
              {page.notes ?? page.pageNote ?? page.description ?? page.section ?? '暂无备注'}
            </p>
            {!!page.sources?.length && <h3 className="notes-source-title">资料来源</h3>}
            {page.sources?.map((key, i) => {
              const source = typeof key === 'string' ? (sources?.[key] ?? { title: key }) : key
              return (
                <div className="source-entry" key={i}>
                  {source.href ? (
                    <a href={source.href} target="_blank" rel="noreferrer">
                      {source.title}
                    </a>
                  ) : (
                    <strong>{source.title}</strong>
                  )}
                  <p>{source.detail}</p>
                </div>
              )
            })}
          </>
        )}
      </div>
    </dialog>
  )
}
