import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient, Session } from '@supabase/supabase-js'
import { Card } from './data'

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null
const KEY = 'yds-cards-v1'
const load = (): Card[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

export function useStore() {
  const [cards, setCards] = useState<Card[]>(load)
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState(supabase ? 'Giriş yapılmadı' : 'Yalnızca bu cihazda')
  const ref = useRef(cards), busy = useRef(false), again = useRef(false)

  // Her değişiklik önce yerel depoya yazılır
  const commit = useCallback((fn: (p: Card[]) => Card[]) => {
    ref.current = fn(ref.current); setCards(ref.current)
    try { localStorage.setItem(KEY, JSON.stringify(ref.current)) }
    catch { alert('Cihaz depolaması dolu; son değişiklik yerelde saklanamadı.') }
  }, [])

  const uid = session?.user.id
  const sync = useCallback(async () => {
    if (!supabase || !uid) return
    if (busy.current) { again.current = true; return }
    busy.current = true; setStatus('Eşitleniyor…')
    try {
      // 1) Yerel değişiklikleri gönder
      const dirty = ref.current.filter(c => c.dirty)
      for (let i = 0; i < dirty.length; i += 500) {
        const part = dirty.slice(i, i + 500)
        const { error } = await supabase.from('cards').upsert(part.map(({ dirty: _, ...c }) => c))
        if (error) throw error
        const sent = new Map(part.map(c => [c.id, c.updated_at]))
        commit(p => p.map(c => sent.get(c.id) === c.updated_at ? { ...c, dirty: false } : c))
      }
      // 2) Son eşitlemeden sonra değişenleri çek (1 dk güvenlik payı)
      const cursorKey = `yds-cursor-${uid}`
      let cursor = localStorage.getItem(cursorKey) || '1970-01-01T00:00:00Z'
      const since = new Date(Math.max(0, Date.parse(cursor) - 60_000)).toISOString()
      const rows: (Card & { synced_at: string; user_id: string })[] = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from('cards').select('*')
          .gt('synced_at', since).order('synced_at').order('id').range(from, from + 999)
        if (error) throw error
        rows.push(...data)
        if (data.length < 1000) break
      }
      if (rows.length) {
        commit(p => {
          const m = new Map(p.map(c => [c.id, c]))
          for (const { synced_at, user_id, ...r } of rows) {
            const l = m.get(r.id)
            if (!l || Date.parse(r.updated_at) >= Date.parse(l.updated_at)) m.set(r.id, { ...r, dirty: false })
          }
          return [...m.values()]
        })
        cursor = rows[rows.length - 1].synced_at
        localStorage.setItem(cursorKey, cursor)
      }
      setStatus('Eşitlendi')
    } catch (e) {
      console.error(e); setStatus(navigator.onLine ? 'Eşitleme hatası' : 'Çevrimdışı')
    } finally {
      busy.current = false
      if (again.current) { again.current = false; void sync() }
    }
  }, [uid, commit])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const run = () => { if (document.visibilityState === 'visible') void sync() }
    run()
    window.addEventListener('online', run); document.addEventListener('visibilitychange', run)
    return () => { window.removeEventListener('online', run); document.removeEventListener('visibilitychange', run) }
  }, [sync])

  // Değişiklikten 2 sn sonra otomatik gönder
  useEffect(() => {
    if (!cards.some(c => c.dirty)) return
    const t = setTimeout(sync, 2000); return () => clearTimeout(t)
  }, [cards, sync])

  return { cards, commit, sync, session, status }
}
