import { useEffect, useState } from 'react'

export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored ? JSON.parse(stored) as T : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Device storage may be disabled. The current session remains usable.
    }
  }, [key, value])

  return [value, setValue] as const
}

export const toggle = (ids: string[], id: string) => ids.includes(id)
  ? ids.filter((current) => current !== id)
  : [...ids, id]
