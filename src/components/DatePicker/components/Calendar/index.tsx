import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'

import { ChevronGlyph } from '../../../../glyphs'
import { calendarDay, dayMs, localToday, shiftMonth } from '../../dates'

interface CalendarProps {
  locale: 'en' | 'zh-CN'
  value: string
  min?: string
  max?: string
  onSelect: (day: number | null) => void
}

export function Calendar({ locale, value, min, max, onSelect }: CalendarProps) {
  const chinese = locale === 'zh-CN'
  const weekdays = chinese ? ['一', '二', '三', '四', '五', '六', '日'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
  const today = localToday()
  const selected = calendarDay(value)
  const start = calendarDay(min) ?? Date.parse('0001-01-01')
  const end = calendarDay(max) ?? Date.parse('9999-12-31')
  function clamp(day: number) {
    return Math.max(start, Math.min(end, day))
  }

  const [cursor, setCursor] = useState(() => clamp(selected ?? today))
  const active = clamp(cursor)
  const month = new Date(active)
  const first = month.setUTCDate(1)
  const next = shiftMonth(first, 1)
  const gridStart = first - ((month.getUTCDay() + 6) % 7) * dayMs
  const monthId = useId()
  const focused = useRef<HTMLButtonElement>(null)
  const dayLabel = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' })
  const title = month.toLocaleDateString(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' })

  useEffect(() => {
    focused.current?.focus({ preventScroll: true })
  }, [active])

  function navigate(event: KeyboardEvent<HTMLTableElement>) {
    const weekday = (new Date(active).getUTCDay() + 6) % 7
    const moves: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -weekday,
      End: 6 - weekday,
    }
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      const months = event.shiftKey ? 12 : 1
      setCursor(clamp(shiftMonth(active, event.key === 'PageUp' ? -months : months)))
    } else if (Object.hasOwn(moves, event.key)) setCursor(clamp(active + moves[event.key] * dayMs))
    else return
    event.preventDefault()
    event.stopPropagation()
  }

  function navigation(months: number, label: string) {
    const day = clamp(shiftMonth(active, months))
    const direction = months < 0 ? 'left' : 'right'
    return (
      <button
        type="button"
        className="cake-calendar-nav"
        aria-label={label}
        disabled={day >= first && day < next}
        onClick={() => setCursor(day)}
      >
        <span className="cake-calendar-chevron">
          <ChevronGlyph direction={direction} />
        </span>
        {Math.abs(months) === 12 && (
          <span className="cake-calendar-chevron">
            <ChevronGlyph direction={direction} />
          </span>
        )}
      </button>
    )
  }

  return (
    <>
      <div className="cake-calendar-header">
        {navigation(-12, chinese ? '上一年' : 'Previous year')}
        {navigation(-1, chinese ? '上个月' : 'Previous month')}
        <span className="cake-calendar-month" id={monthId} aria-live="polite">
          {title}
        </span>
        {navigation(1, chinese ? '下个月' : 'Next month')}
        {navigation(12, chinese ? '下一年' : 'Next year')}
      </div>
      <table className="cake-calendar-grid" role="grid" aria-labelledby={monthId} onKeyDown={navigate}>
        <thead>
          <tr>
            {weekdays.map((name) => (
              <th className="cake-calendar-weekday" scope="col" key={name}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, row) => (
            <tr key={row}>
              {weekdays.map((name, column) => {
                const day = gridStart + (row * 7 + column) * dayMs
                return (
                  <td key={name} className="cake-calendar-cell" aria-selected={day === selected}>
                    <button
                      type="button"
                      className="cake-calendar-day"
                      data-adjacent={day < first || day >= next || undefined}
                      aria-label={dayLabel.format(day)}
                      aria-current={day === today ? 'date' : undefined}
                      tabIndex={day === active ? 0 : -1}
                      ref={day === active ? focused : undefined}
                      disabled={day < start || day > end}
                      onClick={() => onSelect(day)}
                    >
                      {new Date(day).getUTCDate()}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="cake-calendar-footer">
        <button type="button" className="cake-calendar-action" disabled={!value} onClick={() => onSelect(null)}>
          {chinese ? '清除' : 'Clear'}
        </button>
        <button
          type="button"
          className="cake-calendar-action"
          disabled={today < start || today > end}
          onClick={() => onSelect(today)}
        >
          {chinese ? '今天' : 'Today'}
        </button>
      </div>
    </>
  )
}
