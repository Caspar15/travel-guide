import { useEffect, useState } from 'react'

export const mealStatuses = ['想吃', '已安排', '吃過'] as const

export interface MealDraft {
  name: string
  status: typeof mealStatuses[number]
  walkMinutes?: number
  note: string
  photo?: Blob
}

interface MealRecord extends MealDraft {
  tripId: string
  mealId: string
}

let connection: Promise<IDBDatabase> | undefined

function openJournal() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('caspar-travel-meals', 1)
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('meals', { keyPath: ['tripId', 'mealId'] })
      store.createIndex('tripId', 'tripId')
    }
    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => {
        database.close()
        connection = undefined
      }
      resolve(database)
    }
    request.onerror = () => reject(request.error)
  }).catch((error) => {
    connection = undefined
    throw error
  })
  return connection
}

async function withJournal<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await openJournal()
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction('meals', mode)
    const request = run(transaction.objectStore('meals'))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error ?? request.error ?? new Error('Meal journal transaction aborted'))
  })
}

export function useMealJournal(tripId: string) {
  const [entries, setEntries] = useState<Partial<Record<string, MealRecord>>>({})
  const [readError, setReadError] = useState(false)

  useEffect(() => {
    let mounted = true
    withJournal('readonly', (store) => store.index('tripId').getAll(tripId))
      .then((rows: MealRecord[]) => {
        if (!mounted) return
        setEntries((current) => ({ ...Object.fromEntries(rows.map((row) => [row.mealId, row])), ...current }))
      })
      .catch(() => { if (mounted) setReadError(true) })
    return () => { mounted = false }
  }, [tripId])

  async function save(mealId: string, draft: MealDraft) {
    const row = { ...draft, tripId, mealId }
    await withJournal('readwrite', (store) => store.put(row))
    setEntries((current) => ({ ...current, [mealId]: row }))
    setReadError(false)
  }

  async function remove(mealId: string) {
    await withJournal('readwrite', (store) => store.delete([tripId, mealId]))
    setEntries((current) => {
      const next = { ...current }
      delete next[mealId]
      return next
    })
  }

  return { entries, readError, save, remove }
}

export async function resizeMealPhoto(file: File): Promise<Blob> {
  if (file.size > 25 * 1024 * 1024) throw new Error('請選擇 25 MB 以下的照片。')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode().catch(() => {
      throw new Error('無法讀取這張照片，請試試 JPG、PNG 或 WebP。')
    })
    const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('無法處理這張照片。')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('無法處理這張照片。'))
      }, 'image/jpeg', 0.82)
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
