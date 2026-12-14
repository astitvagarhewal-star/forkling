import { mkdir, open, stat, unlink } from 'node:fs/promises'
import { dirname } from 'node:path'

const STALE_MS = 10_000
const RETRY_MS = 50
const MAX_WAIT_MS = 5_000

// In-process serialization per lock path, so concurrent calls from the same
// process (e.g. Promise.all of two syncs) queue up instead of racing.
const chains = new Map<string, Promise<unknown>>()

async function acquireFileLock(lockPath: string): Promise<void> {
  const deadline = Date.now() + MAX_WAIT_MS
  while (Date.now() < deadline) {
    try {
      const fh = await open(lockPath, 'wx')
      await fh.writeFile(`${process.pid}\n`, 'utf8')
      await fh.close()
      return
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
      const stale = await stat(lockPath)
        .then(s => Date.now() - s.mtimeMs > STALE_MS)
        .catch(() => true)
      if (stale) {
        await unlink(lockPath).catch(() => undefined)
      } else {
        await new Promise(resolve => setTimeout(resolve, RETRY_MS))
      }
    }
  }
  // Fail open: never hang the CLI on a wedged lock.
}

// NOT re-entrant — do not call withLock inside another withLock on the same path.
export async function withLock<T>(lockPath: string, fn: () => Promise<T>): Promise<T> {
  await mkdir(dirname(lockPath), { recursive: true })
  const prev = chains.get(lockPath) ?? Promise.resolve()
  let release!: () => void
  const gate = new Promise<void>(resolve => {
    release = resolve
  })
  chains.set(lockPath, prev.then(() => gate))
  await prev
  try {
    await acquireFileLock(lockPath)
    try {
      return await fn()
    } finally {
      await unlink(lockPath).catch(() => undefined)
    }
  } finally {
    release()
  }
}
