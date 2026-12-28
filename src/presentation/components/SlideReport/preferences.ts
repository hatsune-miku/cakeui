import { useEffect, useState } from 'react'

// Read browser preferences only after mounting so SSR and hydration agree.
export function usePreference<T extends string>(prefix: string, name: string, initial: T, allowed: readonly T[]) {
  const [value, setValue] = useState(initial)
  const key = prefix + name
  useEffect(() => {
    if (!prefix) return
    try {
      const stored = localStorage.getItem(key)
      const valid = allowed.find((option) => option === stored)
      if (valid) setValue(valid)
    } catch {
      /* Storage may be disabled for local files. */
    }
  }, [prefix, key, allowed])
  function choose(next: T) {
    setValue(next)
    if (prefix)
      try {
        localStorage.setItem(key, next)
      } catch {
        /* Preferences remain usable in memory. */
      }
  }
  return [value, choose] as const
}
