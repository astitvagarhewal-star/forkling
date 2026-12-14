import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { initialStats } from './pet.js'
import { PetStateSchema, type PetState } from './schema.js'

export function defaultState(repoPath: string, now: number): PetState {
  return {
    version: 1,
    repoPath,
    hatchedAt: now,
    lastSeenSha: null,
    lastSeenReflogSha: null,
    lastSyncAt: now,
    xp: 0,
    stage: 'egg',
    form: 'none',
    stats: initialStats(),
    achievements: [],
    feedCount: 0,
    playCount: 0
  }
}

export function update(state: PetState, patch: Partial<PetState>): PetState {
  return { ...state, ...patch }
}

export async function loadState(filePath: string): Promise<PetState | null> {
  let raw: string
  try {
    raw = await readFile(filePath, 'utf8')
  } catch {
    return null
  }
  try {
    return PetStateSchema.parse(JSON.parse(raw))
  } catch {
    const backup = `${filePath}.bak-${Date.now()}`
    await rename(filePath, backup).catch(() => undefined)
    return null
  }
}

export async function saveState(filePath: string, state: PetState): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = join(dirname(filePath), `.state-${process.pid}.tmp`)
  try {
    await writeFile(tmp, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
    await rename(tmp, filePath)
  } catch (err) {
    await unlink(tmp).catch(() => undefined)
    throw err
  }
}
