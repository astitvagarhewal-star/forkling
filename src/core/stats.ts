import type { Commit, ReflogEvent } from './git.js'
import { STATS_MAX, type Stats } from './schema.js'

export interface StatDelta {
  energy: number
  happiness: number
  discipline: number
  creativity: number
  mischief: number
  xp: number
}

export const ZERO_DELTA: StatDelta = {
  energy: 0,
  happiness: 0,
  discipline: 0,
  creativity: 0,
  mischief: 0,
  xp: 0
}

interface SubjectRule {
  pattern: RegExp
  delta: Partial<StatDelta>
}

const SUBJECT_RULES: SubjectRule[] = [
  { pattern: /^revert\b/i, delta: { mischief: 6, xp: 1 } },
  { pattern: /^feat(\(.+\))?!?:\s*/i, delta: { creativity: 4, xp: 3 } },
  { pattern: /^fix(\(.+\))?!?:\s*/i, delta: { discipline: 4, xp: 3 } },
  { pattern: /^perf(\(.+\))?!?:\s*/i, delta: { discipline: 2, creativity: 2, xp: 3 } },
  { pattern: /^refactor(\(.+\))?!?:\s*/i, delta: { creativity: 3, discipline: 1, xp: 2 } },
  { pattern: /^tests?(\(.+\))?!?:\s*/i, delta: { discipline: 3, xp: 2 } },
  { pattern: /^docs?(\(.+\))?!?:\s*/i, delta: { discipline: 2, xp: 1 } },
  { pattern: /^style(\(.+\))?!?:\s*/i, delta: { creativity: 1, xp: 1 } },
  { pattern: /^chore(\(.+\))?!?:\s*/i, delta: { energy: 1, xp: 1 } },
  { pattern: /^[a-z]+(\(.+\))?!?:\s*\S/i, delta: { xp: 1 } }
]

const MISCHIEF_PATTERN = /amend|reset: moving|rebase|force-push|cherry-pick/i
const LATE_NIGHT_END_HOUR = 5
const LONG_BODY_LENGTH = 120
const MULTI_DAY_BONUS = 2

export function localHour(timestampSec: number): number {
  return new Date(timestampSec * 1000).getHours()
}

export function hasEmoji(text: string): boolean {
  return /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u.test(text)
}

export function commitDelta(commit: Commit): StatDelta {
  const rule = SUBJECT_RULES.find(r => r.pattern.test(commit.subject))
  const base = rule?.delta ?? {}
  const bodyBonus = commit.body.trim().length >= LONG_BODY_LENGTH ? 2 : 0
  const emojiBonus = hasEmoji(commit.subject) ? 1 : 0
  const lateNight = localHour(commit.timestamp) < LATE_NIGHT_END_HOUR ? 3 : 0
  return {
    energy: base.energy ?? 0,
    happiness: emojiBonus,
    discipline: base.discipline ?? 0,
    creativity: (base.creativity ?? 0) + bodyBonus + emojiBonus,
    mischief: (base.mischief ?? 0) + lateNight,
    xp: base.xp ?? 0
  }
}

function distinctLocalDays(commits: Commit[]): number {
  const days = new Set(
    commits.map(c => {
      const d = new Date(c.timestamp * 1000)
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    })
  )
  return days.size
}

export function commitsToDelta(commits: Commit[]): StatDelta {
  const summed = commits.map(commitDelta).reduce(mergeDelta, { ...ZERO_DELTA })
  const bonus = distinctLocalDays(commits) >= 2 ? MULTI_DAY_BONUS : 0
  return { ...summed, discipline: summed.discipline + bonus }
}

export function mergeDelta(a: StatDelta, b: StatDelta): StatDelta {
  return {
    energy: a.energy + b.energy,
    happiness: a.happiness + b.happiness,
    discipline: a.discipline + b.discipline,
    creativity: a.creativity + b.creativity,
    mischief: a.mischief + b.mischief,
    xp: a.xp + b.xp
  }
}

export function mischiefEventsToDelta(events: ReflogEvent[]): StatDelta {
  const bad = events.filter(e => MISCHIEF_PATTERN.test(e.message))
  return { ...ZERO_DELTA, mischief: bad.length * 4, xp: bad.length }
}

function clampStat(n: number): number {
  return Math.max(0, Math.min(STATS_MAX, Math.round(n)))
}

export function applyDelta(stats: Stats, delta: StatDelta): Stats {
  return {
    energy: clampStat(stats.energy + delta.energy),
    happiness: clampStat(stats.happiness + delta.happiness),
    discipline: clampStat(stats.discipline + delta.discipline),
    creativity: clampStat(stats.creativity + delta.creativity),
    mischief: clampStat(stats.mischief + delta.mischief)
  }
}
