import { describe, expect, it } from 'vitest'
import type { Commit, ReflogEvent } from '../../src/core/git.js'
import {
  applyDelta,
  commitDelta,
  commitsToDelta,
  hasEmoji,
  localHour,
  mergeDelta,
  mischiefEventsToDelta,
  ZERO_DELTA
} from '../../src/core/stats.js'

// default timestamp = local noon, so the late-night rule never fires in any TZ
const NOON = new Date(2026, 11, 14, 12, 0).getTime() / 1000

const makeCommit = (over: Partial<Commit> = {}): Commit => ({
  sha: 'x'.repeat(40),
  timestamp: NOON,
  subject: '',
  body: '',
  ...over
})

describe('commitDelta', () => {
  it('maps conventional commit prefixes to stats', () => {
    expect(commitDelta(makeCommit({ subject: 'feat: add login' }))).toMatchObject({ creativity: 4, xp: 3 })
    expect(commitDelta(makeCommit({ subject: 'fix(api): handle 404' }))).toMatchObject({ discipline: 4, xp: 3 })
    expect(commitDelta(makeCommit({ subject: 'perf: speed up' }))).toMatchObject({ discipline: 2, creativity: 2, xp: 3 })
    expect(commitDelta(makeCommit({ subject: 'refactor: clean up' }))).toMatchObject({ creativity: 3, discipline: 1 })
    expect(commitDelta(makeCommit({ subject: 'tests: add cases' }))).toMatchObject({ discipline: 3, xp: 2 })
    expect(commitDelta(makeCommit({ subject: 'docs: update readme' }))).toMatchObject({ discipline: 2, xp: 1 })
    expect(commitDelta(makeCommit({ subject: 'chore(deps): bump' }))).toMatchObject({ energy: 1, xp: 1 })
  })

  it('treats reverts as mischief', () => {
    expect(commitDelta(makeCommit({ subject: 'revert "feat: x"' }))).toMatchObject({ mischief: 6, xp: 1 })
  })

  it('gives no stat for non-conventional subjects', () => {
    expect(commitDelta(makeCommit({ subject: 'random message' }))).toEqual(ZERO_DELTA)
  })

  it('rewards long bodies and emoji', () => {
    const d = commitDelta(makeCommit({ subject: 'feat: x 🎉', body: 'a'.repeat(200) }))
    expect(d.creativity).toBe(4 + 2 + 1)
    expect(d.happiness).toBe(1)
  })

  it('flags late-night commits as mischief', () => {
    const night = new Date(2026, 11, 14, 2, 30).getTime() / 1000
    const day = new Date(2026, 11, 14, 14, 30).getTime() / 1000
    expect(localHour(night)).toBe(2)
    expect(commitDelta(makeCommit({ subject: 'fix: y', timestamp: night })).mischief).toBe(3)
    expect(commitDelta(makeCommit({ subject: 'fix: y', timestamp: day })).mischief).toBe(0)
  })
})

describe('commitsToDelta', () => {
  it('sums deltas across commits', () => {
    const d = commitsToDelta([
      makeCommit({ subject: 'feat: a', timestamp: new Date(2026, 11, 14, 10).getTime() / 1000 }),
      makeCommit({ subject: 'fix: b', timestamp: new Date(2026, 11, 14, 11).getTime() / 1000 })
    ])
    expect(d.xp).toBe(6)
    expect(d.creativity).toBe(4)
    expect(d.discipline).toBe(4) // same day → no bonus
  })

  it('adds a discipline bonus when commits span multiple days', () => {
    const d = commitsToDelta([
      makeCommit({ subject: 'feat: a', timestamp: new Date(2026, 11, 14, 10).getTime() / 1000 }),
      makeCommit({ subject: 'fix: b', timestamp: new Date(2026, 11, 15, 10).getTime() / 1000 })
    ])
    expect(d.discipline).toBe(4 + 2)
  })
})

describe('applyDelta / mergeDelta', () => {
  it('clamps stats to [0, 100]', () => {
    const stats = { energy: 95, happiness: 5, discipline: 0, creativity: 100, mischief: 0 }
    const out = applyDelta(stats, { energy: 10, happiness: -10, discipline: 0, creativity: 5, mischief: 0, xp: 0 })
    expect(out).toEqual({ energy: 100, happiness: 0, discipline: 0, creativity: 100, mischief: 0 })
  })

  it('mergeDelta adds component-wise into a new object', () => {
    const a = { energy: 1, happiness: 2, discipline: 3, creativity: 4, mischief: 5, xp: 6 }
    const b = { energy: 10, happiness: 20, discipline: 30, creativity: 40, mischief: 50, xp: 60 }
    expect(mergeDelta(a, b)).toEqual({ energy: 11, happiness: 22, discipline: 33, creativity: 44, mischief: 55, xp: 66 })
  })
})

describe('mischiefEventsToDelta', () => {
  it('counts amend/reset/rebase reflog events only', () => {
    const events: ReflogEvent[] = [
      { sha: 'a', timestamp: 100, message: 'commit (amend): x' },
      { sha: 'b', timestamp: 110, message: 'reset: moving to HEAD~1' },
      { sha: 'c', timestamp: 120, message: 'commit: normal' }
    ]
    const d = mischiefEventsToDelta(events)
    expect(d.mischief).toBe(8)
    expect(d.xp).toBe(2)
  })
})

describe('hasEmoji', () => {
  it('detects emoji', () => {
    expect(hasEmoji('hi 🎉')).toBe(true)
    expect(hasEmoji('plain text')).toBe(false)
  })
})
