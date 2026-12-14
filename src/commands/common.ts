import { stateFilePath } from '../config.js'
import { logger } from '../util/logger.js'

export interface CmdOpts {
  file?: string
  quiet?: boolean
}

export function stateFileFrom(opts: CmdOpts): string {
  return opts.file ?? stateFilePath()
}

export function printEvents(events: string[], quiet?: boolean): void {
  if (quiet) return
  for (const event of events) logger.info(event)
}
