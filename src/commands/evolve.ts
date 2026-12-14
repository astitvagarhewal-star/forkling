import { nextStage, xpForNextStage } from '../core/evolution.js'
import { logger } from '../util/logger.js'
import { printEvents, type CmdOpts } from './common.js'
import { syncPet } from './sync.js'

export async function runEvolve(cwd: string, opts: CmdOpts = {}): Promise<void> {
  const { state, events } = await syncPet(cwd, opts)
  printEvents(events, opts.quiet)
  logger.info(`stage: ${state.stage} · xp: ${state.xp}`)
  const need = xpForNextStage(state.xp)
  if (need === null) {
    logger.info(`fully grown as a ${state.form}!`)
  } else {
    logger.info(`next: ${nextStage(state.stage)} at ${need} xp — ${need - state.xp} xp to go`)
  }
}
