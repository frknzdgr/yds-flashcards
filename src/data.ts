export type Rating = 'unknown' | 'hard' | 'easy'
export interface Card {
  id: string; deck: string; term: string; meaning_tr: string; example: string
  box: number; review_count: number; last_rating: Rating | null
  next_review_at: string; updated_at: string
  dirty?: boolean // yalnızca yerelde: buluta henüz gönderilmedi
}
export type NewCard = Pick<Card, 'deck' | 'term' | 'meaning_tr' | 'example'>

const uuid = () => crypto.randomUUID?.() ??
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
    (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16))

export function makeCard(n: NewCard): Card {
  const now = new Date().toISOString()
  return { ...n, id: uuid(), box: 0, review_count: 0, last_rating: null, next_review_at: now, updated_at: now, dirty: true }
}

const MIN = 60_000, DAY = 1440 * MIN
export function rate(c: Card, r: Rating): Card {
  const box = r === 'unknown' ? 0 : r === 'hard' ? Math.max(1, c.box) : Math.min(c.box + 1, 6)
  const wait = r === 'unknown' ? 10 * MIN : r === 'hard' ? DAY : [1, 3, 7, 14, 30, 60][box - 1] * DAY
  return { ...c, box, last_rating: r, review_count: c.review_count + 1, dirty: true,
    next_review_at: new Date(Date.now() + wait).toISOString(), updated_at: new Date().toISOString() }
}

export const isWeak = (c: Card) => c.last_rating === 'unknown' || c.last_rating === 'hard'
export const isDue = (c: Card) => Date.parse(c.next_review_at) <= Date.now()

export function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

// Genel Tekrar: aynı kelimeden tek kart (en acil olan). Diğer kopyalara dokunulmaz.
export function uniqueByTerm(cards: Card[]) {
  const m = new Map<string, Card>()
  for (const c of shuffle(cards)) {
    const k = c.term.trim().toLocaleLowerCase('en'), old = m.get(k)
    if (!old || Date.parse(c.next_review_at) < Date.parse(old.next_review_at)) m.set(k, c)
  }
  return [...m.values()]
}
