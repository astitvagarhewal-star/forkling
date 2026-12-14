import blessed from 'blessed'
import { moodOf } from '../core/pet.js'
import type { PetState, Stats } from '../core/schema.js'
import { getPetArt, statBar } from './ascii.js'

function statLines(stats: Stats): string {
  return (Object.keys(stats) as Array<keyof Stats>).map(k => statBar(k, stats[k])).join('\n')
}

export function renderDashboard(state: PetState, events: string[]): void {
  const screen = blessed.screen({ smartCSR: true, title: 'forkling', fullUnicode: true })
  const form = state.form !== 'none' ? ` (${state.form})` : ''
  const petBox = blessed.box({
    top: 0,
    left: 0,
    width: '42%',
    height: '55%',
    label: ` forkling · ${state.stage}${form} · xp ${state.xp} `,
    border: { type: 'line' },
    tags: true,
    content: getPetArt(state.stage, moodOf(state.stats), state.form)
  })
  const statsBox = blessed.box({
    top: '55%',
    left: 0,
    width: '42%',
    height: '45%',
    label: ' stats ',
    border: { type: 'line' },
    tags: true,
    content: statLines(state.stats)
  })
  const logBox = blessed.box({
    top: 0,
    left: '42%',
    width: '58%',
    height: '100%',
    label: ' activity ',
    border: { type: 'line' },
    tags: true,
    scrollable: true,
    alwaysScroll: true,
    content: events.length > 0 ? events.join('\n') : 'Nothing yet — make a commit!'
  })
  screen.append(petBox)
  screen.append(statsBox)
  screen.append(logBox)
  screen.key(['escape', 'q', 'C-c'], () => {
    screen.destroy()
    process.exit(0)
  })
  screen.on('resize', () => {
    screen.render()
  })
  screen.render()
}
