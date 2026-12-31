import { FormEvent, useState } from 'react'
import * as XLSX from 'xlsx'
import { NewCard } from './data'
import { supabase } from './useStore'

export function AddCard({ decks, onAdd }: { decks: string[]; onAdd: (c: NewCard[]) => void }) {
  const empty = { deck: '', term: '', meaning_tr: '', example: '' }
  const [f, setF] = useState(empty), [msg, setMsg] = useState('')
  const field = (k: keyof NewCard, label: string, required = true) =>
    <input placeholder={label} aria-label={label} required={required} list={k === 'deck' ? 'decks' : undefined}
      value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const c = { deck: f.deck.trim(), term: f.term.trim(), meaning_tr: f.meaning_tr.trim(), example: f.example.trim() }
    if (!c.deck || !c.term || !c.meaning_tr) return setMsg('Deck, term and meaning are required.')
    onAdd([c]); setF({ ...empty, deck: c.deck }); setMsg(`Added “${c.term}”.`)
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      {field('deck', 'Deck (pick one or type a new name)')}
      <datalist id="decks">{decks.map(d => <option key={d} value={d} />)}</datalist>
      {decks.length > 0 && <select aria-label="Existing deck" value={decks.includes(f.deck) ? f.deck : ''}
        onChange={e => setF({ ...f, deck: e.target.value })}>
        <option value="">Choose an existing deck</option>{decks.map(d => <option key={d}>{d}</option>)}</select>}
      {field('term', 'English term')}{field('meaning_tr', 'Turkish meaning')}{field('example', 'Example sentence', false)}
      <button className="primary w-full">Add card</button>
      <p role="status">{msg}</p>
    </form>
  )
}

const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/[\s_\u0307]/g, '')

async function readFile(file: File) {
  const buf = await file.arrayBuffer()
  let wb: XLSX.WorkBook
  if (/\.csv$/i.test(file.name)) {
    let text: string
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf) }
    catch { text = new TextDecoder('windows-1254').decode(buf) } // Turkish Excel CSV
    wb = XLSX.read(text, { type: 'string', raw: true })
  } else wb = XLSX.read(buf)
  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: false, blankrows: true })
  const head = (rows[0] ?? []).map(norm)
  const cols = ['deck', 'term', 'meaning_tr', 'example'].map(n => head.indexOf(norm(n)))
  const missing = ['deck', 'term', 'meaning_tr'].filter((_, i) => cols[i] < 0)
  if (missing.length) throw new Error(`Missing column: ${missing.join(', ')}`)
  const good: NewCard[] = [], bad: string[] = []
  let blank = 0
  rows.slice(1).forEach((r, i) => {
    if (r.every(v => !String(v).trim())) return void blank++
    const [deck, term, meaning_tr, example] = cols.map(c => c < 0 ? '' : String(r[c] ?? '').trim())
    if (deck && term && meaning_tr) good.push({ deck, term, meaning_tr, example })
    else bad.push(`Row ${i + 2}: ${!deck ? 'deck ' : ''}${!term ? 'term ' : ''}${!meaning_tr ? 'meaning_tr ' : ''}missing`)
  })
  return { good, bad, blank }
}

export function Import({ onAdd }: { onAdd: (c: NewCard[]) => void }) {
  const [p, setP] = useState<Awaited<ReturnType<typeof readFile>> | null>(null)
  const [msg, setMsg] = useState('')
  const pick = async (file?: File) => {
    if (!file) return
    setP(null); setMsg('')
    if (!/\.(xlsx|csv)$/i.test(file.name)) return setMsg('Only .xlsx or .csv files are supported.')
    try { setP(await readFile(file)) } catch (e) { setMsg((e as Error).message) }
  }
  return (
    <div className="space-y-3">
      <label className="block cursor-pointer rounded-lg border-2 border-dashed border-slate-400 p-8 text-center"
        onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void pick(e.dataTransfer.files[0]) }}>
        Drop a file here, or tap to choose one
        <input type="file" accept=".xlsx,.csv" className="sr-only"
          onChange={e => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <p className="text-sm">Columns: deck, term, meaning_tr, example. Only the first sheet is read.</p>
      {p && <>
        <p><b>{p.good.length}</b> valid, <b>{p.bad.length}</b> invalid, <b>{p.blank}</b> empty rows</p>
        {p.bad.length > 0 && <ul className="max-h-32 overflow-auto text-sm text-red-400">{p.bad.map(b => <li key={b}>{b}</li>)}</ul>}
        <div className="max-h-48 overflow-auto text-sm">{p.good.slice(0, 20).map((c, i) =>
          <p key={i}>{c.deck}: <b>{c.term}</b> = {c.meaning_tr}</p>)}</div>
        <button className="primary w-full" disabled={!p.good.length}
          onClick={() => { onAdd(p.good); setMsg(`Added ${p.good.length} cards.`); setP(null) }}>Add {p.good.length} cards</button>
      </>}
      <p role="status">{msg}</p>
    </div>
  )
}

export function Auth() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [msg, setMsg] = useState('')
  const go = async (signup: boolean) => {
    if (!supabase) return
    const cred = { email, password }
    const { data, error } = signup ? await supabase.auth.signUp(cred) : await supabase.auth.signInWithPassword(cred)
    setMsg(error ? error.message : signup && !data.session ? 'Check your email for the confirmation link.' : '')
  }
  return (
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); void go(false) }}>
      <input type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" required minLength={6} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <button className="primary">Sign in</button>
        <button type="button" className="ghost" onClick={() => go(true)}>Create account</button>
      </div>
      <p role="status">{msg}</p>
    </form>
  )
}
