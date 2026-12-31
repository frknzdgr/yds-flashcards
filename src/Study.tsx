import { useCallback, useEffect, useRef, useState } from 'react'
import { Card, Rating, shuffle } from './data'

const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
function speak(text: string) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.9
  speechSynthesis.speak(u)
}

export default function Study({ title, ids, cards, onRate, onExit }: {
  title: string; ids: string[]; cards: Card[]; onRate: (id: string, r: Rating) => void; onExit: () => void
}) {
  const [queue, setQueue] = useState(() => shuffle(ids))
  const [flipped, setFlipped] = useState(false)
  const [done, setDone] = useState(0)
  const hardOnce = useRef(new Set<string>())
  const start = useRef({ x: 0, y: 0 }), swiped = useRef(false)
  const card = cards.find(c => c.id === queue[0])

  const answer = useCallback((r: Rating) => {
    if (!card || !flipped) return
    onRate(card.id, r)
    const rest = queue.slice(1)
    if (r === 'unknown') rest.splice(Math.min(3, rest.length), 0, card.id) // 3 kart sonra
    else if (r === 'hard' && !hardOnce.current.has(card.id)) { // oturumda bir kez daha
      hardOnce.current.add(card.id); rest.splice(Math.min(10, rest.length), 0, card.id)
    } else setDone(d => d + 1)
    setQueue(rest); setFlipped(false)
  }, [card, flipped, queue, onRate])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Space') { e.preventDefault(); setFlipped(f => !f) }
      else if (e.key === '1') answer('unknown')
      else if (e.key === '2') answer('hard')
      else if (e.key === '3') answer('easy')
      else if (e.key.toLowerCase() === 'r' && card) speak(card.term)
      else if (e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [answer, card, onExit])

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <button className="ghost" onClick={onExit}>Back</button>
        <b className="truncate">{title}</b>
        <span className="text-sm tabular-nums text-slate-400">{done}/{ids.length}</span>
      </header>
      {!card ? (
        <div className="fis"><h2 className="text-2xl font-bold">Session complete</h2>
          <button className="primary" onClick={onExit}>Back to decks</button></div>
      ) : (<>
        <div className="fis"
          onPointerDown={e => { start.current = { x: e.clientX, y: e.clientY }; swiped.current = false }}
          onPointerUp={e => {
            const dx = Math.abs(e.clientX - start.current.x), dy = Math.abs(e.clientY - start.current.y)
            if (dx > 50 && dx > dy) { swiped.current = true; setFlipped(f => !f) }
          }}
          onClick={() => { if (!swiped.current) setFlipped(f => !f); swiped.current = false }}>
          {!flipped ? (<>
            <h2 lang="en" className="break-words text-4xl font-semibold tracking-tight">{card.term}</h2>
            {canSpeak
              ? <button className="ghost" aria-label="Play pronunciation" onPointerDown={e => e.stopPropagation()}
                  onClick={e => { e.stopPropagation(); e.currentTarget.blur(); speak(card.term) }}>🔊 Listen</button>
              : <small>Speech is not supported in this browser.</small>}
          </>) : (<>
            <h2 lang="tr" className="break-words text-2xl font-bold">{card.meaning_tr}</h2>
            {card.example && <p className="italic text-slate-300">{card.example}</p>}
            <small className="opacity-60">{card.deck}</small>
          </>)}
        </div>
        {flipped ? (
          <div className="grid grid-cols-3 gap-2">
            <button className="btn bg-red-700 text-white" onClick={() => answer('unknown')}>Didn’t know</button>
            <button className="btn bg-amber-400 text-slate-900" onClick={() => answer('hard')}>Hard</button>
            <button className="btn bg-green-700 text-white" onClick={() => answer('easy')}>Easy</button>
          </div>
        ) : <button className="primary w-full" onClick={e => { e.currentTarget.blur(); setFlipped(true) }}>Flip card</button>}
        <p className="hidden text-center text-sm opacity-60 md:block">Space to flip, 1 2 3 to rate, R to listen, Esc to exit</p>
      </>)}
    </div>
  )
}
