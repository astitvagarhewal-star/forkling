import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  commitsSince,
  headSha,
  hooksDir,
  isGitRepo,
  parseLog,
  parseReflogLog,
  reflogEvents,
  toplevel
} from '../../src/core/git.js'
import { commitFile, makeRepo } from '../helpers/git-repo.js'

describe('parseLog', () => {
  it('parses %x1f-separated records terminated by %x1e', () => {
    const text = 'aaa\x1f1700000000\x1ffeat: add login\x1flong body\x1e\nbbb\x1f1700000060\x1ffix: bug\x1f\x1e\n'
    expect(parseLog(text)).toEqual([
      { sha: 'aaa', timestamp: 1700000000, subject: 'feat: add login', body: 'long body' },
      { sha: 'bbb', timestamp: 1700000060, subject: 'fix: bug', body: '' }
    ])
  })

  it('returns an empty list for empty output', () => {
    expect(parseLog('')).toEqual([])
    expect(parseLog('\n')).toEqual([])
  })
})

describe('parseReflogLog', () => {
  it('parses reflog entries', () => {
    const text = 'aaa\x1f1700000000\x1fcommit (amend): tweak\x1e\n'
    expect(parseReflogLog(text)).toEqual([
      { sha: 'aaa', timestamp: 1700000000, message: 'commit (amend): tweak' }
    ])
  })
})

describe('git wrappers', () => {
  it('detects a repo and reads commits since a sha', async () => {
    const repo = await makeRepo()
    try {
      expect(await isGitRepo(repo.dir)).toBe(true)
      expect(await toplevel(repo.dir)).toBe(repo.dir)
      const head = await headSha(repo.dir)
      expect(head).toMatch(/^[0-9a-f]{40}$/)
      await commitFile(repo, 'feat: add login', 'a long body')
      await commitFile(repo, 'fix: bug')
      const all = await commitsSince(repo.dir, null)
      expect(all).toHaveLength(3)
      expect(all[0]?.subject).toBe('fix: bug')
      expect(all[0]?.body).toBe('')
      expect(all[1]?.body).toBe('a long body')
      expect(await commitsSince(repo.dir, head)).toHaveLength(2)
      const sinceFirst = await commitsSince(repo.dir, all[2]!.sha)
      // git log lists newest first
      expect(sinceFirst.map(c => c.subject)).toEqual(['fix: bug', 'feat: add login'])
      expect(await hooksDir(repo.dir)).toContain('hooks')
      const events = await reflogEvents(repo.dir)
      expect(events.length).toBeGreaterThan(0)
      expect(events[0]?.message).toContain('commit')
    } finally {
      await repo.cleanup()
    }
  })

  it('returns false and null outside a repo', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'forkling-norepo-'))
    expect(await isGitRepo(dir)).toBe(false)
    expect(await headSha(dir)).toBeNull()
    expect(await toplevel(dir)).toBeNull()
  })
})
