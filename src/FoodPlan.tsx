import { useEffect, useRef, useState, type FormEvent } from 'react'
import { mealStatuses, resizeMealPhoto, type MealDraft, type useMealJournal } from './mealJournal'
import { amapNear, asset, type Day, type Meal, type MealIdea, type Trip } from './types'
import './food.css'

type Journal = ReturnType<typeof useMealJournal>

export function FoodPlan({ day, trip, journal }: { day: Day; trip: Trip; journal: Journal }) {
  if (!day.meals?.length) {
    return <p className="food-empty">這一天的用餐區域還沒安排，可依當天行程彈性決定。</p>
  }

  return <div className="food-plan">
    <p className="food-guidance">優先找沿路景點步行約 10–15 分鐘內的餐廳。</p>
    <p className="food-device">個人餐點紀錄、心得和照片保存在這個瀏覽器。</p>
    {journal.readError && <p role="alert" className="notice">目前無法讀取這個瀏覽器的餐點紀錄。</p>}
    <div className="food-grid">
      {day.meals.map((meal) => <MealCard key={meal.id} meal={meal} day={day} trip={trip} journal={journal} />)}
    </div>
  </div>
}

export function MealSummary({ meals, entries, showFood }: {
  meals: Meal[]
  entries: Journal['entries']
  showFood: () => void
}) {
  return <section className="meal-summary" aria-label="當日用餐">
    <div className="meal-summary-heading">
      <h4>當日用餐</h4>
      <button className="plain" type="button" onClick={showFood}>查看美食</button>
    </div>
    <ul>
      {meals.map((meal) => {
        const record = entries[meal.id]
        return <li key={meal.id}>
          <span>{meal.label}</span>
          <strong>{meal.area}</strong>
          {record && <small>{record.status} · {record.name}</small>}
        </li>
      })}
    </ul>
  </section>
}

function MealCard({ meal, day, trip, journal }: { meal: Meal; day: Day; trip: Trip; journal: Journal }) {
  const record = journal.entries[meal.id]
  const [editor, setEditor] = useState<MealDraft | null>(null)
  const [feedback, setFeedback] = useState('')
  const [removing, setRemoving] = useState(false)
  const area = day.stops.find((stop) => stop.id === meal.nearStopId)
  const searchArea = area?.query ?? area?.name ?? meal.area
  const search = (keyword: string) => amapNear(`${searchArea} 附近 ${keyword}`, trip, area?.point)

  function openEditor(idea?: MealIdea) {
    setFeedback('')
    const original = !idea || idea.name === record?.name ? record : undefined
    setEditor(original ?? { name: idea?.name ?? '', status: '想吃', walkMinutes: idea?.walkMinutes, note: '' })
  }

  async function removeRecord() {
    if (!window.confirm('刪除這筆用餐紀錄和照片？')) return
    setRemoving(true)
    setFeedback('')
    try {
      await journal.remove(meal.id)
    } catch {
      setFeedback('暫時無法刪除，請再試一次。')
    } finally {
      setRemoving(false)
    }
  }

  return <article className="meal-card">
    <div className="meal-heading">
      <div>
        <p className="meal-label">{meal.label}</p>
        <h3>{meal.area}</h3>
      </div>
      <span className="meal-status">{record?.status ?? '餐廳待選'}</span>
    </div>
    <p className="meal-note">{meal.note}</p>
    <a className="meal-nearby" href={search('美食')} target="_blank" rel="noreferrer">高德找附近餐廳</a>

    {meal.ideas.length > 0 && <>
      <h4 className="meal-subheading">想吃的方向</h4>
      <ul className="meal-ideas">
        {meal.ideas.map((idea) => <li key={idea.name}>
          {idea.photo && <figure className="dish-photo">
            <img src={asset(idea.photo.path)} alt={idea.name} loading="lazy" />
            <figcaption>料理示意 · <a href={idea.photo.source} target="_blank" rel="noreferrer">{idea.photo.author}</a> · <a href={idea.photo.licenseUrl} target="_blank" rel="noreferrer">{idea.photo.license}</a></figcaption>
          </figure>}
          <div className="meal-idea-row">
            <div className="meal-idea-name">
              <strong>{idea.name}</strong>
              {idea.walkMinutes !== undefined && <small>步行約 {idea.walkMinutes} 分鐘</small>}
            </div>
            <div>
              <a href={search(idea.name)} target="_blank" rel="noreferrer" aria-label={`在${meal.area}附近找${idea.name}`}>附近找</a>
              <button type="button" className="plain" disabled={removing || Boolean(editor)} aria-label={`記下${idea.name}`} onClick={() => openEditor(idea)}>記下</button>
            </div>
          </div>
        </li>)}
      </ul>
    </>}

    {record && <div className="meal-record">
      <h4>{record.name}</h4>
      {record.walkMinutes !== undefined && <p>{area ? `從${area.name}步行` : '自記步行時間'}約 {record.walkMinutes} 分鐘</p>}
      {record.note && <p className="meal-record-note">{record.note}</p>}
      <a className="meal-nearby" href={search(record.name)} target="_blank" rel="noreferrer">高德查地點</a>
      {record.photo && !editor && <JournalPhoto photo={record.photo} label={`${record.name}的用餐照片`} />}
    </div>}

    {editor ? <MealEditor key={editor.name} initial={editor} label={meal.label}
      cancel={() => setEditor(null)}
      save={async (draft) => {
        await journal.save(meal.id, draft)
        setEditor(null)
        setFeedback('餐點紀錄已儲存。')
      }}
    /> : <div className="meal-actions">
      <button type="button" className="secondary" disabled={removing} onClick={() => openEditor()}>{record ? '編輯紀錄' : '新增餐點紀錄'}</button>
      {record && <button type="button" className="plain danger" disabled={removing} onClick={removeRecord}>刪除紀錄</button>}
    </div>}
    {feedback && <p role="status" className="food-device">{feedback}</p>}
  </article>
}

function MealEditor({ initial, label, save, cancel }: {
  initial: MealDraft
  label: string
  save: (draft: MealDraft) => Promise<void>
  cancel: () => void
}) {
  const [photo, setPhoto] = useState(initial.photo)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const nameField = useRef<HTMLInputElement>(null)

  useEffect(() => { nameField.current?.focus() }, [])

  async function selectPhoto(file: File) {
    setBusy(true)
    setMessage('')
    try {
      setPhoto(await resizeMealPhoto(file))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '無法處理這張照片。')
    } finally {
      setBusy(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    if (!name) {
      setMessage('請輸入想吃的料理或餐廳。')
      nameField.current?.focus()
      return
    }
    const walk = String(data.get('walk'))
    setBusy(true)
    setMessage('')
    try {
      await save({
        name,
        status: data.get('status') as MealDraft['status'],
        note: String(data.get('note')).trim(),
        walkMinutes: walk ? Number(walk) : undefined,
        photo,
      })
    } catch {
      setMessage('儲存未完成，內容還在表單裡，可以再試一次。')
      setBusy(false)
    }
  }

  return <form className="meal-editor" aria-label={`${label}餐點紀錄`} onSubmit={submit}>
    <label>料理或餐廳<input ref={nameField} name="name" required maxLength={80} defaultValue={initial.name} placeholder="例如蔥油拌麵或餐廳名稱" /></label>
    <div className="meal-editor-row">
      <label>狀態<select name="status" defaultValue={initial.status}>{mealStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
      <label>步行分鐘<input name="walk" type="number" inputMode="numeric" min={0} max={180} step={1} defaultValue={initial.walkMinutes} placeholder="查到後再填" /></label>
    </div>
    <label>備註<textarea name="note" rows={3} maxLength={400} defaultValue={initial.note} placeholder="例如想點的菜、排隊狀況或心得" /></label>
    <label>自己的照片<input type="file" accept="image/*,.heic,.heif" disabled={busy} onChange={(event) => {
      const file = event.currentTarget.files?.[0]
      event.currentTarget.value = ''
      if (file) void selectPhoto(file)
    }} /></label>
    {photo && <div className="meal-editor-photo">
      <JournalPhoto photo={photo} label="選取的用餐照片" />
      <button type="button" className="plain" disabled={busy} onClick={() => setPhoto(undefined)}>移除照片</button>
    </div>}
    {message && <p role="alert" className="notice">{message}</p>}
    <div className="meal-actions">
      <button type="submit" className="primary" disabled={busy}>儲存紀錄</button>
      <button type="button" className="plain" disabled={busy} onClick={cancel}>取消</button>
    </div>
  </form>
}

function JournalPhoto({ photo, label }: { photo: Blob; label: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(photo)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])
  return src ? <img className="meal-journal-photo" src={src} alt={label} /> : null
}
