import { STATS_MAX, type Mood, type Stats } from './schema.js'

const ENERGY_DECAY_PER_HOUR = 2
const HAPPINESS_DECAY_PER_HOUR = 1

export function initialStats(): Stats {
  return { energy: 60, happiness: 60, discipline: 20, creativity: 20, mischief: 10 }
}

function clampStat(n: number): number {
  return Math.max(0, Math.min(STATS_MAX, Math.round(n)))
}

export function decayStats(stats: Stats, elapsedMs: number): Stats {
  const hours = Math.max(0, elapsedMs) / 3_600_000
  return {
    ...stats,
    energy: clampStat(stats.energy - hours * ENERGY_DECAY_PER_HOUR),
    happiness: clampStat(stats.happiness - hours * HAPPINESS_DECAY_PER_HOUR)
  }
}

export function moodOf(stats: Stats): Mood {
  if (stats.happiness >= 90 && stats.energy >= 80) return 'ecstatic'
  if (stats.happiness < 30 || stats.energy < 20) return 'grumpy'
  if (stats.happiness >= 60 && stats.energy >= 40) return 'happy'
  return 'neutral'
}
