import { homedir } from 'node:os'
import { join } from 'node:path'

export const APP_NAME = 'forkling'

export function configDir(): string {
  const xdg = process.env['XDG_CONFIG_HOME']
  const base = typeof xdg === 'string' && xdg.length > 0 ? xdg : join(homedir(), '.config')
  return join(base, APP_NAME)
}

export function stateFilePath(): string {
  return join(configDir(), 'state.json')
}
