import { useCallback, useState } from 'react'
import { Card, NewCard, Rating, isDue, isWeak, makeCard, rate, uniqueByTerm } from './data'
import { supabase, useStore } from './useStore'
import Study from './Study'
import { AddCard, Auth, Import } from './Forms'

type Modal = { type: 'add' | 'import' | 'auth' } | { type: 'delete'; deck: string }

export default function App() {
  const { cards, commit, sync, session, status, deleteDeck } = useStore()
  const [study, setStudy] = useState<{ title: string; ids: string[] } | null>(null)
  const [modal, setModal] = useState<Modal | null>(null)
  const [dueOnly, setDueOnly] = useState(false)
  const [toast, setToast] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const notify = (m: string) => { setToast(m); setTimeout(() => setToast(''), 4000) }
  const add = (n: NewCard[]) => commit(p => [...p, ...n.map(makeCard)])
  const onRate = useCallback((id: string, r: Rating) => commit(p => p.map(c => c.id === id ? rate(c, r) : c)), [commit])
  const exit = useCallback(() => setStudy(null), [])
  const close = () => { if (!deleting) { setModal(null); setError('') } }

  const decks = [...new Set(cards.map(c => c.deck))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const filter = (list: Card[]) => dueOnly ? list.filter(isDue) : list
  const general = uniqueByTerm(filter(cards)), weak = filter(cards.filter(isWeak))
  const start = (title: string, list: Card[]) =>
    list.length ? setStudy({ title, ids: list.map(c => c.id) }) : notify('No cards to study here right now.')

  const askDelete = (deck: string) => {
    if (supabase && !session) { notify('Sign in to delete decks.'); setModal({ type: 'auth' }) }
    else setModal({ type: 'delete', deck })
  }
  const confirmDelete = async (deck: string) => {
    setDeleting(true); setError('')
    try { await deleteDeck(deck); setModal(null); notify(`Deleted “${deck}”.`) }
    catch (e) { setError((e as Error).message) }
    finally { setDeleting(false) }
  }

  const hero = (title: string, count: number, unit: string, tint: string, list: Card[]) => (
    <button onClick={() => start(title, list)} className={`panel bg-gradient-to-br ${tint} to-transparent p-5 text-left transition hover:-translate-y-0.5 hover:border-white/20 motion-reduce:transform-none`}>
      <span className="block text-sm font-medium text-slate-300">{title}</span>
      <span className="mt-3 block text-4xl font-semibold tabular-nums">{count}</span>
      <span className="text-xs text-slate-400">{unit}</span>
    </button>
  )

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      {study ? <Study {...study} cards={cards} onRate={onRate} onExit={exit} /> : (<>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight">Flashcards</h1>
          <div className="flex min-w-0 items-center gap-3 rounded-full border border-white/[.08] bg-[#121826] px-4 py-1.5 text-xs text-slate-400">
            {!supabase ? <span>Local only</span> : session ? <>
              <span className="max-w-[10rem] truncate">{session.user.email}</span>
              <button onClick={() => void sync()} title="Sync now">{status}</button>
              <button className="font-semibold text-slate-100" onClick={() => void supabase!.auth.signOut()}>Sign out</button>
            </> : <>
              <span>Signed out</span>
              <button className="font-semibold text-slate-100" onClick={() => setModal({ type: 'auth' })}>Sign in</button>
            </>}
          </div>
        </header>
        <div className="grid grid-cols-2 gap-3">
          {hero('General Review', general.length, 'words', 'from-indigo-500/20', general)}
          {hero('Weak Words', weak.length, 'weak cards', 'from-rose-500/20', weak)}
        </div>
        <button role="switch" aria-checked={dueOnly} onClick={() => setDueOnly(!dueOnly)} className="panel flex w-full items-center justify-between px-4 py-3 text-sm">
          Due cards only
          <span className={`h-6 w-11 rounded-full p-0.5 transition ${dueOnly ? 'bg-indigo-500' : 'bg-white/10'}`}>
            <span className={`block h-5 w-5 rounded-full bg-white transition ${dueOnly ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button className="ghost" onClick={() => setModal({ type: 'add' })}>Add Card</button>
          <button className="ghost" onClick={() => setModal({ type: 'import' })}>Import CSV / Excel</button>
        </div>
        <h2 className="pt-2 text-sm font-semibold text-slate-400">Decks</h2>
        {!decks.length && <p className="panel p-8 text-center text-sm text-slate-400">No decks yet. Add a card or import a file to get started.</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {decks.map(d => {
            const l = cards.filter(c => c.deck === d)
            return <li key={d} className="panel relative transition hover:border-white/20">
              <button className="w-full p-4 text-left" onClick={() => start(d, filter(l))}>
                <b className="block break-words pr-10">{d}</b>
                <span className="mt-3 flex gap-4 text-xs tabular-nums text-slate-400">
                  <span>{l.length} total</span><span className="text-indigo-300">{l.filter(c => !c.review_count).length} new</span><span className="text-rose-300">{l.filter(isWeak).length} weak</span>
                </span>
              </button>
              <button aria-label={`Delete deck ${d}`} title="Delete Deck" onClick={() => askDelete(d)} className="absolute right-2 top-2 rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
              </button>
            </li>
          })}
        </ul>
      </>)}
      {modal && !study && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/70 sm:items-center" onClick={close} onKeyDown={e => e.key === 'Escape' && close()}>
          <div role="dialog" aria-modal="true" className="panel max-h-[90vh] w-full max-w-md space-y-4 overflow-auto p-5" onClick={e => e.stopPropagation()}>
            {modal.type === 'delete' ? <>
              <h2 className="break-words text-lg font-semibold">Delete “{modal.deck}”?</h2>
              <p className="text-sm text-slate-400">All cards in this deck and their review progress will be permanently deleted. This can’t be undone.</p>
              {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
              <div className="grid grid-cols-2 gap-3">
                <button autoFocus className="ghost" disabled={deleting} onClick={close}>Cancel</button>
                <button className="btn bg-rose-600 text-white" disabled={deleting} onClick={() => void confirmDelete(modal.deck)}>{deleting ? 'Deleting…' : 'Delete Deck'}</button>
              </div>
            </> : <>
              <button className="ghost" onClick={close}>Close</button>
              {modal.type === 'add' && <AddCard decks={decks} onAdd={add} />}
              {modal.type === 'import' && <Import onAdd={add} />}
              {modal.type === 'auth' && (session ? <p>Signed in. Your cards are syncing.</p> : <Auth />)}
            </>}
          </div>
        </div>
      )}
      {toast && <div role="status" className="panel fixed inset-x-4 bottom-6 z-20 mx-auto max-w-sm p-3 text-center text-sm shadow-xl">{toast}</div>}
    </main>
  )
}
