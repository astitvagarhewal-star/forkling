import type { Form, Stage, Stats } from './schema.js'

export const STAGE_XP_THRESHOLDS: Record<Stage, number> = {
  egg: 0,
  sprout: 20,
  critter: 60,
  adult: 150
}

const STAGE_ORDER: Stage[] = ['egg', 'sprout', 'critter', 'adult']

const SCHOLAR_FLOOR = 40

export function stageForXp(xp: number): Stage {
  if (xp >= STAGE_XP_THRESHOLDS.adult) return 'adult'
  if (xp >= STAGE_XP_THRESHOLDS.critter) return 'critter'
  if (xp >= STAGE_XP_THRESHOLDS.sprout) return 'sprout'
  return 'egg'
}

export function nextStage(stage: Stage): Stage | null {
  const i = STAGE_ORDER.indexOf(stage)
  if (i < 0 || i === STAGE_ORDER.length - 1) return null
  return STAGE_ORDER[i + 1] ?? null
}

export function xpForNextStage(xp: number): number | null {
  const next = nextStage(stageForXp(xp))
  return next ? STAGE_XP_THRESHOLDS[next] : null
}

export function adultFormFor(stats: Stats): Form {
  const candidates: Array<[Form, number]> = [
    ['guardian', stats.discipline],
    ['jester', stats.creativity],
    ['gremlin', stats.mischief]
  ]
  const best = candidates.reduce((a, b) => (b[1] > a[1] ? b : a))
  return best[1] < SCHOLAR_FLOOR ? 'scholar' : best[0]
}
