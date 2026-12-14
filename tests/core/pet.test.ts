import { describe, expect, it } from 'vitest'
import { decayStats, initialStats, moodOf } from '../../src/core/pet.js'

describe('initialStats', () => {
  it('starts mid-range', () => {
    const s = initialStats()
    expect(s.energy).toBe(60)
    expect(s.happiness).toBe(60)
    expect(s.mischief).toBe(10)
  })
})

describe('decayStats', () => {
  it('decays energy and happiness over time', () => {
    const s = { energy: 60, happiness: 60, discipline: 20, creativity: 20, mischief: 10 }
    const out = decayStats(s, 3_600_000) // 1 hour
    expect(out.energy).toBe(58)
    expect(out.happiness).toBe(59)
    expect(out.discipline).toBe(20)
  })

  it('never decays below zero and ignores negative elapsed', () => {
    const s = { energy: 1, happiness: 0, discipline: 0, creativity: 0, mischief: 0 }
    expect(decayStats(s, 100 * 3_600_000).energy).toBe(0)
    expect(decayStats(s, -5).energy).toBe(1)
  })
})

describe('moodOf', () => {
  const base = { energy: 50, happiness: 50, discipline: 20, creativity: 20, mischief: 10 }

  it('rates moods from energy and happiness', () => {
    expect(moodOf({ ...base, energy: 90, happiness: 95 })).toBe('ecstatic')
    expect(moodOf({ ...base, energy: 50, happiness: 70 })).toBe('happy')
    expect(moodOf({ ...base, energy: 10 })).toBe('grumpy')
    expect(moodOf({ ...base, happiness: 20 })).toBe('grumpy')
    expect(moodOf(base)).toBe('neutral')
  })
})
