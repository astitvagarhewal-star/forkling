import { STATS_MAX, type Form, type Mood, type Stage } from '../core/schema.js'

const EYES: Record<Mood, string> = {
  ecstatic: '>_<',
  happy: '^_^',
  neutral: 'o_o',
  grumpy: '-_-'
}

const BODIES: Record<Stage, string[]> = {
  egg: ['   .-"""-.', '  /       \\', ' |  {eyes}  |', '  \\       /', "   '-...-'"],
  sprout: ['     \\|/', '   --{eyes}--', '    /| |\\', '     | |', '    _| |_'],
  critter: ['   /\\_/\\', '  ( {eyes} )', '  /|   |\\', ' (_|   |_)', '   |___|'],
  adult: [
    '     ____',
    '    /    \\__',
    '   | {eyes}  |',
    '   |  __   |',
    '  /| |  | |\\',
    ' | | |__| |',
    ' | |______|',
    '   \\______/'
  ]
}

const FORM_HATS: Record<Form, string[]> = {
  none: [],
  scholar: ['   _______', '  /_______\\'],
  jester: ['   *  *  *', '  /|     |\\'],
  gremlin: ['   \\/   \\/', '  /_______\\'],
  guardian: ['   _______', '  |=======|']
}

export function getPetArt(stage: Stage, mood: Mood, form: Form): string {
  const hat = stage === 'adult' ? FORM_HATS[form] : []
  const body = BODIES[stage].map(line => line.replace('{eyes}', EYES[mood]))
  return [...hat, ...body].join('\n')
}

export function statBar(label: string, value: number, max: number = STATS_MAX, width = 20): string {
  const clamped = Math.max(0, Math.min(max, value))
  const filled = Math.round((clamped / max) * width)
  return `${label.padEnd(11)} [${'#'.repeat(filled)}${'-'.repeat(width - filled)}] ${Math.round(clamped)}`
}
