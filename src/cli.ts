#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { Command } from 'commander'
import { runFeed, runPlay } from './commands/care.js'
import { runDashboard } from './commands/dashboard.js'
import { runEvolve } from './commands/evolve.js'
import { installHook } from './commands/hook.js'
import { runReset } from './commands/reset.js'
import { runShare } from './commands/share.js'
import { runStatus } from './commands/status.js'
import { runSync } from './commands/sync.js'
import { logger } from './util/logger.js'

interface QuietOpt {
  quiet?: boolean
}

// Exit quietly when stdout is closed early (e.g. `forkling share | head`).
process.stdout.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EPIPE') process.exit(0)
  throw err
})

function loadVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version?: string }
    return pkg.version ?? '0.0.0'
  } catch {
    return '0.0.0'
  }
}

const program = new Command()
program
  .name('forkling')
  .description('A terminal pet that hatches in your git repo and evolves from your commit habits.')
  .version(loadVersion())
  .option('--quiet', 'suppress sync chatter')

const sub = (name: string, description: string) =>
  program.command(name).description(description).option('--quiet', 'suppress sync chatter')

sub('status', 'show pet status as text').action((o: QuietOpt) => runStatus(process.cwd(), o))
sub('sync', 'absorb new commits into your pet').action((o: QuietOpt) => runSync(process.cwd(), o))
sub('feed', 'feed your forkling (+energy, +happiness)').action(async (o: QuietOpt) => {
  await runFeed(process.cwd(), o)
})
sub('play', 'play with your forkling (+happiness, -energy)').action(async (o: QuietOpt) => {
  await runPlay(process.cwd(), o)
})
sub('evolve', 'show evolution progress').action((o: QuietOpt) => runEvolve(process.cwd(), o))
sub('share', 'print a shareable ASCII card').action((o: QuietOpt) => runShare(process.cwd(), o))

program
  .command('hook <action>')
  .description('manage the post-commit hook')
  .action(async (action: string) => {
    if (action !== 'install') throw new Error(`unknown hook action "${action}" — try: install`)
    logger.info(await installHook(process.cwd()))
  })

program
  .command('reset')
  .description('delete your forkling')
  .option('--yes', 'confirm deletion')
  .action((o: { yes?: boolean }) => runReset({ yes: o.yes }))

program.action((o: QuietOpt) => runDashboard(process.cwd(), o))

try {
  await program.parseAsync(process.argv)
} catch (err) {
  logger.error(err instanceof Error ? err.message : String(err))
  process.exitCode = 1
}
