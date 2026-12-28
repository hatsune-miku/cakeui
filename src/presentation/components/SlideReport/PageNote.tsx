import { type PointerEvent, useLayoutEffect, useRef, useState } from 'react'

type Position = { x: number; y: number }
const defaultPosition: Position = { x: 1, y: 0.85 }
const clamp = (value: number) => Math.max(0, Math.min(1, value))

function initialPosition(id: string): Position {
  if (!id) return defaultPosition
  try {
    const value = JSON.parse(localStorage.getItem(id) ?? 'null')
    if (value && Number.isFinite(value.x) && Number.isFinite(value.y)) return { x: clamp(value.x), y: clamp(value.y) }
  } catch {
    /* Position memory is optional for offline/private browsing. */
  }
  return defaultPosition
}

function savePosition(id: string, position: Position) {
  if (!id) return
  try {
    localStorage.setItem(id, JSON.stringify(position))
  } catch {
    /* The note remains movable without storage access. */
  }
}

export function PageNote({ id, text, title }: { id: string; text: string; title: string }) {
  const ref = useRef<HTMLElement>(null)
  const [position, setPosition] = useState(defaultPosition)
  const positionRef = useRef(position)
  const [bounds, setBounds] = useState({ width: 0, height: 0 })
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{
    pointerId: number
    clientX: number
    clientY: number
    position: Position
    width: number
    height: number
    scaleX: number
    scaleY: number
  } | null>(null)
  const inset = 16

  useLayoutEffect(() => {
    const saved = initialPosition(id)
    positionRef.current = saved
    setPosition(saved)
    const note = ref.current!
    const canvas = note.parentElement!
    function measure() {
      // Hidden slides have no box; keep their relative position until displayed.
      if (!canvas.clientWidth || !canvas.clientHeight) return
      const next = {
        width: Math.max(0, canvas.clientWidth - note.offsetWidth - inset * 2),
        height: Math.max(0, canvas.clientHeight - note.offsetHeight - inset * 2),
      }
      setBounds((previous) => (previous.width === next.width && previous.height === next.height ? previous : next))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(canvas)
    observer.observe(note)
    return () => observer.disconnect()
  }, [id])

  function move(next: Position) {
    positionRef.current = { x: clamp(next.x), y: clamp(next.y) }
    setPosition(positionRef.current)
  }
  function finish(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = null
    setDragging(false)
    savePosition(id, positionRef.current)
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return (
    <aside
      ref={ref}
      className={'page-note' + (dragging ? ' is-dragging' : '')}
      aria-label="页面备注"
      style={{ left: inset + position.x * bounds.width, top: inset + position.y * bounds.height }}
      onPointerDown={(event) => {
        if (getComputedStyle(event.currentTarget).position === 'static' || event.button !== 0 || !event.isPrimary)
          return
        event.preventDefault()
        ref.current?.querySelector('button')?.focus({ preventScroll: true })
        const canvas = ref.current!.parentElement!
        const rect = canvas.getBoundingClientRect()
        drag.current = {
          pointerId: event.pointerId,
          clientX: event.clientX,
          clientY: event.clientY,
          position: positionRef.current,
          width: bounds.width,
          height: bounds.height,
          scaleX: rect.width / canvas.clientWidth || 1,
          scaleY: rect.height / canvas.clientHeight || 1,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(true)
      }}
      onPointerMove={(event) => {
        const start = drag.current
        if (!start || start.pointerId !== event.pointerId) return
        move({
          x: start.position.x + (event.clientX - start.clientX) / start.scaleX / (start.width || 1),
          y: start.position.y + (event.clientY - start.clientY) / start.scaleY / (start.height || 1),
        })
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
    >
      <button
        type="button"
        className="page-note-handle"
        aria-label="拖动页面备注"
        title="整张便签均可拖动；方向键微调，Shift 加速；Home 复位"
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return
          event.preventDefault()
          event.stopPropagation()
          const step = event.shiftKey ? 32 : 8
          move(
            event.key === 'Home'
              ? defaultPosition
              : {
                  x:
                    position.x +
                    (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0) / (bounds.width || 1),
                  y:
                    position.y +
                    (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0) / (bounds.height || 1),
                }
          )
          savePosition(id, positionRef.current)
        }}
      >
        <span>页面备注</span>
        <span className="page-note-grip" aria-hidden="true">
          ⠿ 拖动
        </span>
      </button>
      <p className="page-note-title">{title.replaceAll('\n', '')}</p>
      <p className="page-note-copy">{text}</p>
    </aside>
  )
}
