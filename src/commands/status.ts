import { achievementById } from '../core/achievements.js'
import { moodOf } from '../core/pet.js'
import type { Stats } from '../core/schema.js'
import { getPetArt, statBar } from '../render/ascii.js'
import { logger } from '../util/logger.js'
import { printEvents, type CmdOpts } from './common.js'
import { syncPet } from './sync.js'

export async function runStatus(cwd: string, opts: CmdOpts = {}): Promise<void> {
  const { state, events } = await syncPet(cwd, opts)
  printEvents(events, opts.quiet)
  const mood = moodOf(state.stats)
  logger.info(getPetArt(state.stage, mood, state.form))
  const form = state.form !== 'none' ? ` (${state.form})` : ''
  logger.info(`stage: ${state.stage}${form} · xp: ${state.xp} · mood: ${mood}`)
  for (const key of Object.keys(state.stats) as Array<keyof Stats>) {
    logger.info(statBar(key, state.stats[key]))
  }
  if (state.achievements.length > 0) {
    const names = state.achievements.map(id => achievementById(id)?.name ?? id).join(', ')
    logger.info(`achievements: ${names}`)
  }
}
