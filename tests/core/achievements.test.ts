import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS, achievementById, checkAchievements } from '../../src/core/achievements.js'
import { defaultState } from '../../src/core/state.js'

const state = (over: Record<string, unknown> = {}) => ({ ...defaultState('/repo', 1000), ...over })

describe('checkAchievements', () => {
  it('unlocks first-sync on commits', () => {
    const earned = checkAchievements(state(), { commitCount: 3, nightOwl: false })
    expect(earned).toContain('first-sync')
  })

  it('unlocks xp and stat achievements', () => {
    const s = state({ xp: 100, stats: { energy: 50, happiness: 50, discipline: 85, creativity: 10, mischief: 60 } })
    const earned = checkAchievements(s, { commitCount: 0, nightOwl: false })
    expect(earned).toEqual(expect.arrayContaining(['commit-10', 'commit-100', 'scholar', 'gremlin']))
  })

  it('unlocks night-owl and adult', () => {
    const s = state({ stage: 'adult', xp: 200 })
    const earned = checkAchievements(s, { commitCount: 0, nightOwl: true })
    expect(earned).toEqual(expect.arrayContaining(['night-owl', 'adult']))
  })

  it('does not re-report already unlocked achievements', () => {
    const s = state({ achievements: ['first-sync'] })
    expect(checkAchievements(s, { commitCount: 1, nightOwl: false })).not.toContain('first-sync')
  })
})

describe('achievementById', () => {
  it('looks up definitions and every id is defined', () => {
    expect(achievementById('first-sync')?.name).toBe('First Steps')
    expect(achievementById('nope')).toBeUndefined()
    for (const id of ['first-sync', 'commit-10', 'commit-100', 'night-owl', 'gremlin', 'scholar', 'well-fed', 'playful', 'adult']) {
      expect(ACHIEVEMENTS.some(a => a.id === id)).toBe(true)
    }
  })
})
