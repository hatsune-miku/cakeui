import { type KeyboardEvent, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'

import type { ComboBoxProps } from '../..'
import { usePickerPopup, usePickerReset } from '../../../../hooks/usePickerPopup'
import { cx, joinIds } from '../../../../utils'

type Choice = {
  index: number
  value: string
  label: string
  group: string
  disabled: boolean
  hidden: boolean
}

export function ComboBoxPicker({
  searchable,
  ref,
  id,
  className,
  style,
  children,
  autoFocus,
  tabIndex,
  searchPlaceholder = 'Search…',
  emptyText = 'No matching options',
  ...props
}: ComboBoxProps) {
  const generatedId = useId()
  const triggerId = id ?? generatedId
  const listId = `${triggerId}-listbox`
  const native = useRef<HTMLSelectElement>(null)
  const trigger = useRef<HTMLInputElement | HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const typeahead = useRef({ text: '', time: 0 })
  const composing = useRef(false)
  const [options, setOptions] = useState<Choice[]>([])
  const [selected, setSelected] = useState(-1)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const [error, setError] = useState('')

  useImperativeHandle(ref, () => native.current!, [])

  function synchronize() {
    const element = native.current
    if (!element) return
    setOptions(
      Array.from(element.options, (option, index) => {
        const group = option.parentElement instanceof HTMLOptGroupElement ? option.parentElement : null
        return {
          index,
          value: option.value,
          label: option.label,
          group: group?.label ?? '',
          disabled: option.disabled || Boolean(group?.disabled),
          hidden: option.hidden || Boolean(group?.hidden),
        }
      })
    )
    setSelected(element.selectedIndex)
    if (element.validity.valid) setError('')
  }

  useLayoutEffect(synchronize, [children, props.value, props.defaultValue])

  usePickerReset(native, props.form, () => {
    synchronize()
    trigger.current?.setCustomValidity('')
    setError('')
    setOpen(false)
  })

  useEffect(() => {
    if (props.disabled) setOpen(false)
  }, [props.disabled])

  const needle = searchable ? query.trim().toLocaleLowerCase() : ''
  const visible = options.filter(
    (option) => !option.hidden && `${option.label} ${option.value}`.toLocaleLowerCase().includes(needle)
  )
  const enabled = visible.filter((option) => !option.disabled)
  const highlighted = enabled.find((option) => option.index === active) ?? enabled[0]
  const current = options.find((option) =>
    props.value === undefined ? option.index === selected : option.value === String(props.value)
  )

  function show() {
    if (native.current?.matches(':disabled') || open) return
    typeahead.current = { text: '', time: 0 }
    setQuery('')
    setActive(current?.index ?? -1)
    setOpen(true)
  }

  function choose(option: Choice) {
    const element = native.current
    if (!element || element.matches(':disabled') || option.disabled) return
    if (element.selectedIndex !== option.index) {
      element.selectedIndex = option.index
      element.dispatchEvent(new Event('input', { bubbles: true }))
      element.dispatchEvent(new Event('change', { bubbles: true }))
    }
    synchronize()
    trigger.current?.setCustomValidity('')
    setOpen(false)
  }

  usePickerPopup(open, setOpen, trigger, popup, 'list')
  useLayoutEffect(() => {
    if (open && highlighted)
      document.getElementById(`${listId}-${highlighted.index}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, query, options])

  function highlight(option: Choice) {
    setActive(option.index)
    document.getElementById(`${listId}-${option.index}`)?.scrollIntoView({ block: 'nearest' })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLButtonElement>) {
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return
    const key = event.key
    if (key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    } else if (key === 'Enter' || (!searchable && key === ' ')) {
      if (!open && searchable) return
      event.preventDefault()
      if (!open) show()
      else if (highlighted) choose(highlighted)
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      if (!open) show()
      else if (enabled.length) {
        const index = enabled.findIndex((option) => option.index === highlighted?.index)
        highlight(enabled[(index + (key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length])
      }
    } else if (key === 'Tab') setOpen(false)
    else if (!searchable && enabled.length) {
      if (key === 'Home' || key === 'End') {
        event.preventDefault()
        show()
        highlight(enabled[key === 'Home' ? 0 : enabled.length - 1])
      } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const previous = typeahead.current
        const text = (event.timeStamp - previous.time < 700 ? previous.text : '') + key.toLocaleLowerCase()
        typeahead.current = { text, time: event.timeStamp }
        const match = enabled.find((option) => option.label.toLocaleLowerCase().startsWith(text))
        if (match) {
          if (open) highlight(match)
          else choose(match)
        }
      }
    }
  }

  const triggerProps = {
    id: triggerId,
    ref: (node: HTMLInputElement | HTMLButtonElement | null) => {
      trigger.current = node
    },
    role: 'combobox',
    autoFocus,
    tabIndex,
    disabled: props.disabled,
    form: props.form,
    'aria-label': props['aria-label'],
    'aria-labelledby': props['aria-labelledby'],
    'aria-describedby': joinIds(props['aria-describedby'], error && triggerId + '-error'),
    'aria-invalid': error ? true : props['aria-invalid'],
    'aria-required': props.required,
    'aria-expanded': open,
    'aria-controls': listId,
    'aria-activedescendant': open && highlighted ? `${listId}-${highlighted.index}` : undefined,
    onKeyDown: handleKeyDown,
    onBlur: () => setOpen(false),
  }

  return (
    <div
      className={cx('cake-combobox-search', searchable && className)}
      style={searchable ? style : undefined}
      data-select-only={!searchable || undefined}
    >
      {searchable ? (
        <>
          <input
            {...triggerProps}
            className="cake-combobox-search-input"
            type="text"
            autoComplete="off"
            aria-autocomplete="list"
            placeholder={searchPlaceholder}
            value={open ? query : (current?.label ?? '')}
            onFocus={show}
            onClick={show}
            onChange={(event) => {
              event.currentTarget.setCustomValidity('')
              setQuery(event.target.value)
              setActive(-1)
              setOpen(true)
            }}
            onCompositionStart={() => {
              composing.current = true
            }}
            onCompositionEnd={() => {
              composing.current = false
            }}
          />
          <span className="cake-combobox-search-arrow" aria-hidden="true" />
        </>
      ) : (
        <button
          {...triggerProps}
          type="button"
          className={cx('cake-combobox', 'cake-combobox-trigger', className)}
          style={style}
          title={props.title}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            if (open) setOpen(false)
            else show()
          }}
        >
          <span className="cake-combobox-value">{current?.label}</span>
        </button>
      )}
      <select
        {...props}
        ref={native}
        className="cake-combobox-native"
        tabIndex={-1}
        aria-hidden="true"
        onFocus={(event) => {
          props.onFocus?.(event)
          if (!event.defaultPrevented) trigger.current?.focus()
        }}
        onChange={(event) => {
          props.onChange?.(event)
          synchronize()
        }}
        onInvalid={(event) => {
          props.onInvalid?.(event)
          if (event.defaultPrevented) return
          event.preventDefault()
          trigger.current?.focus()
          if (searchable) {
            trigger.current?.setCustomValidity(event.currentTarget.validationMessage)
            trigger.current?.reportValidity()
          } else setError(event.currentTarget.validationMessage)
        }}
      >
        {children}
      </select>
      {error && (
        <span className="cake-combobox-error" role="alert" id={triggerId + '-error'}>
          {error}
        </span>
      )}
      <div ref={popup} popover="manual" className="cake-combobox-search-popup">
        <div
          id={listId}
          role="listbox"
          className="cake-combobox-search-list"
          aria-label={props['aria-label'] ?? (searchable ? searchPlaceholder : undefined)}
          aria-labelledby={props['aria-labelledby'] ?? (!searchable && !props['aria-label'] ? triggerId : undefined)}
        >
          {visible.map((option) => (
            <div
              key={option.index}
              id={`${listId}-${option.index}`}
              role="option"
              aria-selected={option.index === current?.index}
              aria-disabled={option.disabled || undefined}
              data-active={option.index === highlighted?.index}
              className="cake-combobox-search-option"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.preventDefault()
                choose(option)
              }}
              onPointerMove={() => {
                if (!option.disabled) setActive(option.index)
              }}
            >
              <span className="cake-combobox-search-label">{option.label}</span>
              {option.group && <span className="cake-combobox-search-group">{option.group}</span>}
            </div>
          ))}
        </div>
        {!visible.length && (
          <div className="cake-combobox-search-empty" role="status">
            {emptyText}
          </div>
        )}
      </div>
    </div>
  )
}
