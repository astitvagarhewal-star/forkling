import { describe, expect, it } from 'vitest'
import { sanitizeForTerminal } from '../../src/util/sanitize.js'

describe('sanitizeForTerminal', () => {
  it('strips ANSI escape sequences and C0/C1 controls', () => {
    expect(sanitizeForTerminal('feat: \x1b[31mred\x1b[0m')).toBe('feat: [31mred[0m')
    expect(sanitizeForTerminal('\x1b]0;evil\x07path')).toBe(']0;evilpath')
    expect(sanitizeForTerminal('\x00\x07\x1f\x7f\x9f')).toBe('')
  })

  it('keeps newlines and tabs', () => {
    expect(sanitizeForTerminal('a\nb\tc')).toBe('a\nb\tc')
  })
})
