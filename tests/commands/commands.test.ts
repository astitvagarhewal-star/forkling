import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { runEvolve } from '../../src/commands/evolve.js'
import { installHook } from '../../src/commands/hook.js'
import { runReset } from '../../src/commands/reset.js'
import { runShare } from '../../src/commands/share.js'
import { runStatus } from '../../src/commands/status.js'
import { syncPet } from '../../src/commands/sync.js'
import { hooksDir } from '../../src/core/git.js'
import { makeRepo } from '../helpers/git-repo.js'

function captureStdout() {
  const chunks: string[] = []
  const spy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk: unknown) => {
    chunks.push(String(chunk))
    return true
  })
  return { spy, text: () => chunks.join('') }
}

describe('text commands', () => {
  it('status prints stage and stats', async () => {
    const repo = await makeRepo()
    const cap = captureStdout()
    try {
      await runStatus(repo.dir, { file: join(repo.dir, 'state.json') })
      const out = cap.text()
      expect(out).toContain('egg')
      expect(out).toContain('energy')
    } finally {
      cap.spy.mockRestore()
      await repo.cleanup()
    }
  })

  it('evolve prints xp progress', async () => {
    const repo = await makeRepo()
    const cap = captureStdout()
    try {
      await runEvolve(repo.dir, { file: join(repo.dir, 'state.json') })
      expect(cap.text()).toContain('xp')
    } finally {
      cap.spy.mockRestore()
      await repo.cleanup()
    }
  })

  it('share prints a card with the pet art', async () => {
    const repo = await makeRepo()
    const cap = captureStdout()
    try {
      await runShare(repo.dir, { file: join(repo.dir, 'state.json') })
      const out = cap.text()
      expect(out).toContain('forkling')
      expect(out).toContain('+')
      expect(out).toContain('-')
    } finally {
      cap.spy.mockRestore()
      await repo.cleanup()
    }
  })
})

describe('hook', () => {
  it('installs an idempotent post-commit hook', async () => {
    const repo = await makeRepo()
    try {
      const msg1 = await installHook(repo.dir)
      expect(msg1).toContain('installed')
      const hookPath = join(await hooksDir(repo.dir), 'post-commit')
      const content = await readFile(hookPath, 'utf8')
      expect(content).toContain('sync --quiet')
      expect(content.startsWith('#!')).toBe(true)
      const msg2 = await installHook(repo.dir)
      expect(msg2).toContain('already')
    } finally {
      await repo.cleanup()
    }
  })
})

describe('reset', () => {
  it('requires --yes and then deletes state', async () => {
    const repo = await makeRepo()
    try {
      const file = join(repo.dir, 'state.json')
      await syncPet(repo.dir, { file })
      await expect(runReset({ file })).rejects.toThrow(/--yes/)
      await runReset({ file, yes: true })
      await expect(runReset({ file, yes: true })).resolves.toBeUndefined() // missing file is fine
    } finally {
      await repo.cleanup()
    }
  })
})
