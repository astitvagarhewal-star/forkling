import { renderDashboard } from '../render/tui.js'
import { printEvents, type CmdOpts } from './common.js'
import { syncPet } from './sync.js'

export async function runDashboard(cwd: string, opts: CmdOpts = {}): Promise<void> {
  const { state, events } = await syncPet(cwd, opts)
  printEvents(events, opts.quiet)
  renderDashboard(state, events)
}
