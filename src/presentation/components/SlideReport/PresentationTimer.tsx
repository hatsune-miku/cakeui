import { useEffect, useState } from 'react'

type TimerState = {
  status: 'idle' | 'running' | 'paused' | 'stopped'
  elapsed: number
  startedAt: number | null
}

const empty: TimerState = { status: 'idle', elapsed: 0, startedAt: null }
function initialTimer(storageKey?: string): TimerState {
  if (!storageKey) return empty
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
    if (
      saved &&
      ['idle', 'running', 'paused', 'stopped'].includes(saved.status) &&
      Number.isFinite(saved.elapsed) &&
      saved.elapsed >= 0 &&
      (saved.status === 'running' ? Number.isFinite(saved.startedAt) && saved.startedAt > 0 : saved.startedAt === null)
    )
      return saved
  } catch {
    /* Timing still works if session storage is unavailable. */
  }
  return empty
}

function elapsedAt(timer: TimerState, now: number) {
  return timer.elapsed + (timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt))
}

function formatTime(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function PresentationTimer({ storageKey, minutes }: { storageKey?: string; minutes: number }) {
  const limit = minutes * 60000
  const [timer, setTimer] = useState<TimerState>(empty)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setTimer(initialTimer(storageKey))
    setReady(true)
  }, [storageKey])
  const [now, setNow] = useState(Date.now)
  const elapsed = elapsedAt(timer, now)
  const warning = elapsed >= limit ? 'over' : elapsed >= limit - Math.min(limit / 4, 120000) ? 'soon' : 'none'
  const status = { idle: '未开始', running: '计时中', paused: '已暂停', stopped: '已停止' }[timer.status]

  useEffect(() => {
    try {
      if (ready && storageKey) sessionStorage.setItem(storageKey, JSON.stringify(timer))
    } catch {
      /* Optional per-tab persistence, including full-page preview reloads. */
    }
  }, [timer, ready, storageKey])

  useEffect(() => {
    if (timer.status !== 'running') return
    const update = () => setNow(Date.now())
    const interval = window.setInterval(update, 250)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [timer.status])

  function start() {
    const time = Date.now()
    setNow(time)
    setTimer((current) =>
      current.status === 'running'
        ? current
        : {
            status: 'running',
            elapsed: current.status === 'paused' ? current.elapsed : 0,
            startedAt: time,
          }
    )
  }

  function finish(status: 'paused' | 'stopped') {
    const time = Date.now()
    setNow(time)
    setTimer((current) => ({ status, elapsed: elapsedAt(current, time), startedAt: null }))
  }

  return (
    <div
      className="presentation-timer"
      role="group"
      aria-label="演讲计时"
      data-state={timer.status}
      data-warning={warning}
    >
      <div className="presentation-timer-actions">
        <button
          className="cake-slide-deck-button"
          disabled={timer.status === 'running'}
          title={timer.status === 'paused' ? '继续累计用时' : '从零开始计时'}
          onClick={start}
        >
          启动
        </button>
        <button
          className="cake-slide-deck-button"
          disabled={timer.status !== 'running'}
          onClick={() => finish('paused')}
        >
          暂停
        </button>
        <button
          className="cake-slide-deck-button"
          disabled={timer.status === 'idle' || timer.status === 'stopped'}
          title="结束本次计时并保留用时；再次启动将从零开始"
          onClick={() => finish('stopped')}
        >
          停止
        </button>
      </div>
      <div className="presentation-timer-readout">
        <span
          className="presentation-timer-clock"
          role="timer"
          aria-live="off"
          aria-label={`用时 ${formatTime(elapsed)}，限时 ${minutes} 分钟`}
        >
          用时 <strong>{formatTime(elapsed)}</strong>
          <span className="presentation-timer-limit"> / {formatTime(limit)}</span>
        </span>
        <span className="presentation-timer-status" role="status">
          {status}
          {warning === 'over' ? ' · 已达时限' : warning === 'soon' ? ' · 准备收尾' : ''}
        </span>
      </div>
    </div>
  )
}
