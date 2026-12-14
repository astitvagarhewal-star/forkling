import { describe, expect, it } from 'vitest'
import { adultFormFor, nextStage, stageForXp, xpForNextStage } from '../../src/core/evolution.js'

describe('stageForXp', () => {
  it.each([
    [0, 'egg'],
    [19, 'egg'],
    [20, 'sprout'],
    [59, 'sprout'],
    [60, 'critter'],
    [149, 'critter'],
    [150, 'adult']
  ])('xp %i → %s', (xp, stage) => {
    expect(stageForXp(xp)).toBe(stage)
  })
})

describe('nextStage / xpForNextStage', () => {
  it('walks the stage order', () => {
    expect(nextStage('egg')).toBe('sprout')
    expect(nextStage('sprout')).toBe('critter')
    expect(nextStage('critter')).toBe('adult')
    expect(nextStage('adult')).toBeNull()
  })

  it('reports xp needed for the next stage', () => {
    expect(xpForNextStage(0)).toBe(20)
    expect(xpForNextStage(100)).toBe(150)
    expect(xpForNextStage(150)).toBeNull()
  })
})

describe('adultFormFor', () => {
  const base = { energy: 50, happiness: 50, discipline: 10, creativity: 10, mischief: 10 }

  it('picks the dominant stat', () => {
    expect(adultFormFor({ ...base, discipline: 90 })).toBe('guardian')
    expect(adultFormFor({ ...base, creativity: 90 })).toBe('jester')
    expect(adultFormFor({ ...base, mischief: 90 })).toBe('gremlin')
  })

  it('falls back to scholar when all are low', () => {
    expect(adultFormFor(base)).toBe('scholar')
  })

  it('breaks ties by discipline first', () => {
    expect(adultFormFor({ ...base, discipline: 80, creativity: 80 })).toBe('guardian')
  })
})
