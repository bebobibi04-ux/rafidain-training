import words from '../../data/search-words.json'

/** Text that has been made ready to search in. */
export interface Searchable {
  text: string
  words: string[]
  stems: Set<string>
}

const ENDINGS = ['ningarna', 'ningar', 'ningen', 'ning', 'ingen', 'arna', 'erna', 'orna', 'ing', 'ar', 'or', 'er', 'en', 'et', 'ed', 'es', 'a', 'e', 's']
const SHORTEST_STEM = 4
const sameWord: Record<string, string> = words.sameWord

/** Lower case, no accents, only letters and digits. */
export function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Cuts off the ending, so that juggle, juggling and juggles are the same word. */
function stem(word: string): string {
  if (sameWord[word]) return sameWord[word]
  const ending = ENDINGS.find((e) => word.endsWith(e) && word.length - e.length >= SHORTEST_STEM)
  const cut = ending ? word.slice(0, -ending.length) : word
  return cut.length > 3 && cut.at(-1) === cut.at(-2) ? cut.slice(0, -1) : cut
}

export function searchable(parts: (string | null | undefined)[]): Searchable {
  const text = plain(parts.filter(Boolean).join(' | '))
  const all = [...new Set(text.split(' '))]
  return { text: ` ${text} `, words: all, stems: new Set(all.map(stem)) }
}

type Term = { phrase: string } | { word: string; stem: string }
/** One thing that is looked for. Any of the terms will do. */
type Wanted = { typed: string | null; terms: Term[] }

const toTerm = (text: string): Term => (text.includes(' ') ? { phrase: ` ${text} ` } : { word: text, stem: stem(text) })
const groups = words.groups.map((group) => group.map(plain).map(toTerm))
const phrases = groups
  .flatMap((terms) => terms.flatMap((term) => ('phrase' in term ? [{ phrase: term.phrase, terms }] : [])))
  .sort((a, b) => b.phrase.length - a.phrase.length)

function understand(query: string): Wanted[] {
  let left = ` ${plain(query)} `
  const wanted: Wanted[] = []
  for (const { phrase, terms } of phrases) {
    if (!left.includes(phrase)) continue
    left = left.replace(phrase, ' ')
    wanted.push({ typed: null, terms })
  }
  for (const word of left.split(' ').filter(Boolean)) {
    const own = stem(word)
    const alike = groups.filter((terms) => terms.some((term) => 'stem' in term && term.stem === own))
    wanted.push({ typed: word, terms: [{ word, stem: own }, ...alike.flat()] })
  }
  return wanted
}

/** Returns a test that is true when everything in the query is found somewhere in the text. */
export function buildSearch(query: string): (item: Searchable) => boolean {
  const wanted = understand(query)
  return (item) =>
    wanted.every(
      ({ typed, terms }) =>
        // The word may still be half typed.
        (typed && item.words.some((word) => word.startsWith(typed))) ||
        terms.some((term) => ('phrase' in term ? item.text.includes(term.phrase) : item.stems.has(term.stem)))
    )
}

/** M2 before M10. */
export const byCode = (a: { code: string }, b: { code: string }) => a.code.localeCompare(b.code, 'en', { numeric: true })
