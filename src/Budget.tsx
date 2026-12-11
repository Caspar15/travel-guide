import { useState, type FormEvent } from 'react'
import { useStored } from './storage'

const categories = ['餐飲', '交通', '門票', '購物', '其他'] as const
type Category = typeof categories[number]

interface Expense {
  id: string
  name: string
  fen: number
  category: Category
}

function currency(fen: number) {
  return new Intl.NumberFormat('zh-TW', { style: 'currency', currency: 'CNY', currencyDisplay: 'narrowSymbol' }).format(fen / 100)
}

export function Budget({ tripId }: { tripId: string }) {
  const [expenses, setExpenses] = useStored<Expense[]>(`travel:${tripId}:expenses`, [])
  const [limit, setLimit] = useStored(`travel:${tripId}:budget`, 0)
  const [draft, setDraft] = useState(limit ? String(limit / 100) : '')
  const [editing, setEditing] = useState<Expense | null>(null)
  const total = expenses.reduce((sum, item) => sum + item.fen, 0)

  function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name')).trim()
    const fen = Math.round(Number(data.get('amount')) * 100)
    if (!name || !Number.isFinite(fen) || fen < 1) return
    const item = { id: editing?.id ?? crypto.randomUUID(), name, fen, category: data.get('category') as Category }
    setExpenses((items) => editing ? items.map((current) => current.id === item.id ? item : current) : [item, ...items])
    setEditing(null)
    form.reset()
  }

  return <section className="utility-panel" id="trip-panel">
    <h2>旅遊記帳</h2>
    <p>以人民幣記錄，資料儲存在目前的瀏覽器。</p>
    <div className="budget-total">
      <div><span>總支出</span><strong>{currency(total)}</strong></div>
      <div><span>{limit ? '剩餘預算' : '預算'}</span><strong>{limit ? currency(limit - total) : '未設定'}</strong></div>
    </div>
    <form className="budget-limit" onSubmit={(event) => {
      event.preventDefault()
      setLimit(Math.round(Number(draft) * 100))
    }}>
      <label>預算（人民幣）<input type="number" min="0" max="9999999" step="0.01" placeholder="例如 3000" value={draft} onChange={(event) => setDraft(event.target.value)} /></label>
      <button className="secondary" type="submit">儲存預算</button>
    </form>
    <h3>{editing ? '編輯支出' : '新增支出'}</h3>
    <form key={editing?.id ?? 'new'} className="expense-form" onSubmit={saveExpense}>
      <label>項目<input name="name" maxLength={70} required defaultValue={editing?.name} placeholder="例如 午餐" /></label>
      <label>金額<input name="amount" type="number" min="0.01" max="9999999" step="0.01" required defaultValue={editing ? editing.fen / 100 : ''} /></label>
      <label>分類<select name="category" defaultValue={editing?.category ?? '餐飲'}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <button className="primary" type="submit">{editing ? '儲存支出' : '新增支出'}</button>
      {editing && <button className="secondary" type="button" onClick={() => setEditing(null)}>取消</button>}
    </form>
    <h3>分類統計</h3>
    <dl className="stats">{categories.map((category) => <div key={category}><dt>{category}</dt><dd>{currency(expenses.filter((item) => item.category === category).reduce((sum, item) => sum + item.fen, 0))}</dd></div>)}</dl>
    <h3>支出紀錄</h3>
    {expenses.length ? <ul className="expense-list">{expenses.map((item) => <li key={item.id}>
      <div><strong>{item.name}</strong><span>{item.category} · {currency(item.fen)}</span></div>
      <button className="plain" onClick={() => setEditing(item)}>編輯</button>
      <button className="plain danger" onClick={() => {
        if (window.confirm(`刪除「${item.name}」這筆支出？`)) {
          setExpenses((items) => items.filter((current) => current.id !== item.id))
          if (editing?.id === item.id) setEditing(null)
        }
      }}>刪除</button>
    </li>)}</ul> : <p>還沒有支出紀錄。</p>}
  </section>
}
