import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runFeed, runPlay } from '../../src/commands/care.js'
import { syncPet } from '../../src/commands/sync.js'
import { makeRepo } from '../helpers/git-repo.js'

describe('feed / play', () => {
  it('feed restores energy and happiness, play trades energy for happiness', async () => {
    const repo = await makeRepo()
    try {
      const file = join(repo.dir, 'state.json')
      const r0 = await syncPet(repo.dir, { file })
      const s1 = await runFeed(repo.dir, { file })
      expect(s1.feedCount).toBe(1)
      expect(s1.stats.energy).toBe(r0.state.stats.energy + 8)
      expect(s1.stats.happiness).toBe(r0.state.stats.happiness + 4)
      const s2 = await runPlay(repo.dir, { file })
      expect(s2.playCount).toBe(1)
      expect(s2.stats.happiness).toBe(s1.stats.happiness + 8)
      expect(s2.stats.energy).toBe(s1.stats.energy - 6)
      expect(s2.stats.mischief).toBe(Math.max(0, s1.stats.mischief - 2))
    } finally {
      await repo.cleanup()
    }
  })
})
