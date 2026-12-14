import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { freshReflogEvents, syncPet } from '../../src/commands/sync.js'
import { commitFile, makeRepo } from '../helpers/git-repo.js'

describe('syncPet', () => {
  it('hatches an egg on first run inside a repo', async () => {
    const repo = await makeRepo()
    try {
      const file = join(repo.dir, 'state.json')
      const r = await syncPet(repo.dir, { file })
      expect(r.hatched).toBe(true)
      expect(r.state.stage).toBe('egg')
      expect(r.state.lastSeenSha).toMatch(/^[0-9a-f]{40}$/)
      expect(r.state.repoPath).toBe(repo.dir)
      expect(r.events.join(' ')).toContain('hatched')
    } finally {
      await repo.cleanup()
    }
  })

  it('absorbs new commits into stats and xp, then is idempotent', async () => {
    const repo = await makeRepo()
    try {
      const file = join(repo.dir, 'state.json')
      await syncPet(repo.dir, { file })
      await commitFile(repo, 'feat: add login', 'x'.repeat(200))
      const r2 = await syncPet(repo.dir, { file })
      expect(r2.hatched).toBe(false)
      expect(r2.state.xp).toBe(3)
      expect(r2.state.stats.creativity).toBe(20 + 4 + 2) // +4 feat, +2 long body
      expect(r2.events.join(' ')).toContain('1 new commit')
      const r3 = await syncPet(repo.dir, { file })
      expect(r3.state.xp).toBe(3)
      expect(r3.events.join(' ')).not.toContain('new commit')
    } finally {
      await repo.cleanup()
    }
  })

  it('counts amends as mischief via the reflog', async () => {
    const repo = await makeRepo()
    try {
      const file = join(repo.dir, 'state.json')
      await syncPet(repo.dir, { file })
      await commitFile(repo, 'feat: v1')
      await syncPet(repo.dir, { file })
      const before = (await syncPet(repo.dir, { file })).state.stats.mischief
      await repo.git(['commit', '--amend', '-m', 'feat: v2'])
      const after = (await syncPet(repo.dir, { file })).state.stats.mischief
      expect(after).toBe(before + 4)
    } finally {
      await repo.cleanup()
    }
  })

  it('evolves stages as xp accumulates', async () => {
    const repo = await makeRepo()
    try {
      const file = join(repo.dir, 'state.json')
      await syncPet(repo.dir, { file })
      for (let i = 0; i < 8; i++) {
        await commitFile(repo, `feat: thing ${i}`)
        await syncPet(repo.dir, { file })
      }
      const r = await syncPet(repo.dir, { file })
      expect(r.state.xp).toBe(24)
      expect(r.state.stage).toBe('sprout')
    } finally {
      await repo.cleanup()
    }
  })

  it('rejects outside a git repo', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'forkling-norepo-'))
    await expect(syncPet(dir, { file: join(dir, 'state.json') })).rejects.toThrow(/not a git repository/)
  })

  it('counts concurrent syncs only once (no lost/duplicated xp)', async () => {
    const repo = await makeRepo()
    try {
      const file = join(repo.dir, 'state.json')
      await syncPet(repo.dir, { file })
      await commitFile(repo, 'feat: concurrent')
      const [r1, r2] = await Promise.all([syncPet(repo.dir, { file }), syncPet(repo.dir, { file })])
      expect(Math.max(r1.state.xp, r2.state.xp)).toBe(3)
    } finally {
      await repo.cleanup()
    }
  })

  it('does not count pre-hatch reflog mischief', async () => {
    const repo = await makeRepo()
    try {
      await repo.git(['commit', '--amend', '-m', 'chore: init v2'])
      const file = join(repo.dir, 'state.json')
      const r = await syncPet(repo.dir, { file })
      expect(r.hatched).toBe(true)
      expect(r.state.stats.mischief).toBe(10)
    } finally {
      await repo.cleanup()
    }
  })
})

describe('freshReflogEvents', () => {
  const all = [
    { sha: 'c', timestamp: 3, message: 'commit (amend): x' },
    { sha: 'b', timestamp: 2, message: 'commit: y' },
    { sha: 'a', timestamp: 1, message: 'commit: z' }
  ]

  it('slices events newer than the marker sha', () => {
    expect(freshReflogEvents(all, 'b')).toEqual([all[0]])
  })

  it('returns all events when there is no marker yet', () => {
    expect(freshReflogEvents(all, null)).toEqual(all)
  })

  it('returns nothing when the marker was pruned (gc) instead of re-counting history', () => {
    expect(freshReflogEvents(all, 'zzz')).toEqual([])
  })
})
