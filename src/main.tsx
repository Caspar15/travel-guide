import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Budget } from './Budget'
import { FoodPlan, MealSummary } from './FoodPlan'
import { useMealJournal } from './mealJournal'
import { NavigationLinks, RouteMap } from './RouteMap'
import { toggle, useStored } from './storage'
import { asset, type Trip } from './types'
import itineraries from './trips.json'
import 'leaflet/dist/leaflet.css'
import './styles.css'

const trips = itineraries as Trip[]
const tabs = [
  { id: 'itinerary', label: '每日行程' },
  { id: 'food', label: '美食' },
  { id: 'map', label: '地圖' },
  { id: 'checklist', label: '行前準備' },
  { id: 'budget', label: '記帳' },
] as const
type Tab = typeof tabs[number]['id']

function App() {
  const route = new URLSearchParams(window.location.search)
  const active = trips.find((trip) => trip.id === route.get('trip'))
  const home = asset('')

  useEffect(() => {
    const title = active ? `${active.name}${active.duration}` : '所有旅程'
    document.title = `${title} · Caspar Travel`
  }, [active])

  return <>
    <header className="masthead">
      <div className="site-width header-inner">
        <a className="wordmark" href={home} aria-current={active ? undefined : 'page'}><span className="brand-block" aria-hidden="true">C</span>Caspar Travel</a>
        {active && <a className="header-link" href={home}>所有旅程</a>}
      </div>
    </header>
    {active ? <TripPage trip={active} firstDay={Number(route.get('day'))} showFoodFirst={route.get('view') === 'food'} /> : <main className="site-width directory">
      <h1>所有旅程</h1>
      {trips.length ? <ul className="trip-grid">{trips.map((trip) => <li key={trip.id}>
        <a className="trip-tile" href={`${home}?${new URLSearchParams({ trip: trip.id })}`} aria-label={`查看${trip.name}行程`}>
          <img src={asset(trip.hero)} alt={trip.heroAlt ?? ''} />
          <div className="trip-tile-content">
            <p className="trip-tile-dates">{trip.dates} <span>{trip.duration}</span></p>
            <h2>{trip.name}</h2>
            <p>{trip.summary}</p>
            <span className="trip-tile-action">查看行程</span>
          </div>
        </a>
      </li>)}</ul> : <p>目前還沒有旅程。</p>}
    </main>}
    <footer className={active ? 'site-width footer trip-footer' : 'site-width footer'}>
      <span>Caspar Travel</span>
      <div className="photo-credits">
        {(active ? [active] : trips).map((trip) => trip.heroCredit &&
          <a key={trip.id} href={trip.heroCredit.url} target="_blank" rel="noreferrer">{trip.heroCredit.label}</a>)}
      </div>
    </footer>
  </>
}

function TripPage({ trip, firstDay, showFoodFirst }: { trip: Trip; firstDay: number; showFoodFirst: boolean }) {
  const safeDay = Number.isInteger(firstDay) && firstDay >= 1 && firstDay <= trip.days.length ? firstDay - 1 : 0
  const [dayIndex, setDayIndex] = useState(safeDay)
  const [tab, setTab] = useState<Tab>(showFoodFirst ? 'food' : 'itinerary')
  const [completed, setCompleted] = useStored<string[]>(`travel:${trip.id}:completed`, [])
  const [checklist, setChecklist] = useStored<string[]>(`travel:${trip.id}:checklist`, [])
  const [message, setMessage] = useState('')
  const [copyText, setCopyText] = useState('')
  const [offline, setOffline] = useState(false)
  const journal = useMealJournal(trip.id)
  const day = trip.days[dayIndex]
  const done = day.stops.filter((stop) => completed.includes(stop.id)).length

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let mounted = true
    navigator.serviceWorker.ready.then(() => { if (mounted) setOffline(true) })
    return () => { mounted = false }
  }, [])

  async function share() {
    const url = new URL(window.location.href)
    const params = new URLSearchParams({ trip: trip.id, day: String(dayIndex + 1) })
    if (tab === 'food') params.set('view', 'food')
    url.search = params.toString()
    const meals = (day.meals ?? []).map((meal) => `${meal.label}｜${meal.area}`)
    const stops = day.stops.map((stop) => `${stop.time}｜${stop.name}`)
    const itinerary = [`${trip.name} ${day.date}（${day.weekday}）`, ...(tab === 'food' ? meals : [...stops, ...meals])].join('\n')
    try {
      if (navigator.share) await navigator.share({ title: `${trip.name} · ${day.title}`, text: itinerary, url: url.href })
      else {
        await navigator.clipboard.writeText(`${itinerary}\n${url.href}`)
        setMessage(tab === 'food' ? '本日美食與連結已複製。' : '本日行程與連結已複製。')
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setCopyText(`${itinerary}\n${url.href}`)
    }
  }

  function selectTab(next: Tab) {
    setTab(next)
    setMessage('')
    setCopyText('')
    if (window.matchMedia('(max-width: 540px)').matches) {
      requestAnimationFrame(() => document.getElementById('trip-panel')?.scrollIntoView())
    }
  }

  return (
    <main className="site-width">
      <section className="hero" aria-labelledby="trip-title">
        <img className="hero-image" src={asset(trip.hero)} alt={trip.heroAlt ?? ''} fetchPriority="high" />
        <div className="hero-content">
          <p className="hero-kicker">{trip.englishName}</p>
          <h1 id="trip-title">{trip.name}<span>{trip.duration}</span></h1>
          <p className="hero-date">{trip.dates}</p>
          <p className="hero-description">{trip.summary}</p>
        </div>
      </section>
      <nav className="page-tabs" aria-label="旅程功能">
        {tabs.map(({ id, label }) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => selectTab(id)}>{label}</button>)}
      </nav>

      {(tab === 'itinerary' || tab === 'food' || tab === 'map') && <section className="daily" id="trip-panel">
        <div className="section-title">
          <h2>{tab === 'food' ? '沿路找美食' : '行程總覽'}</h2>
          <button className="secondary" onClick={share}>分享本日</button>
        </div>
        <div className="day-nav" aria-label="選擇日期">
          {trip.days.map((entry, index) => <button key={entry.date} type="button" aria-pressed={index === dayIndex} onClick={() => { setDayIndex(index); setMessage(''); setCopyText('') }}>
            <span>{entry.date}・週{entry.weekday}</span><strong>{entry.short}</strong>
          </button>)}
        </div>
        {message && <p role="status">{message}</p>}
        {copyText && <label className="share-fallback">{tab === 'food' ? '複製本日美食' : '複製本日行程'}<textarea value={copyText} readOnly rows={5} onFocus={(event) => event.currentTarget.select()} /></label>}
        {tab === 'food' ? <FoodPlan day={day} trip={trip} journal={journal} /> : <div className={tab === 'itinerary' ? 'day-columns' : 'day-columns map-view'}>
          {tab === 'itinerary' && <div>
            <article className="timeline-card">
              <header className="timeline-header">
                <div><p className="day-date">{day.date} 週{day.weekday}</p><h3>{day.title}</h3><p>{day.description}</p></div>
                <output aria-label="本日完成進度">{done} / {day.stops.length} 完成</output>
              </header>
              {!!day.meals?.length && <MealSummary meals={day.meals} entries={journal.entries} showFood={() => selectTab('food')} />}
              <ol className="timeline">
                {day.stops.map((stop, index) => <li key={stop.id}>
                  <div className="timeline-number">{index + 1}</div>
                  <div className="stop">
                    <div className="stop-heading">
                      <div><p className="stop-time">{stop.time} · {stop.category}</p><h4>{stop.name}</h4></div>
                      <label className="visit"><input type="checkbox" aria-label={`完成 ${stop.name}`} checked={completed.includes(stop.id)} onChange={() => setCompleted((ids) => toggle(ids, stop.id))} /><span>完成</span></label>
                    </div>
                    <p>{stop.description}</p>
                    {stop.image && <img className="stop-photo" loading="lazy" src={asset(stop.image)} alt={stop.name} />}
                    {stop.imageCredit && <p className="photo-credit"><a href={stop.imageSource} target="_blank" rel="noreferrer">{stop.imageCredit}</a></p>}
                    {stop.notice && <p className="notice">{stop.notice}{stop.source && <> <a href={stop.source} target="_blank" rel="noreferrer">官方資訊</a></>}</p>}
                    <NavigationLinks stop={stop} trip={trip} />
                  </div>
                </li>)}
              </ol>
            </article>
            {day.recommendation && <aside className="recommendation"><h3>行程提醒</h3><p>{day.recommendation}</p></aside>}
          </div>}
          <RouteMap key={day.date} day={day} trip={trip} />
        </div>}
      </section>}

      {tab === 'checklist' && <section className="utility-panel" id="trip-panel">
        <h2>行前準備</h2><p>{checklist.length} / {trip.checklist.length} 項已完成</p>
        <ul className="checklist">{trip.checklist.map((item) => <li key={item.id}><label><input type="checkbox" checked={checklist.includes(item.id)} onChange={() => setChecklist((ids) => toggle(ids, item.id))} />{item.label}</label></li>)}</ul>
        <h3>離線使用</h3>
        <p>{offline ? '離線行程已就緒。請保持此瀏覽器的網站資料。' : '首次連線開啟正式版後，可離線瀏覽行程。'}</p>
        <p>iPhone 可從 Safari 的分享選單加入主畫面。Android 可從瀏覽器選單安裝。即時底圖、導航和官網需要網路。</p>
      </section>}

      {tab === 'budget' && <Budget tripId={trip.id} />}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(asset('sw.js')).catch((error) => console.warn('Offline cache unavailable', error))
}
