import type { ReactNode } from 'react'

import { Plot } from './Plot'
import { ProductImage } from './ProductImage'
import type { SlideReportPage as Page } from './types'

import { SlideColumns } from '../SlideColumns'
import { SlideFigure } from '../SlideFigure'
import { SlideHeader } from '../SlideHeader'
import { SlideList } from '../SlideList'
import { SlideListItem } from '../SlideListItem'
import { SlideStat } from '../SlideStat'
import { SlideText } from '../SlideText'
import { SlideTitle } from '../SlideTitle'

function Takeaway({ text }: { text?: ReactNode }) {
  return text ? <p className="takeaway">{text}</p> : null
}
function Lead({ text }: { text?: ReactNode }) {
  return text ? <SlideText size="lead">{text}</SlideText> : null
}
function Items({ values }: { values: readonly ReactNode[] }) {
  return (
    <SlideList>
      {values.map((value, i) => (
        <SlideListItem key={i}>{value}</SlideListItem>
      ))}
    </SlideList>
  )
}

export function PageBody({
  page,
  parts,
  byline,
  image,
  onImage,
}: {
  page: Page
  parts: readonly Page[]
  byline: string
  image?: string
  onImage: () => void
}) {
  const title =
    page.accentTitle && page.title.startsWith(page.accentTitle) ? (
      <>
        <span className="title-accent">{page.accentTitle}</span>
        {page.title.slice(page.accentTitle.length)}
      </>
    ) : (
      page.title
    )
  const contextLabel = [page.project && !page.title.includes(page.project) ? page.project : '', page.label]
    .filter(Boolean)
    .join(' · ')
  const header = (
    <SlideHeader label={contextLabel || undefined} title={title} description={page.description || undefined} />
  )
  switch (page.type) {
    case 'cover':
      return (
        <>
          <svg
            className="cover-lines"
            viewBox="0 0 1280 720"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            focusable="false"
          >
            {[0, 64, 128, 192, 256, 320].map((offset) => (
              <path
                key={offset}
                transform={`translate(${offset} 0)`}
                d="M 700 -100 C 846 78 914 232 868 394 S 694 658 554 820"
              />
            ))}
          </svg>
          <div className="cover-top">{page.byline ?? byline}</div>
          <div className="cover-main">
            <SlideTitle level={1} size="display">
              {page.title}
            </SlideTitle>
            {page.subtitle && <div className="cover-period">{page.subtitle}</div>}
          </div>
        </>
      )
    case 'agenda':
      return (
        <>
          {header}
          <div className="agenda-list">
            {page.items.map(([number, title, detail]) => (
              <div className="agenda-item" key={number}>
                <span className="agenda-num">{number}</span>
                <span className="agenda-name">{title}</span>
                <span className="agenda-detail">{detail}</span>
              </div>
            ))}
          </div>
        </>
      )
    case 'quarter':
      return (
        <>
          {header}
          <div className={'quarter-overview' + (page.rows.length === 1 ? ' quarter-overview-single' : '')}>
            {page.rows.map(([period, text]) => (
              <section className="quarter-group" key={period}>
                <div className="quarter-heading">{period && <h3>{period}</h3>}</div>
                <table className="quarter-table" aria-label={period + '清单'}>
                  <tbody>
                    {Array.from({ length: Math.ceil(text.split('\n').filter(Boolean).length / 2) }, (_, i) => {
                      const names = text.split('\n').filter(Boolean)
                      return (
                        <tr key={i}>
                          {[names[i * 2], names[i * 2 + 1] ?? ''].map((name, column) => (
                            <td
                              key={column}
                              className={page.highlights?.includes(name) ? 'quarter-highlight' : undefined}
                            >
                              {name}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'custom':
      return (
        <>
          {!page.hideHeader && header}
          {page.content}
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'trend':
    case 'bars':
    case 'chart':
      return (
        <>
          {header}
          <figure className="report-chart">
            {page.type === 'chart' ? page.chart : <Plot page={page} />}
            {page.caption && <figcaption>{page.caption}</figcaption>}
          </figure>
        </>
      )
    case 'part':
      return (
        <div className="part-body">
          <ol className="part-overview" aria-label="汇报章节">
            {parts.map((part, index) => {
              const current = part.id === page.id
              return (
                <li key={part.id} className="part-entry" aria-current={current ? 'step' : undefined}>
                  <span className="part-number">
                    {part.type === 'part' && (part.number ?? String(index + 1).padStart(2, '0'))}
                  </span>
                  {current ? (
                    <SlideTitle size="display">{page.title}</SlideTitle>
                  ) : (
                    <p className="part-name">{part.title}</p>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )
    case 'chapter':
      return (
        <>
          <p className="section-no">{page.label}</p>
          <h2 className="chapter-word">{page.title}</h2>
          <p className="chapter-subtitle">{page.subtitle}</p>
          {page.tags && page.tags.length > 0 && (
            <div className="chapter-tags">
              {page.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          )}
        </>
      )
    case 'timeline':
      return (
        <>
          {header}
          <Lead text={page.lead} />
          <div className="timeline">
            {page.events.map(([date, title, copy]) => (
              <div className="timeline-event" key={date}>
                <p className="timeline-date">{date}</p>
                <h3 className="timeline-title">{title}</h3>
                <p className="timeline-copy">{copy}</p>
              </div>
            ))}
          </div>
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'visual':
      return (
        <>
          {header}
          <SlideColumns
            className={
              'visual-columns' +
              (page.imageFocus ? ' visual-columns-image-focus' : '') +
              (page.imageCalloutTitle ? ' visual-columns-annotated' : '')
            }
          >
            <div className="visual-points">
              {page.points.map(([title, copy]) => (
                <div className="visual-point" key={title}>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              ))}
            </div>
            <SlideFigure
              className={'product-figure' + (page.imageCalloutTitle ? ' product-figure-annotated' : '')}
              caption={page.caption ?? '点击放大'}
            >
              <ProductImage page={page} src={image ?? page.image} onImage={onImage} />
            </SlideFigure>
          </SlideColumns>
        </>
      )
    case 'steps':
      return (
        <>
          {header}
          <Lead text={page.lead} />
          <div className="steps">
            {page.steps.map(([number, title, copy]) => (
              <div className="step" key={title}>
                <p className="step-label">{number}</p>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'compare':
    case 'table':
      return (
        <>
          {header}
          <Lead text={page.lead} />
          <table className="comparison" aria-label={page.title}>
            <thead>
              <tr>
                {page.headers.map((text, i) => (
                  <th key={i} scope="col">
                    {text}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((text, j) =>
                    j === 0 ? (
                      <th key={j} scope="row">
                        {text}
                      </th>
                    ) : (
                      <td key={j}>{text}</td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {page.chain && page.chain.length > 0 && (
            <ol className="comparison-chain" aria-label="流程">
              {page.chain.map(([tool, purpose]) => (
                <li key={tool}>
                  <h3>{tool}</h3>
                  <p>{purpose}</p>
                </li>
              ))}
            </ol>
          )}
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'case':
      return (
        <>
          {header}
          <p className="case-symptom">{page.symptom}</p>
          <ul className="case-points">
            {page.blocks.map(([title, copy]) => (
              <li key={title}>
                <strong>{title}：</strong>
                {copy}
              </li>
            ))}
          </ul>
          <p className="case-boundary">{page.boundary}</p>
        </>
      )
    case 'talk':
      return (
        <>
          {header}
          <div className="talk-content">
            {page.lead && <p className="talk-lead">{page.lead}</p>}
            <ul className="talk-points">
              {page.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'works':
      return (
        <>
          {header}
          <ul className="works-list">
            {page.names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </>
      )
    case 'rows':
      return (
        <>
          {header}
          <div className="feature-rows">
            {page.rows.map(([title, copy]) => (
              <div className="feature-row" key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'stats':
      return (
        <>
          {header}
          {page.modules?.length ? (
            <div className="module-strip">
              {page.modules.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          ) : null}
          {page.stats.length > 0 && (
            <SlideColumns columns={2} className="stats-grid">
              {page.stats.map(([value, label, detail]) => (
                <SlideStat key={label} value={value} label={label} detail={detail} />
              ))}
            </SlideColumns>
          )}
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'split':
    case 'discussion':
      return (
        <>
          {header}
          <SlideColumns className="split-content">
            <div className="split-side">
              <h3>{page.leftTitle}</h3>
              <Items values={page.leftItems} />
            </div>
            <div className="split-side">
              <h3>{page.rightTitle}</h3>
              <Items values={page.rightItems} />
            </div>
          </SlideColumns>
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'scope':
      return (
        <>
          {header}
          <Lead text={page.lead} />
          <div className="target-grid">
            {page.targets.map(([title, copy]) => (
              <div className="target" key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
          <Takeaway text={page.takeaway} />
        </>
      )
    case 'closing':
      return (
        <div className="closing-main">
          <SlideTitle>{page.title}</SlideTitle>
          {page.subtitle && <p className="closing-subtitle">{page.subtitle}</p>}
        </div>
      )
    case 'evidence':
      return (
        <>
          {header}
          <div className="evidence-grid">
            {page.groups.map(([title, copy]) => (
              <div className="evidence-group" key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
          <Takeaway text={page.takeaway} />
        </>
      )
  }
}
