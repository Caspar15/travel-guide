export interface Stop {
  id: string
  name: string
  time: string
  category: string
  description: string
  query?: string
  point?: [number, number]
  image?: string
  imageCredit?: string
  imageSource?: string
  notice?: string
  source?: string
}

export interface Day {
  date: string
  weekday: string
  short: string
  title: string
  description: string
  transport: string
  recommendation?: string
  stops: Stop[]
}

export interface Trip {
  id: string
  name: string
  englishName: string
  mapCity: string
  amapCity?: string
  dates: string
  duration: string
  summary: string
  hero: string
  heroAlt?: string
  heroCredit?: { label: string; url: string }
  days: Day[]
  checklist: { id: string; label: string }[]
}

export const asset = (path: string) => import.meta.env.BASE_URL + path

export function mapLinks(query: string, trip: Pick<Trip, 'mapCity' | 'amapCity'>) {
  const place = encodeURIComponent(trip.mapCity + ' ' + query)
  const city = encodeURIComponent(trip.amapCity ?? trip.mapCity)
  return {
    amap: `https://uri.amap.com/search?keyword=${place}&city=${city}&src=caspar-travel&callnative=1`,
    google: `https://www.google.com/maps/search/?api=1&query=${place}`,
  }
}
