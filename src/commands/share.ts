import { moodOf } from '../core/pet.js'
import type { Stats } from '../core/schema.js'
import { getPetArt, statBar } from '../render/ascii.js'
import { logger } from '../util/logger.js'
import { printEvents, type CmdOpts } from './common.js'
import { syncPet } from './sync.js'

const WIDTH = 40

function cardLine(content: string): string {
  return `| ${content}`.padEnd(WIDTH + 1) + '|'
}

export async function runShare(cwd: string, opts: CmdOpts = {}): Promise<void> {
  const { state, events } = await syncPet(cwd, opts)
  printEvents(events, opts.quiet)
  const mood = moodOf(state.stats)
  const form = state.form !== 'none' ? ` · ${state.form}` : ''
  const border = `+${'-'.repeat(WIDTH)}+`
  const lines = [
    border,
    cardLine(`forkling · ${state.stage}${form} · xp ${state.xp}`),
    ...getPetArt(state.stage, mood, state.form).split('\n').map(l => cardLine(l)),
    border,
    ...(Object.keys(state.stats) as Array<keyof Stats>).map(k => cardLine(statBar(k, state.stats[k]))),
    border
  ]
  for (const line of lines) logger.info(line)
}
