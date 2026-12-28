import type { ReactNode } from 'react'

import type { SlidePlayback } from '../SlidePlaybackMenu'

export type SlideReportTheme = 'dousha' | 'blue' | 'pink' | 'gold'
export type SlideReportFont = 'smiley' | 'original'
export interface SlideReportSource {
  title: string
  detail?: string
  href?: string
}
export type SlideReportPair = readonly [string, ReactNode]
export type SlideReportTriple = readonly [string, string, ReactNode]

export interface SlideReportBase {
  id: string
  parentId?: string
  title: string
  section?: string
  label?: string
  project?: string
  accentTitle?: string
  description?: ReactNode
  evidenceNote?: ReactNode
  pageNote?: string
  notes?: ReactNode
  sources?: readonly (string | SlideReportSource)[]
  density?: 'normal' | 'compact' | 'spacious'
  className?: string
}
export type SlideReportPage = SlideReportBase &
  (
    | { type: 'cover'; subtitle?: string; byline?: string }
    | { type: 'agenda'; items: readonly SlideReportTriple[] }
    | { type: 'part'; number?: string }
    | { type: 'chapter'; subtitle?: string; tags?: readonly string[] }
    | {
        type: 'quarter'
        rows: readonly (readonly [string, string])[]
        highlights?: readonly string[]
        takeaway?: ReactNode
      }
    | { type: 'timeline'; lead?: ReactNode; events: readonly SlideReportTriple[]; takeaway?: ReactNode }
    | {
        type: 'visual'
        points: readonly SlideReportPair[]
        image: string
        imageAlt: string
        caption?: string
        imageFocus?: boolean
        imageCalloutTitle?: string
        imageCalloutItems?: readonly string[]
        imageCalloutX?: string
        imageCalloutY?: string
      }
    | { type: 'steps'; lead?: ReactNode; steps: readonly SlideReportTriple[]; takeaway?: ReactNode }
    | {
        type: 'compare' | 'table'
        lead?: ReactNode
        headers: readonly string[]
        rows: readonly (readonly ReactNode[])[]
        chain?: readonly SlideReportPair[]
        takeaway?: ReactNode
      }
    | { type: 'case'; symptom: string; blocks: readonly SlideReportPair[]; boundary?: ReactNode }
    | { type: 'talk'; lead?: ReactNode; items: readonly ReactNode[]; takeaway?: ReactNode }
    | { type: 'works'; names: readonly string[] }
    | { type: 'rows'; rows: readonly SlideReportPair[]; takeaway?: ReactNode }
    | { type: 'stats'; modules?: readonly string[]; stats: readonly SlideReportTriple[]; takeaway?: ReactNode }
    | {
        type: 'split' | 'discussion'
        leftTitle: string
        rightTitle: string
        leftItems: readonly ReactNode[]
        rightItems: readonly ReactNode[]
        takeaway?: ReactNode
      }
    | { type: 'scope'; lead?: ReactNode; targets: readonly SlideReportPair[]; takeaway?: ReactNode }
    | { type: 'closing'; subtitle?: string }
    | { type: 'evidence'; groups: readonly SlideReportPair[]; takeaway?: ReactNode }
    | { type: 'trend'; rows: readonly (readonly [string, number | string])[]; unit?: string; caption?: ReactNode }
    | {
        type: 'bars'
        rows: readonly (readonly [string, ...(number | string)[]])[]
        series?: readonly string[]
        unit?: string
        caption?: ReactNode
      }
    | { type: 'chart'; chart: ReactNode; caption?: ReactNode }
    | { type: 'custom'; content: ReactNode; hideHeader?: boolean; takeaway?: ReactNode }
  )

export interface SlideReportProps {
  pages: readonly SlideReportPage[]
  title?: string
  period?: string
  author?: string
  role?: string
  assets?: Readonly<Record<string, string>>
  sources?: Readonly<Record<string, SlideReportSource>>
  /** Unique across reports on the same origin. Omit to keep preferences in memory only. */
  storageKey?: string
  /** Standalone mode owns the page fragment, initial focus and viewport. */
  standalone?: boolean
  defaultPageId?: string
  defaultPlayback?: SlidePlayback
  defaultTheme?: SlideReportTheme
  defaultTitleFont?: SlideReportFont
  defaultNotesVisible?: boolean
  /** Minutes. Set to false to omit the timer. */
  timerMinutes?: number | false
  onPageChange?: (id: string) => void
  className?: string
}
