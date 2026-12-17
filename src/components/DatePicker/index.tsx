import { type ComponentPropsWithRef, useContext, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'

import { Calendar } from './components/Calendar'
import { calendarDay } from './dates'

import { usePickerPopup, usePickerReset } from '../../hooks/usePickerPopup'
import { ThemeContext } from '../../theme/context'
import { cx, joinIds } from '../../utils'

export interface DatePickerProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step'
> {
  value?: string
  defaultValue?: string
  min?: string
  max?: string
}

/** A single local calendar date, submitted as YYYY-MM-DD through the native input. */
export function DatePicker({
  ref,
  id,
  className,
  style,
  autoFocus,
  tabIndex,
  placeholder,
  value,
  defaultValue,
  ...props
}: DatePickerProps) {
  const locale = useContext(ThemeContext)?.locale ?? 'en'
  const label = locale === 'zh-CN' ? '选择日期' : 'Choose date'
  const popupId = useId()
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? '')
  const [error, setError] = useState('')
  const current = value ?? uncontrolled
  const selected = calendarDay(current) === undefined ? '' : current
  useImperativeHandle(ref, () => input.current!, [])
  usePickerPopup(open, setOpen, trigger, popup, 'calendar')

  useEffect(() => {
    if (props.disabled || props.readOnly) setOpen(false)
    if (input.current?.validity.valid) setError('')
  }, [props.disabled, props.readOnly, props.required, props.min, props.max, current])

  usePickerReset(input, props.form, () => {
    setUncontrolled(input.current!.value)
    setError('')
    setOpen(false)
  })

  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  function choose(day: number | null) {
    const field = input.current
    if (!field || field.matches(':disabled') || field.readOnly) return
    const next = day === null ? '' : new Date(day).toISOString().slice(0, 10)
    if (next !== field.value) {
      // Use the browser setter so React observes a real edit, including in engines
      // that expose date controls as text and reject valueAsNumber.
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      setValue.call(field, next)
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.dispatchEvent(new Event('change', { bubbles: true }))
    }
    close()
  }

  return (
    <div
      className={cx('cake-datepicker', className)}
      style={style}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          close()
        }
      }}
    >
      <button
        ref={trigger}
        id={id}
        type="button"
        className="cake-datepicker-trigger"
        role="combobox"
        aria-haspopup="dialog"
        aria-controls={popupId}
        aria-expanded={open}
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={joinIds(props['aria-describedby'], popupId + '-value', error && popupId + '-error')}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-readonly={props.readOnly}
        aria-required={props.required}
        autoFocus={autoFocus}
        tabIndex={tabIndex}
        disabled={props.disabled}
        title={props.title}
        onClick={() => {
          if (!props.readOnly) setOpen(!open)
        }}
        onKeyDown={(event) => {
          if (!props.readOnly && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            setOpen(true)
          }
        }}
      >
        <span className="cake-datepicker-value" id={popupId + '-value'} data-empty={!selected || undefined}>
          {selected || (placeholder ?? label)}
        </span>
        <svg
          className="cake-datepicker-icon"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <rect x="2.5" y="4" width="15" height="13.5" rx="2.5" />
          <path d="M6.5 2.5v3M13.5 2.5v3M3 8.5h14M7 12.5h2" />
        </svg>
      </button>
      <input
        {...props}
        ref={input}
        className="cake-datepicker-native"
        type="date"
        value={value}
        defaultValue={defaultValue}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          if (value === undefined) setUncontrolled(event.currentTarget.value)
          props.onChange?.(event)
        }}
        onFocus={(event) => {
          props.onFocus?.(event)
          if (!event.defaultPrevented) trigger.current?.focus()
        }}
        onInvalid={(event) => {
          props.onInvalid?.(event)
          if (event.defaultPrevented) return
          event.preventDefault()
          setError(event.currentTarget.validationMessage)
          trigger.current?.focus()
        }}
      />
      {error && (
        <span role="alert" id={popupId + '-error'} className="cake-datepicker-error">
          {error}
        </span>
      )}
      <div
        ref={popup}
        id={popupId}
        role="dialog"
        aria-label={label}
        popover="manual"
        className="cake-calendar"
        onMouseDown={(event) => event.preventDefault()}
      >
        {open && <Calendar locale={locale} value={selected} min={props.min} max={props.max} onSelect={choose} />}
      </div>
    </div>
  )
}
