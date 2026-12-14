import { z } from 'zod'

export const STATS_MAX = 100

export const StatsSchema = z.object({
  energy: z.number().min(0).max(STATS_MAX),
  happiness: z.number().min(0).max(STATS_MAX),
  discipline: z.number().min(0).max(STATS_MAX),
  creativity: z.number().min(0).max(STATS_MAX),
  mischief: z.number().min(0).max(STATS_MAX)
})
export type Stats = z.infer<typeof StatsSchema>

export const StageSchema = z.enum(['egg', 'sprout', 'critter', 'adult'])
export type Stage = z.infer<typeof StageSchema>

export const FormSchema = z.enum(['none', 'scholar', 'jester', 'gremlin', 'guardian'])
export type Form = z.infer<typeof FormSchema>

export const MoodSchema = z.enum(['ecstatic', 'happy', 'neutral', 'grumpy'])
export type Mood = z.infer<typeof MoodSchema>

export const PetStateSchema = z.object({
  version: z.literal(1),
  repoPath: z.string().min(1),
  hatchedAt: z.number().int().positive(),
  lastSeenSha: z.string().nullable(),
  lastSeenReflogSha: z.string().nullable(),
  lastSyncAt: z.number().int().nonnegative(),
  xp: z.number().int().min(0),
  stage: StageSchema,
  form: FormSchema,
  stats: StatsSchema,
  achievements: z.array(z.string()),
  feedCount: z.number().int().min(0),
  playCount: z.number().int().min(0)
})
export type PetState = z.infer<typeof PetStateSchema>
