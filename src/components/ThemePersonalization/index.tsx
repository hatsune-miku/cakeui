import { useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { componentBackground } from './background'
import { textCopy } from './copy'
import {
  type IdentityContext,
  componentLabel,
  identityContext,
  regionTargets,
  textTargetClasses,
  textTargets,
} from './identity'

import { CloseGlyph } from '../../glyphs'
import { resolveThemeOptions, serializeThemeConfig, updateThemeConfig } from '../../theme'
import type { ThemeConfig, ThemeForeground } from '../../theme'
import { textForeground } from '../../theme/color'
import { ThemeContext } from '../../theme/context'
import { isSpecialScheme } from '../../theme/presets'
import { useThemeMode } from '../../theme/useMode'
import { layoutSize } from '../../utils'
import { Button } from '../Button'

type Candidate = { key: string; unique: boolean }
type Selection = Candidate & { element: HTMLElement; label: string; x: number; y: number }

const identityAttributes = new Set(['id', 'aria-label', 'aria-labelledby', 'title', 'name', 'data-cake-theme-key'])
const identityClasses = new Set([...textTargetClasses, 'cake-theme', 'cake-dialog-header', 'cake-dialog-title'])
/** The class tokens that can change whether an element is a target, its kind, its scope or a region heading. */
function classIdentity(value: string | null) {
  const tokens = value?.split(/\s+/) ?? []
  return [
    tokens.find((name) => name.startsWith('cake-')),
    ...tokens.filter((name) => identityClasses.has(name)).sort(),
  ].join(' ')
}

/** Internal provider service: no business markup, IDs or storage handlers are required for ordinary controls. */
export function ThemePersonalization() {
  const scope = useContext(ThemeContext)!
  const mode = useThemeMode(scope.current)
  const marker = useRef<HTMLSpanElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef<HTMLElement | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [failure, setFailure] = useState<{ message: string; config: ThemeConfig } | null>(null)
  const [saving, setSaving] = useState(false)
  const sessionRules = useRef(new Map<HTMLElement, ThemeForeground>())
  const refresh = useRef(() => {})
  const live = useRef({ scope, mode, selection })
  live.current = { scope, mode, selection }
  const copy = textCopy(scope.locale)

  useEffect(() => {
    const root = marker.current!.parentElement!
    const owner = root.ownerDocument
    const view = owner.defaultView!
    const originals = new Map<HTMLElement, { value: string; priority: string; marker: string | null }>()
    /** Applied overrides whose color follows the current background (hover, focus, transitions). */
    const automatic = new Set<HTMLElement>()
    let candidates = new Map<HTMLElement, Candidate>()
    const identities = new WeakMap<HTMLElement, { key: string; region: string }>()
    let rules: Record<string, { foreground: ThemeForeground }> = {}
    /** Ids named by an ancestor's aria-labelledby, and ancestors whose child order positions same-name copies. */
    let referenced = new Set<string>()
    let ordered = new Set<Element>()
    let frame = 0
    let identityPending = false
    let colorPending = false
    let press: { element: HTMLElement; x: number; y: number; opened: boolean; moved: boolean } | null = null
    let timer = 0
    let replaying = false
    let suppressMenu = false
    function target(value: EventTarget | null) {
      const element = value instanceof Element ? value.closest<HTMLElement>(textTargets) : null
      return element?.closest('.cake-theme') === root && !element.closest('[data-cake-personalization-ui]')
        ? element
        : null
    }
    /** The first identity seen in a mount is kept while the name changes and the region stays the same. */
    function remember(element: HTMLElement, context: IdentityContext) {
      const region = context.region(element)
      const known = identities.get(element)
      if (known?.region === region) return known.key
      const key = context.key(element)
      identities.set(element, { key, region })
      return key
    }
    function capture(node: Node, context: IdentityContext) {
      if (!(node instanceof Element)) return
      if (node.matches(textTargets) && !identities.has(node as HTMLElement) && target(node) === node)
        remember(node as HTMLElement, context)
      for (const element of node.querySelectorAll<HTMLElement>(textTargets))
        if (!identities.has(element) && target(element) === element) remember(element, context)
    }
    function restore(element: HTMLElement) {
      automatic.delete(element)
      const original = originals.get(element)
      if (!original) return
      if (original.value) element.style.setProperty('--cake-user-foreground', original.value, original.priority)
      else element.style.removeProperty('--cake-user-foreground')
      if (original.marker === null) element.removeAttribute('data-cake-text-override')
      else element.setAttribute('data-cake-text-override', original.marker)
      originals.delete(element)
    }
    function foreground(element: HTMLElement, preference: ThemeForeground) {
      if (preference === 'light') return '#ffffff'
      if (preference === 'dark') return '#161b22'
      const threshold = live.current.scope.current.foregroundThreshold ?? 18
      return textForeground(componentBackground(element), 'auto', threshold)
    }
    /** Reads every color before writing any, so the browser recalculates styles once per pass. */
    function paint(preferences: Map<HTMLElement, ThemeForeground>) {
      const colors = [...preferences].map(
        ([element, preference]) => [element, foreground(element, preference)] as const
      )
      for (const [element, color] of colors) {
        if (!originals.has(element))
          originals.set(element, {
            value: element.style.getPropertyValue('--cake-user-foreground'),
            priority: element.style.getPropertyPriority('--cake-user-foreground'),
            marker: element.getAttribute('data-cake-text-override'),
          })
        if (element.style.getPropertyValue('--cake-user-foreground') !== color)
          element.style.setProperty('--cake-user-foreground', color)
        if (element.getAttribute('data-cake-text-override') !== '') element.setAttribute('data-cake-text-override', '')
        if (preferences.get(element) === 'auto') automatic.add(element)
        else automatic.delete(element)
      }
    }
    /** Full pass: identifies every component in the scope and applies saved and session overrides. */
    function scan() {
      identityPending = colorPending = false
      const { scope: current, mode: currentMode } = live.current
      rules = resolveThemeOptions(current.current).components?.[currentMode] ?? {}
      referenced = new Set()
      ordered = new Set()
      const context = identityContext(root, referenced)
      const counts = new Map<string, number>()
      const next = new Map<HTMLElement, Candidate>()
      for (const element of root.querySelectorAll<HTMLElement>(textTargets)) {
        if (target(element) !== element) continue
        const key = remember(element, context)
        counts.set(key, (counts.get(key) ?? 0) + 1)
        next.set(element, { key, unique: false })
      }
      const preferences = new Map<HTMLElement, ThemeForeground>()
      for (const [element, identity] of next) {
        if (identity.key.startsWith('auto:') && counts.get(identity.key)! > 1) {
          identity.key += `#copies:${counts.get(identity.key)}:${context.position(element)}`
          identity.unique = true
          for (let node = element.parentElement; node && !ordered.has(node); node = node.parentElement) {
            ordered.add(node)
            if (node === root) break
          }
        } else identity.unique = counts.get(identity.key) === 1
        const preference =
          sessionRules.current.get(element) ?? (identity.unique ? rules[identity.key]?.foreground : undefined)
        if (preference) preferences.set(element, preference)
      }
      for (const element of originals.keys()) if (!preferences.has(element)) restore(element)
      for (const element of sessionRules.current.keys()) if (!next.has(element)) sessionRules.current.delete(element)
      paint(preferences)
      candidates = next
      if (live.current.selection && !root.contains(live.current.selection.element)) setSelection(null)
    }
    /** Interaction pass: only automatic overrides depend on hover, focus and transitions. */
    function recolor() {
      colorPending = false
      const preferences = new Map<HTMLElement, ThemeForeground>()
      for (const element of automatic) if (originals.has(element)) preferences.set(element, 'auto')
      paint(preferences)
    }
    function flush() {
      frame = 0
      if (identityPending) scan()
      else if (colorPending) recolor()
    }
    function schedule() {
      identityPending = true
      if (!frame) frame = view.requestAnimationFrame(flush)
    }
    function scheduleColors() {
      if (!automatic.size) return
      colorPending = true
      if (!frame) frame = view.requestAnimationFrame(flush)
    }
    refresh.current = schedule
    function cancel() {
      view.clearTimeout(timer)
      timer = 0
      press = null
    }
    function show(element: HTMLElement, x: number, y: number) {
      scan()
      const identity = candidates.get(element)
      if (!identity) return
      setFailure(null)
      setSelection({ element, ...identity, label: componentLabel(element), x, y })
    }
    function pointerDown(event: PointerEvent) {
      suppressMenu = false
      cancel()
      scheduleColors()
      // Special editions keep their fixed inks, so the per-component menu stays out of the way.
      if (event.button !== 2 || isSpecialScheme(live.current.scope.current.scheme)) return
      const element = target(event.target)
      if (!element) return
      suppressMenu = true
      press = { element, x: event.clientX, y: event.clientY, opened: false, moved: false }
      event.preventDefault()
      event.stopPropagation()
      timer = view.setTimeout(() => {
        if (!press || press.moved || !element.isConnected) return
        press.opened = true
        show(element, press.x, press.y)
      }, 600)
    }
    function mouseDown(event: MouseEvent) {
      if (press && event.button === 2) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    function pointerMove(event: PointerEvent) {
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) {
        press.moved = true
        view.clearTimeout(timer)
      }
    }
    function pointerUp(event: PointerEvent) {
      if (!press || event.button !== 2) return
      const saved = press
      cancel()
      event.preventDefault()
      event.stopPropagation()
      if (!saved.opened && !saved.moved && saved.element.isConnected) {
        replaying = true
        saved.element.dispatchEvent(
          new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
            button: 2,
            clientX: saved.x,
            clientY: saved.y,
            view,
          })
        )
        replaying = false
      }
    }
    function contextMenu(event: MouseEvent) {
      if (!replaying && suppressMenu && event.button === 2) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    function keyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') cancel()
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'c') {
        if (isSpecialScheme(live.current.scope.current.scheme)) return
        const element = target(event.target)
        if (!element) return
        event.preventDefault()
        event.stopPropagation()
        const rect = element.getBoundingClientRect()
        show(element, rect.left, rect.bottom)
      }
    }
    function blur() {
      cancel()
      suppressMenu = false
      setSelection(null)
    }
    /** Text inside a region heading or an aria-labelledby source renames every component in that region. */
    function regionText(node: Node) {
      for (
        let element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
        element;
        element = element === root ? null : element.parentElement
      )
        if (element.matches(regionTargets) || (element.id && referenced.has(element.id))) return true
      return false
    }
    function namesRegion(node: Node) {
      if (node.nodeType !== Node.ELEMENT_NODE) return false
      const element = node as Element
      if (element.matches(textTargets) || element.matches(regionTargets) || element.querySelector(textTargets))
        return true
      for (const id of referenced)
        if (element.id === id || element.querySelector(`[id="${id.replace(/["\\]/g, '\\$&')}"]`)) return true
      return false
    }
    /**
     * Whether a mutation can change an identity, the set of components or the position of same-name copies.
     * Remembered keys survive name changes, so ordinary text updates and unrelated insertions are skipped.
     */
    function affectsIdentity(record: MutationRecord) {
      if (record.type === 'characterData') return regionText(record.target)
      if (record.type === 'childList')
        return (
          ordered.has(record.target as Element) ||
          regionText(record.target) ||
          [...record.addedNodes, ...record.removedNodes].some(namesRegion)
        )
      const element = record.target as Element
      if (element.querySelector(textTargets)) return true
      if (element.matches(textTargets))
        return record.attributeName === 'id' || record.attributeName === 'data-cake-theme-key'
      return record.attributeName === 'id' && (referenced.has(record.oldValue ?? '') || referenced.has(element.id))
    }
    function mutated(records: MutationRecord[]) {
      const tracked = originals.size > 0 || sessionRules.current.size > 0 || Object.keys(rules).length > 0
      let identity = false
      let context: IdentityContext | undefined
      for (const record of records) {
        if (record.type === 'attributes' && record.attributeName === 'class') {
          if (classIdentity(record.oldValue) === classIdentity((record.target as Element).getAttribute('class')))
            continue
          capture(record.target, (context ??= identityContext(root, referenced)))
          identity = true
          continue
        }
        if (record.type === 'attributes' && !identityAttributes.has(record.attributeName!)) continue
        if (record.type === 'childList')
          for (const node of record.addedNodes) capture(node, (context ??= identityContext(root, referenced)))
        identity ||= tracked && affectsIdentity(record)
      }
      if (live.current.selection && !root.contains(live.current.selection.element)) setSelection(null)
      // New components keep their first identity through capture; a full pass is only needed to apply rules.
      if (identity && tracked) schedule()
      else scheduleColors()
    }
    const observer = new MutationObserver(mutated)
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: [...identityAttributes, 'data-variant', 'aria-selected', 'class'],
    })
    const events = {
      pointerdown: pointerDown,
      mousedown: mouseDown,
      pointermove: pointerMove,
      pointerup: pointerUp,
      contextmenu: contextMenu,
      auxclick: contextMenu,
      keydown: keyDown,
    } as const
    const interactions = ['pointerover', 'pointerout', 'pointerup', 'focusin', 'keyup', 'transitionend']
    for (const [name, handler] of Object.entries(events)) owner.addEventListener(name, handler as EventListener, true)
    for (const name of interactions) owner.addEventListener(name, scheduleColors, true)
    owner.addEventListener('pointercancel', cancel, true)
    view.addEventListener('blur', blur)
    scan()
    return () => {
      cancel()
      view.cancelAnimationFrame(frame)
      observer.disconnect()
      for (const [name, handler] of Object.entries(events))
        owner.removeEventListener(name, handler as EventListener, true)
      for (const name of interactions) owner.removeEventListener(name, scheduleColors, true)
      owner.removeEventListener('pointercancel', cancel, true)
      view.removeEventListener('blur', blur)
      for (const element of originals.keys()) restore(element)
    }
  }, [])
  useEffect(() => {
    refresh.current()
  }, [serializeThemeConfig(scope.current), mode])

  useEffect(() => {
    const popup = menu.current
    if (!selection || !popup) return
    popup.showPopover()
    const rect = layoutSize(popup)
    popup.style.left = `${Math.max(8, Math.min(selection.x, window.innerWidth - rect.width - 8))}px`
    popup.style.top = `${Math.max(8, Math.min(selection.y, window.innerHeight - rect.height - 8))}px`
    popup.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
    function outside(event: PointerEvent) {
      if (!popup!.contains(event.target as Node)) setSelection(null)
    }
    function dismiss() {
      setSelection(null)
    }
    function scroll(event: Event) {
      if (!popup!.contains(event.target as Node)) dismiss()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', dismiss)
    return () => {
      if (popup.isConnected && popup.matches(':popover-open')) popup.hidePopover()
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', dismiss)
      if (restoreFocus.current) {
        if (restoreFocus.current.isConnected) restoreFocus.current.focus({ preventScroll: true })
        restoreFocus.current = null
      }
    }
  }, [selection])
  function close() {
    restoreFocus.current = selection?.element ?? null
    setSelection(null)
  }
  async function persist(next: ThemeConfig) {
    setSaving(true)
    setFailure(null)
    try {
      await scope.commit(next)
    } catch (error) {
      setFailure({ message: error instanceof Error ? error.message : String(error), config: next })
    } finally {
      setSaving(false)
    }
  }
  async function choose(foreground: ThemeForeground | 'inherit') {
    if (!selection || saving) return
    if (!selection.unique) {
      if (foreground === 'inherit') sessionRules.current.delete(selection.element)
      else sessionRules.current.set(selection.element, foreground)
      refresh.current()
      setSelection({ ...selection })
      return
    }
    const options = resolveThemeOptions(scope.current)
    const components = { ...options.components, [mode]: { ...options.components?.[mode] } }
    if (foreground === 'inherit') delete components[mode]![selection.key]
    else components[mode]![selection.key] = { foreground, label: selection.label }
    await persist(updateThemeConfig(scope.current, { components }))
  }
  const chosen =
    (selection &&
      (sessionRules.current.get(selection.element) ??
        resolveThemeOptions(scope.current).components?.[mode]?.[selection.key]?.foreground)) ||
    'inherit'
  return (
    <>
      <span ref={marker} hidden data-cake-personalization-ui="true" />
      {selection &&
        createPortal(
          <div
            ref={menu}
            popover="manual"
            role="menu"
            aria-label={copy.title}
            className="cake-text-menu"
            data-cake-personalization-ui="true"
            onContextMenu={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              if (event.key === 'Escape' || event.key === 'Tab') {
                event.preventDefault()
                event.stopPropagation()
                close()
              }
              if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
                event.preventDefault()
                event.stopPropagation()
                const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')]
                const index = items.indexOf(document.activeElement as HTMLButtonElement)
                const next =
                  event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? items.length - 1
                      : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length
                items[next]?.focus()
              }
            }}
          >
            <div className="cake-text-menu-heading">
              {copy.title}
              <Button variant="ghost" size="small" aria-label={copy.close} onClick={close}>
                <CloseGlyph />
              </Button>
            </div>
            <div className="cake-text-menu-target">{selection.label}</div>
            {(['inherit', 'auto', 'light', 'dark'] as const).map((value) => (
              <Button
                key={value}
                variant="ghost"
                role="menuitemradio"
                aria-checked={chosen === value}
                aria-disabled={saving}
                onClick={() => void choose(value)}
              >
                {copy[value]}
                {chosen === value && <span aria-hidden="true">✓</span>}
              </Button>
            ))}
            {!selection.unique && <p className="cake-text-menu-message">{copy.ambiguous}</p>}
            {failure && (
              <div role="status" className="cake-text-menu-message">
                {copy.error}: {failure.message}
                <Button disabled={saving} onClick={() => void persist(failure.config)}>
                  {copy.retry}
                </Button>
              </div>
            )}
          </div>,
          selection.element.closest('dialog[open]') ?? marker.current!.parentElement!
        )}
    </>
  )
}
