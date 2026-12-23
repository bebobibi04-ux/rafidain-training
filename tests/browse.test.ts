import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { buildContent, changeId, visible } from '../src/lib/content'
import type { Row } from '../src/lib/db'
import { describeDose, describeMeasure } from '../src/lib/describe'
import { exerciseFilters, passes, placesOf, planFilters, sessionFilters, skillsOf } from '../src/lib/filters'
import { libraryItems } from '../src/lib/library'
import { buildIndex } from '../src/lib/libraryIndex'
import { videoIdOf } from '../src/lib/players'
import { buildSearch, byCode, searchable } from '../src/lib/search'
import { suggest } from '../src/lib/suggest'

const row = (r: Pick<Row, 'id' | 'kind' | 'data'>): Row => ({ ...r, removed: false, changedAt: '2026-12-23T10:00:00.000Z', waiting: 0 })
const rows = libraryItems(JSON.parse(readFileSync('data/library.json', 'utf8'))).map(row)
const content = buildContent(rows)
const index = buildIndex(content)
const exercises = visible(content.exercise)
const search = (kind: string, query: string) => {
  const matches = buildSearch(query)
  return [...index].filter(([key, text]) => key.startsWith(kind) && matches(text)).map(([key]) => key.split('/')[1])
}
const found = (query: string, text: string) => buildSearch(query)(searchable([text]))

test('capitals, accents and endings do not matter', () => {
  expect(found('JUGGLE', 'Two-touch juggling')).toBe(true)
  expect(found('passes', 'One pass')).toBe(true)
  expect(found('running', 'Run, turn')).toBe(true)
  expect(found('jugg', 'Juggling')).toBe(true)
  expect(found('Mbappe', 'Mbappé turn')).toBe(true)
  expect(found('pass', 'Go past him')).toBe(false)
  expect(found('wall pass', 'Pass to the full back')).toBe(false)
})

test('Swedish and English find the same exercises', () => {
  for (const [swedish, english] of [
    ['nick', 'header'],
    ['nickar', 'heading'],
    ['långa bollar', 'long ball'],
    ['jonglering', 'juggling'],
    ['vänster', 'left'],
    ['mottagning', 'first touch']
  ]) {
    expect(search('exercise', swedish), swedish).toEqual(search('exercise', english))
    expect(search('exercise', swedish).length, swedish).toBeGreaterThan(0)
  }
  const heading = exercises.filter((e) => e.skills.primary === 'heading').map((e) => e.code)
  expect(search('exercise', 'nick')).toEqual(expect.arrayContaining(heading))
  expect(search('exercise', 'nick').length).toBeLessThan(20)
  expect(search('session', 'testpasset')).toContain('TEST')
  expect(search('exercise', 'tunneln').every((code) => content.exercise.get(code)!.surface !== 'turf')).toBe(true)
  expect(search('exercise', 'uppvärmning').length).toBeGreaterThanOrEqual(25)
})

test('every exercise, session and plan is found by its code and name', () => {
  for (const kind of ['exercise', 'session', 'plan'] as const) {
    for (const item of content[kind].values()) {
      expect(search(kind, item.code), item.code).toContain(item.code)
      expect(search(kind, item.name), item.name).toContain(item.code)
    }
  }
  expect(search('exercise', '')).toHaveLength(exercises.length)
  expect(search('exercise', 'xyzzy')).toEqual([])
})

test('or inside a filter, and between filters', () => {
  const filters = exerciseFilters(content)
  const codes = (chosen: Record<string, string[]>) => exercises.filter((e) => passes(e, filters, chosen))
  const both = codes({ skill: ['heading', 'scanning'] })
  expect(both.length).toBe(exercises.filter((e) => skillsOf(e).some((s) => s === 'heading' || s === 'scanning')).length)
  const tunnel = codes({ place: ['wall'], rating: ['A', 'B'] })
  expect(tunnel.length).toBeGreaterThan(0)
  expect(tunnel.every((e) => e.surface !== 'turf' && e.rating !== 'C' && e.equipment.wall)).toBe(true)
  expect(codes({ skill: [] })).toHaveLength(exercises.length)
})

test('every filter choice finds something, and everything belongs to a choice', () => {
  const check = <T,>(items: T[], filters: { key: string; options: string[]; label(o: string): string; of(i: T): string[] }[], empty: string[] = []) => {
    for (const { key, options, label, of } of filters) {
      for (const option of options) {
        expect(label(option), `${key} ${option}`).toBeTruthy()
        if (!empty.includes(`${key} ${option}`)) expect(items.some((i) => of(i).includes(option)), `${key} ${option}`).toBe(true)
      }
      if (key !== 'skill') for (const item of items) expect(of(item).some((v) => options.includes(v)), key).toBe(true)
    }
  }
  check(exercises, exerciseFilters(content), ['verified yes'])
  check(visible(content.session), sessionFilters(content))
  check(visible(content.plan), planFilters(content))
})

test('suggestions: A before B, never C, and only what works in the place', () => {
  for (const place of ['wall', 'turf'] as const) {
    for (const skill of ['receiving', 'passing', 'long_balls', 'left_foot', 'heading']) {
      const { exercises: list, sessions } = suggest(content, [skill], place)
      expect(list.map((e) => e.rating).join('')).toMatch(/^A*B*$/)
      expect(list.every((e) => placesOf(e.surface).includes(place) && skillsOf(e).includes(skill))).toBe(true)
      expect(sessions.every(({ session }) => session.surface === place)).toBe(true)
    }
  }
  expect(suggest(content, ['long_balls'], 'turf').sessions[0].session.theme).toBe('Long balls')
  expect(suggest(content, ['heading'], 'turf').sessions[0].session.theme).toBe('In the air')
  expect(suggest(content, [], 'turf')).toEqual({ exercises: [], sessions: [] })
})

test('hidden sessions are never suggested', () => {
  const best = suggest(content, ['heading'], 'turf').sessions[0].session.code
  const hidden = row({ id: changeId('session', best), kind: 'own_change', data: { hidden: { at: '2026-12-23', why: null } } })
  const next = suggest(buildContent([...rows, hidden]), ['heading'], 'turf')
  expect(next.sessions.map((s) => s.session.code)).not.toContain(best)
})

test('every video has an id that can be played', () => {
  for (const item of [...exercises, ...visible(content.session)]) {
    for (const video of item.videos) expect(videoIdOf(video.url), item.code).toMatch(/^([\w-]{11}|\d{15,})$/)
  }
})

test('doses and results in plain words', () => {
  const m1 = content.exercise.get('M1')!
  expect(describeDose(m1.dosage)).toBe('3 sets of 10 reps, 45 s rest, 20 left and 10 right in total')
  expect(describeMeasure(m1.measure)).toBe('Count the clean reps, out of 20 left, 10 right')
  expect(describeDose({ sets: 1, reps: null, seconds: 40, restSeconds: 20, perFoot: null })).toBe('1 set of 40 s')
  expect(describeDose({ sets: null, reps: null, seconds: null, restSeconds: null, perFoot: null })).toBe('No set amount')
  for (const e of exercises) expect(`${describeDose(e.dosage)} ${describeMeasure(e.measure)}`, e.code).not.toMatch(/undefined|null|NaN/)
})

test('codes are sorted as numbers', () => {
  expect([{ code: 'M10' }, { code: 'M2' }, { code: 'B3' }].sort(byCode).map((e) => e.code)).toEqual(['B3', 'M2', 'M10'])
})
