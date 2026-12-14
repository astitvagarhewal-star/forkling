import { rm } from 'node:fs/promises'
import { logger } from '../util/logger.js'
import { stateFileFrom, type CmdOpts } from './common.js'

export async function runReset(opts: CmdOpts & { yes?: boolean }): Promise<void> {
  if (!opts.yes) {
    throw new Error('this deletes your forkling forever — pass --yes to confirm')
  }
  await rm(stateFileFrom(opts), { force: true })
  logger.info('💀 forkling released. hatch a new one with `forkling` in any git repo.')
}
