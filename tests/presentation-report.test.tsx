import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, it, vi } from 'vitest'

import { fireEvent, render } from '@testing-library/react'

import { SlideReport, type SlideReportPage } from '../src/presentation'
import { buildTree, treeNumber } from '../src/presentation/components/SlideReport/tree'

const pages: SlideReportPage[] = [
  { id: 'start', type: 'cover', title: 'Start', subtitle: 'A' },
  { id: 'end', type: 'closing', title: 'End' },
  { id: 'leaf', parentId: 'branch', type: 'rows', title: 'Leaf', rows: [['Item', <em>Summary</em>]] },
  { id: 'branch', parentId: 'start', type: 'talk', title: 'Branch', items: ['One'] },
]
describe('SlideReport', () => {
  it('validates every parent chain and numbers nested groups independently of input order', () => {
    const tree = buildTree(pages)
    expect(tree.order.map(treeNumber)).toEqual(['01', '01.1', '01.1.1', '02'])
    expect(tree.order.map((t) => t.page.id)).toEqual(['start', 'branch', 'leaf', 'end'])
    expect(() => buildTree([{ id: ' ' }])).toThrow(/empty/)
    expect(() => buildTree([...pages, pages[0]])).toThrow(/Duplicate/)
    expect(() => buildTree([pages[2]])).toThrow(/Unknown parent/)
    expect(() => buildTree([{ id: 'root' }, { id: 'a', parentId: 'b' }, { id: 'b', parentId: 'a' }])).toThrow(/Cyclic/)
  })
  it('keeps reports, keyboard focus and storage independent when embedded', () => {
    const onPageChange = vi.fn()
    const previous = window.location.href
    const { container } = render(
      <>
        <SlideReport pages={pages} onPageChange={onPageChange} timerMinutes={false} />
        <SlideReport pages={pages} defaultPlayback="flat" defaultTheme="gold" defaultTitleFont="original" />
      </>
    )
    const [one, two] = container.querySelectorAll('.cake-report')
    expect(one).toHaveAttribute('data-report-theme', 'dousha')
    expect(two).toHaveAttribute('data-report-title-font', 'original')
    expect(two).toHaveAttribute('data-report-theme', 'gold')
    expect(one.querySelector('.presentation-timer')).toBeNull()
    expect(two.querySelector('.presentation-timer')).toBeTruthy()
    fireEvent.keyDown(one.querySelector('.tree-current .cake-slide-deck')!, { key: 'ArrowRight' })
    expect(onPageChange).toHaveBeenLastCalledWith('end')
    expect(one.querySelector('[data-active=true]')).toHaveTextContent('End')
    expect(two.querySelector('[data-active=true]')).toHaveTextContent('Start')
    expect(window.location.href).toBe(previous)
    const ids = Array.from(container.querySelectorAll('[id]'), (el) => el.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('handles empty and changing input without stale page indices', () => {
    const { container, rerender } = render(<SlideReport pages={pages} defaultPageId="leaf" />)
    expect(container.querySelector('[data-active=true]')).toHaveTextContent('Summary')
    rerender(<SlideReport pages={[pages[1]]} />)
    expect(container.querySelector('[data-active=true]')).toHaveTextContent('End')
    rerender(<SlideReport pages={[]} />)
    expect(container).toHaveTextContent('暂无页面')
  })
  it('renders a zero trend and flags invalid series instead of inventing counts', () => {
    const doc = renderToStaticMarkup(
      <SlideReport
        pages={[
          { type: 'trend', title: 'Zero', id: 'zero', rows: [['Q1', 0]] },
          { type: 'bars', title: 'Empty', id: 'blank', rows: [['Q1', '']] },
          { type: 'bars', title: 'Missing', id: 'missing', series: ['A', 'B'], rows: [['Q1', 3]] },
        ]}
      />
    )
    expect(doc).not.toMatch(/NaN|Infinity/)
    expect(doc).toContain('<circle')
    expect(doc.match(/请填写非负数值/g)).toHaveLength(2)
  })
  it('renders content templates and custom React nodes without a browser-only editor', () => {
    const samples: SlideReportPage[] = [
      ...pages,
      { id: 'agenda', type: 'agenda', title: 'Agenda', items: [['1', 'Plan', 'Overview']] },
      { id: 'a', type: 'chapter', title: 'Chapter', tags: ['Tag'] },
      { id: 'b', type: 'part', title: 'Part' },
      { id: 'c', type: 'compare', title: 'Compare', headers: ['A', 'B'], rows: [['1', '2']] },
      { id: 'd', type: 'custom', title: 'Custom', content: <strong>Code</strong> },
      { id: 'e', type: 'chart', title: 'Chart', chart: <svg />, caption: 'Axis' },
      { id: 'f', type: 'stats', title: 'Stats', stats: [['12', 'Days', 'Month']] },
      { id: 'g', type: 'scope', title: 'Scope', targets: [['Goal', 'Plan']] },
      { id: 'h', type: 'steps', title: 'Steps', steps: [['1', 'Text', 'Details']] },
      { id: 'i', type: 'case', title: 'Case', symptom: 'Issue', blocks: [['Why', 'Cause']] },
      { id: 'j', type: 'evidence', title: 'Evidence', groups: [['What', 'How']] },
      { id: 'k', type: 'quarter', title: 'Quarter', rows: [['Q1', 'First\nSecond']] },
      { id: 'l', type: 'works', title: 'Works', names: ['Entry'] },
      {
        id: 'm',
        type: 'discussion',
        title: 'Discussion',
        leftTitle: 'L',
        rightTitle: 'R',
        leftItems: ['Alpha'],
        rightItems: ['Beta'],
      },
    ]
    const doc = renderToStaticMarkup(<SlideReport pages={samples} />)
    for (const sample of samples) expect(doc).toContain(sample.title)
    for (const text of ['Second', 'Code', 'Alpha', 'Axis', 'Cause', 'Details', 'Summary']) expect(doc).toContain(text)
  })
})
