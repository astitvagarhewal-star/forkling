import { describe, expect, it } from 'vitest'
import { getPetArt, statBar } from '../../src/render/ascii.js'

describe('getPetArt', () => {
  it('substitutes mood eyes and leaves no placeholder', () => {
    const art = getPetArt('critter', 'happy', 'none')
    expect(art).toContain('^_^')
    expect(art).not.toContain('{eyes}')
  })

  it('uses grumpy eyes when grumpy', () => {
    expect(getPetArt('egg', 'grumpy', 'none')).toContain('-_-')
  })

  it('adds a form hat for adults', () => {
    const adult = getPetArt('adult', 'neutral', 'gremlin')
    const plain = getPetArt('adult', 'neutral', 'none')
    expect(adult.split('\n').length).toBeGreaterThan(plain.split('\n').length)
    expect(adult).toContain('o_o')
  })
})

describe('statBar', () => {
  it('renders a proportional bar', () => {
    expect(statBar('energy', 50, 100, 20)).toContain('[##########----------] 50')
  })

  it('clamps values above max', () => {
    expect(statBar('energy', 150, 100, 20)).toContain('[####################] 100')
  })
})
