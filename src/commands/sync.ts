import { achievementById, checkAchievements } from '../core/achievements.js'
import { adultFormFor, stageForXp } from '../core/evolution.js'
import { commitsSince, headSha, isGitRepo, reflogEvents, toplevel, type ReflogEvent } from '../core/git.js'
import { decayStats } from '../core/pet.js'
import type { PetState } from '../core/schema.js'
import { defaultState, loadState, saveState, update } from '../core/state.js'
import { applyDelta, commitsToDelta, localHour, mergeDelta, mischiefEventsToDelta } from '../core/stats.js'
import { logger } from '../util/logger.js'
import { withLock } from '../util/lock.js'
import { printEvents, stateFileFrom, type CmdOpts } from './common.js'

export interface SyncResult {
  state: PetState
  events: string[]
  hatched: boolean
}

export function lockPathFor(file: string): string {
  return `${file}.lock`
}

export function freshReflogEvents(all: ReflogEvent[], lastSha: string | null): ReflogEvent[] {
  if (!lastSha) return all
  const idx = all.findIndex(e => e.sha === lastSha)
  // If the marker was pruned (git gc / reflog expire), count nothing rather
  // than re-processing the whole reflog and double-counting mischief.
  return idx >= 0 ? all.slice(0, idx) : []
}

export async function syncPet(cwd: string, opts: CmdOpts = {}): Promise<SyncResult> {
  const file = stateFileFrom(opts)
  const root = await toplevel(cwd)
  if (!root || !(await isGitRepo(root))) {
    throw new Error('not a git repository — cd into a git repo first (or use `forkling reset`)')
  }
  // The whole read-modify-write (including the git reads, so a second process
  // sees the updated lastSeenSha) runs under a lock: post-commit hooks and
  // manual runs must never lose each other's updates.
  return withLock(lockPathFor(file), async () => {
    let state = await loadState(file)
    let hatched = false
    if (!state) {
      state = { ...defaultState(root, Date.now()), lastSeenSha: await headSha(root) }
      hatched = true
    }
    const now = Date.now()
    const head = await headSha(root)
    const commits = head ? await commitsSince(root, state.lastSeenSha) : []
    const allEvents = head ? await reflogEvents(root) : []
    const freshEvents = hatched ? [] : freshReflogEvents(allEvents, state.lastSeenReflogSha)
    const commitDelta = commitsToDelta(commits)
    const mischiefDelta = mischiefEventsToDelta(freshEvents)
    const delta = mergeDelta(commitDelta, mischiefDelta)
    const decayed = decayStats(state.stats, now - state.lastSyncAt)
    const stats = applyDelta(decayed, delta)
    const xp = state.xp + delta.xp
    const stage = stageForXp(xp)
    const form = stage === 'adult' ? adultFormFor(stats) : 'none'
    let next: PetState = update(state, {
      stats,
      xp,
      stage,
      form,
      lastSeenSha: head,
      lastSeenReflogSha: allEvents[0]?.sha ?? null,
      lastSyncAt: now
    })
    const newIds = checkAchievements(next, {
      commitCount: commits.length,
      nightOwl: commits.some(c => localHour(c.timestamp) < 5)
    })
    if (newIds.length > 0) {
      next = update(next, { achievements: [...next.achievements, ...newIds] })
    }
    await saveState(file, next)
    const events: string[] = []
    if (hatched) events.push('🥚 A forkling egg hatched in this repo!')
    if (state.repoPath !== root) events.push(`⚠️  this repo (${root}) differs from the hatch repo (${state.repoPath})`)
    if (commits.length > 0) events.push(`🧾 absorbed ${commits.length} new commit(s) (+${delta.xp} xp)`)
    if (mischiefDelta.mischief > 0) events.push(`😈 mischief detected (+${mischiefDelta.mischief} mischief)`)
    if (next.stage !== state.stage) events.push(`✨ evolved: ${state.stage} → ${next.stage}!`)
    for (const id of newIds) {
      events.push(`🏆 achievement unlocked: ${achievementById(id)?.name ?? id}`)
    }
    return { state: next, events, hatched }
  })
}

export async function runSync(cwd: string, opts: CmdOpts = {}): Promise<void> {
  const { events } = await syncPet(cwd, opts)
  if (opts.quiet) return
  if (events.length === 0) logger.info('✨ up to date — nothing new')
  printEvents(events, opts.quiet)
}
