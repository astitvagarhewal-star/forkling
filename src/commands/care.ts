import type { PetState } from '../core/schema.js'
import { loadState, saveState, update } from '../core/state.js'
import { applyDelta, type StatDelta } from '../core/stats.js'
import { logger } from '../util/logger.js'
import { withLock } from '../util/lock.js'
import { stateFileFrom, type CmdOpts } from './common.js'
import { lockPathFor, syncPet } from './sync.js'

const FEED_DELTA: StatDelta = { energy: 8, happiness: 4, discipline: 0, creativity: 0, mischief: 0, xp: 0 }
const PLAY_DELTA: StatDelta = { energy: -6, happiness: 8, discipline: 0, creativity: 0, mischief: -2, xp: 0 }

type CountKey = 'feedCount' | 'playCount'

async function care(
  cwd: string,
  opts: CmdOpts,
  delta: StatDelta,
  countKey: CountKey,
  message: string
): Promise<PetState> {
  const file = stateFileFrom(opts)
  const { state } = await syncPet(cwd, opts)
  return withLock(lockPathFor(file), async () => {
    const current = (await loadState(file)) ?? state
    const patch = { [countKey]: current[countKey] + 1 } as Partial<PetState>
    const next = update(current, { stats: applyDelta(current.stats, delta), ...patch })
    await saveState(file, next)
    if (!opts.quiet) logger.info(message)
    return next
  })
}

export async function runFeed(cwd: string, opts: CmdOpts = {}): Promise<PetState> {
  return care(cwd, opts, FEED_DELTA, 'feedCount', '🍎 fed! energy +8, happiness +4')
}

export async function runPlay(cwd: string, opts: CmdOpts = {}): Promise<PetState> {
  return care(cwd, opts, PLAY_DELTA, 'playCount', '🎾 played! happiness +8, energy -6, mischief -2')
}
