import type { PetState } from './schema.js'

export interface AchievementDef {
  id: string
  name: string
  description: string
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-sync', name: 'First Steps', description: 'Synced your first commit' },
  { id: 'commit-10', name: 'Getting Warm', description: 'Earned 10 XP from commits' },
  { id: 'commit-100', name: 'Centurion', description: 'Earned 100 XP from commits' },
  { id: 'night-owl', name: 'Night Owl', description: 'Committed between midnight and 5am' },
  { id: 'gremlin', name: 'Gremlin Mode', description: 'Mischief reached 50+' },
  { id: 'scholar', name: 'Scholar', description: 'Discipline reached 80+' },
  { id: 'well-fed', name: 'Well Fed', description: 'Fed your forkling 10 times' },
  { id: 'playful', name: 'Playful', description: 'Played with your forkling 10 times' },
  { id: 'adult', name: 'All Grown Up', description: 'Reached the adult stage' }
]

export interface SyncContext {
  commitCount: number
  nightOwl: boolean
}

export function checkAchievements(state: PetState, ctx: SyncContext): string[] {
  const unlocked = new Set(state.achievements)
  const earned: string[] = []
  const add = (id: string): void => {
    if (!unlocked.has(id)) earned.push(id)
  }
  if (ctx.commitCount > 0) add('first-sync')
  if (state.xp >= 10) add('commit-10')
  if (state.xp >= 100) add('commit-100')
  if (ctx.nightOwl) add('night-owl')
  if (state.stats.mischief >= 50) add('gremlin')
  if (state.stats.discipline >= 80) add('scholar')
  if (state.feedCount >= 10) add('well-fed')
  if (state.playCount >= 10) add('playful')
  if (state.stage === 'adult') add('adult')
  return earned
}

export function achievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find(a => a.id === id)
}
