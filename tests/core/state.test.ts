import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { defaultState, loadState, saveState, update } from '../../src/core/state.js'

let dirs: string[] = []

async function tmp(): Promise<string> {
  const d = await mkdtemp(join(tmpdir(), 'forkling-state-'))
  dirs.push(d)
  return d
}

afterEach(async () => {
  await Promise.all(dirs.map(d => rm(d, { recursive: true, force: true })))
  dirs = []
})

describe('defaultState', () => {
  it('hatches an egg', () => {
    const s = defaultState('/repo', 1000)
    expect(s).toMatchObject({
      version: 1,
      repoPath: '/repo',
      stage: 'egg',
      form: 'none',
      xp: 0,
      lastSeenSha: null,
      lastSeenReflogSha: null,
      achievements: []
    })
  })
})

describe('saveState / loadState', () => {
  it('round-trips through disk', async () => {
    const dir = await tmp()
    const file = join(dir, 'state.json')
    const s = defaultState('/repo', 1000)
    await saveState(file, s)
    expect(await loadState(file)).toEqual(s)
  })

  it('returns null for a missing file', async () => {
    const dir = await tmp()
    expect(await loadState(join(dir, 'nope.json'))).toBeNull()
  })

  it('backs up and returns null for corrupt state', async () => {
    const dir = await tmp()
    const file = join(dir, 'state.json')
    await writeFile(file, '{not json', 'utf8')
    expect(await loadState(file)).toBeNull()
    const files = await readdir(dir)
    expect(files.some(f => f.startsWith('state.json.bak-'))).toBe(true)
    expect(await readFile(file, 'utf8').catch(() => 'gone')).toBe('gone')
  })
})

describe('update', () => {
  it('returns a new object and never mutates the input', () => {
    const s = defaultState('/repo', 1000)
    const next = update(s, { xp: 42 })
    expect(next.xp).toBe(42)
    expect(s.xp).toBe(0)
    expect(next).not.toBe(s)
  })
})
