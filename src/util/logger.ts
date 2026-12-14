import { sanitizeForTerminal } from './sanitize.js'

export const logger = {
  info: (message: string): void => {
    process.stdout.write(`${sanitizeForTerminal(message)}\n`)
  },
  error: (message: string): void => {
    process.stderr.write(`forkling: ${sanitizeForTerminal(message)}\n`)
  }
}
