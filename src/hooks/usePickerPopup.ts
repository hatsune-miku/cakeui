import { type RefObject, useEffect, useLayoutEffect } from 'react'

/** The browser resets the field after dispatch, even after microtasks from a reset listener. */
export function usePickerReset(
  field: RefObject<HTMLInputElement | HTMLSelectElement | null>,
  formId: string | undefined,
  synchronize: () => void
) {
  useEffect(() => {
    const form = field.current?.form
    let timer: ReturnType<typeof setTimeout>
    function reset(event: Event) {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!event.defaultPrevented) synchronize()
      }, 0)
    }
    form?.addEventListener('reset', reset)
    return () => {
      clearTimeout(timer)
      form?.removeEventListener('reset', reset)
    }
  }, [field, formId])
}

/** Keep a manual top-layer popup anchored inside its field's theme and dialog. */
export function usePickerPopup(
  open: boolean,
  setOpen: (open: boolean) => void,
  trigger: RefObject<HTMLElement | null>,
  popup: RefObject<HTMLElement | null>,
  layout: 'list' | 'calendar'
) {
  function position() {
    const element = popup.current
    const anchor = trigger.current
    if (!element || !anchor) return
    const rect = anchor.getBoundingClientRect()
    const width = Math.min(layout === 'list' ? rect.width : 312, window.innerWidth - 16)
    element.style.width = `${width}px`
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    const desired = layout === 'list' ? Math.min(320, element.scrollHeight) : element.scrollHeight
    const flip = below < desired + 14 && above > below
    const available = Math.max(0, (flip ? above : below) - 14)
    element.style.maxHeight = `${layout === 'list' ? Math.min(320, available) : window.innerHeight - 16}px`
    element.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))}px`
    const top = flip ? rect.top - 6 - element.offsetHeight : rect.bottom + 6
    element.style.top = `${Math.max(8, Math.min(top, window.innerHeight - element.offsetHeight - 8))}px`
  }

  useLayoutEffect(() => {
    const element = popup.current
    if (!open || !element) return
    element.showPopover()
    function dismiss(event: PointerEvent) {
      if (!element?.parentElement?.contains(event.target as Node)) setOpen(false)
    }
    function scroll(event: Event) {
      if (!element?.contains(event.target as Node)) position()
    }
    function blur() {
      setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', position)
    window.addEventListener('blur', blur)
    return () => {
      if (element.isConnected && element.matches(':popover-open')) element.hidePopover()
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', position)
      window.removeEventListener('blur', blur)
    }
  }, [open, setOpen, trigger, popup, layout])

  useLayoutEffect(() => {
    if (open) position()
  })
}
