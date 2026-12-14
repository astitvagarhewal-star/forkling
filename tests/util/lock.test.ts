import { mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { withLock } from '../../src/util/lock.js'

async function tmpdir2(): Promise<{ dir: string; done: () => Promise<void> }> {
  const dir = await mkdtemp(join(tmpdir(), 'forkling-lock-'))
  return { dir, done: () => rm(dir, { recursive: true, force: true }) }
}

describe('withLock', () => {
  it('serializes concurrent critical sections in-process', async () => {
    const { dir, done } = await tmpdir2()
    try {
      const lock = join(dir, 's.lock')
      const order: string[] = []
      const task = (name: string, delay: number): Promise<void> =>
        withLock(lock, async () => {
          order.push(`${name}-start`)
          await new Promise(r => setTimeout(r, delay))
          order.push(`${name}-end`)
        })
      await Promise.all([task('a', 30), task('b', 0)])
      expect(order).toEqual(['a-start', 'a-end', 'b-start', 'b-end'])
    } finally {
      await done()
    }
  })

  it('releases the lock when the callback throws', async () => {
    const { dir, done } = await tmpdir2()
    try {
      const lock = join(dir, 's.lock')
      await expect(
        withLock(lock, async () => {
          throw new Error('boom')
        })
      ).rejects.toThrow('boom')
      await expect(withLock(lock, async () => 'ok')).resolves.toBe('ok')
    } finally {
      await done()
    }
  })

  it('creates missing parent directories for the lock file', async () => {
    const { dir, done } = await tmpdir2()
    try {
      const lock = join(dir, 'deep', 'nested', 's.lock')
      await expect(withLock(lock, async () => 'ok')).resolves.toBe('ok')
    } finally {
      await done()
    }
  })

  it('takes over a stale lock file instead of hanging', async () => {
    const { dir, done } = await tmpdir2()
    try {
      const lock = join(dir, 's.lock')
      await writeFile(lock, '999999\n', 'utf8')
      const old = new Date(Date.now() - 60_000)
      await utimes(lock, old, old)
      await expect(withLock(lock, async () => 'recovered')).resolves.toBe('recovered')
    } finally {
      await done()
    }
  })
})
