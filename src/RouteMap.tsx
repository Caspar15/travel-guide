import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import type { Day, Stop, Trip } from './types'
import { mapLinks } from './types'

export function RouteMap({ day, trip }: { day: Day; trip: Trip }) {
  const host = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState(day.stops[0]?.id)
  const [tilesUnavailable, setTilesUnavailable] = useState(!navigator.onLine)
  const plotted = day.stops.filter((stop): stop is Stop & { point: [number, number] } => Boolean(stop.point))
  const selected = day.stops.find((stop) => stop.id === selectedId) ?? day.stops[0]

  useEffect(() => {
    if (!host.current) return
    const map = L.map(host.current, { scrollWheelZoom: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).on('tileerror', () => setTilesUnavailable(true)).on('tileload', () => setTilesUnavailable(false)).addTo(map)

    const route = day.stops.flatMap((stop) => stop.point ? [stop.point] : [])
    if (route.length > 1) L.polyline(route, { color: '#a43c30', dashArray: '7 8', weight: 3 }).addTo(map)
    day.stops.forEach((stop, index) => {
      if (!stop.point) return
      const marker = L.marker(stop.point, {
        icon: L.divIcon({ html: String(index + 1), className: 'route-marker', iconSize: [28, 28], iconAnchor: [14, 14] }),
        title: stop.name,
      }).addTo(map)
      marker.on('click', () => setSelectedId(stop.id))
    })

    map.fitBounds(L.latLngBounds(route), { padding: [38, 38], maxZoom: 15 })
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(host.current)
    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [day])

  return <section className="map-card" aria-label="每日景點地圖">
    <div className="map-heading">
      <div><h3>路線地圖</h3><p>{day.transport}</p></div>
      {plotted.length > 0 && <span>{plotted.length} 個定位</span>}
    </div>
    {plotted.length ? <div className="map" ref={host} aria-label="可縮放的景點地圖" /> : <p className="map-empty">這一天請依實際退房與航班安排查詢交通。</p>}
    {plotted.length > 0 && <p className="map-note">{tilesUnavailable ? '目前無法載入底圖，仍可查看景點位置與順序。' : '虛線表示造訪順序，實際路線請以導航為準。'}</p>}
    <div className="map-stops" aria-label="選擇景點">
      {day.stops.map((stop, index) => <button key={stop.id} type="button" aria-pressed={selected?.id === stop.id} onClick={() => setSelectedId(stop.id)}><span>{index + 1}</span>{stop.name}</button>)}
    </div>
    {selected && <div className="map-selected">
      <strong>{selected.name}</strong>
      <p>{selected.description}</p>
      <NavigationLinks stop={selected} trip={trip} />
    </div>}
  </section>
}

export function NavigationLinks({ stop, trip }: { stop: Stop; trip: Trip }) {
  if (!stop.query && !stop.point) return null
  const links = mapLinks(stop.query ?? stop.name, trip)
  return <div className="links">
    <a href={links.amap} target="_blank" rel="noreferrer">高德地圖</a>
    <a href={links.google} target="_blank" rel="noreferrer">Google Maps</a>
  </div>
}
