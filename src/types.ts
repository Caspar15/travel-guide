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
  meals?: Meal[]
  stops: Stop[]
}

export interface MealIdea {
  name: string
  walkMinutes?: number
  photo?: { path: string; author: string; source: string; license: string; licenseUrl: string }
}

export interface Meal {
  id: string
  label: string
  area: string
  nearStopId: string
  note: string
  ideas: MealIdea[]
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

export function amapNear(query: string, trip: Pick<Trip, 'mapCity' | 'amapCity'>, point?: [number, number]) {
  const url = new URL(mapLinks(query, trip).amap)
  if (point && trip.amapCity) {
    // Trip stops use WGS84. Amap expects GCJ-02 coordinates for mainland search centers.
    const [lat, lng] = point
    const radians = Math.PI / 180
    const x = lng - 105
    const y = lat - 35
    const common = (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3
    const latitude = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x)) + common
      + (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3
      + (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * radians * 6)) * 2 / 3
    const longitude = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x)) + common
      + (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3
      + (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x * radians * 6)) * 2 / 3
    const axis = 6378245
    const eccentricitySquared = 0.006693421622965943
    const magic = 1 - eccentricitySquared * Math.sin(lat * radians) ** 2
    const gcjLat = lat + latitude * magic ** 1.5 / (axis * (1 - eccentricitySquared) * radians)
    const gcjLng = lng + longitude * Math.sqrt(magic) / (axis * Math.cos(lat * radians) * radians)
    url.searchParams.set('center', `${gcjLng.toFixed(6)},${gcjLat.toFixed(6)}`)
  }
  return url.href
}
