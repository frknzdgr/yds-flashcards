import { useCallback, useState } from 'react'
import { Card, NewCard, Rating, isDue, isWeak, makeCard, rate, uniqueByTerm } from './data'
import { supabase, useStore } from './useStore'
import Study from './Study'
import { AddCard, Auth, Import } from './Forms'

export default function App() {
  const { cards, commit, sync, session, status } = useStore()
  const [study, setStudy] = useState<{ title: string; ids: string[] } | null>(null)
  const [modal, setModal] = useState<'add' | 'import' | 'auth' | null>(null)
  const [dueOnly, setDueOnly] = useState(false)

  const add = (n: NewCard[]) => commit(p => [...p, ...n.map(makeCard)]) // her zaman üzerine ekler
  const onRate = useCallback((id: string, r: Rating) => commit(p => p.map(c => c.id === id ? rate(c, r) : c)), [commit])
  const exit = useCallback(() => setStudy(null), [])

  const decks = [...new Set(cards.map(c => c.deck))].sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }))
  const filter = (list: Card[]) => dueOnly ? list.filter(isDue) : list
  const general = uniqueByTerm(filter(cards)), weak = filter(cards.filter(isWeak))
  const start = (title: string, list: Card[]) => {
    if (list.length) setStudy({ title, ids: list.map(c => c.id) })
    else alert('Bu modda şu an çalışılacak kart yok.')
  }

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      {study ? <Study {...study} cards={cards} onRate={onRate} onExit={exit} /> : (<>
        <header className="flex items-center justify-between gap-2">
          <h1 className="font-serif text-2xl font-bold">YDS Kelime Kartları</h1>
          {supabase
            ? <button className="text-sm underline" onClick={() => session ? void sync() : setModal('auth')}>{status}</button>
            : <span className="text-sm opacity-60">{status}</span>}
        </header>
        <div className="grid grid-cols-2 gap-2">
          <button className="primary" onClick={() => start('Genel Tekrar', general)}>Genel Tekrar<br /><small>{general.length} kelime</small></button>
          <button className="btn bg-red-700 text-white" onClick={() => start('Zayıf Kelimeler', weak)}>Zayıf Kelimeler<br /><small>{weak.length} kart</small></button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="!w-5" checked={dueOnly} onChange={e => setDueOnly(e.target.checked)} />
          Yalnızca tekrar zamanı gelen kartlar
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button className="ghost" onClick={() => setModal('add')}>Kart ekle</button>
          <button className="ghost" onClick={() => setModal('import')}>Excel / CSV yükle</button>
        </div>
        {!decks.length && <p className="py-8 text-center">Henüz deste yok. Kart ekleyin veya dosya yükleyin.</p>}
        <ul className="divide-y divide-slate-300 dark:divide-slate-700">
          {decks.map(d => {
            const l = cards.filter(c => c.deck === d)
            return <li key={d}><button className="flex w-full items-center justify-between gap-3 py-4 text-left" onClick={() => start(d, filter(l))}>
              <b className="break-all">{d}</b>
              <span className="shrink-0 text-right text-sm">{l.length} kart<br />{l.filter(c => !c.review_count).length} yeni, {l.filter(isWeak).length} zayıf</span>
            </button></li>
          })}
        </ul>
        {session && <button className="text-sm underline opacity-60" onClick={() => supabase!.auth.signOut()}>Çıkış yap ({session.user.email})</button>}
      </>)}
      {modal && !study && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setModal(null)}>
          <div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-md space-y-3 overflow-auto rounded-t-xl bg-slate-100 p-4 dark:bg-slate-900 sm:rounded-xl" onClick={e => e.stopPropagation()}>
            <button className="ghost" onClick={() => setModal(null)}>Kapat</button>
            {modal === 'add' && <AddCard decks={decks} onAdd={add} />}
            {modal === 'import' && <Import onAdd={add} />}
            {modal === 'auth' && (session ? <p>Giriş yapıldı. Kartlarınız eşitleniyor.</p> : <Auth />)}
          </div>
        </div>
      )}
    </main>
  )
}
