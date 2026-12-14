import { chmod, readFile, rename, writeFile } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'
import { hooksDir } from '../core/git.js'

const HOOK_MARKER = 'sync --quiet'

function selfBin(): string {
  try {
    const arg = process.argv[1]
    if (arg) return realpathSync(arg)
  } catch {
    // fall through to PATH lookup
  }
  return 'forkling'
}

export function hookLine(): string {
  const bin = selfBin()
  const target = bin === 'forkling' ? 'forkling' : `node "${bin}"`
  return `${target} ${HOOK_MARKER} >/dev/null 2>&1 || true`
}

export async function installHook(cwd: string): Promise<string> {
  const dir = await hooksDir(cwd)
  const path = join(dir, 'post-commit')
  let existing = ''
  try {
    existing = await readFile(path, 'utf8')
  } catch {
    existing = ''
  }
  if (existing.includes(HOOK_MARKER)) return `already installed at ${path}`
  const shebang = existing.startsWith('#!') ? '' : '#!/bin/sh\n'
  const body = existing.length > 0 && !existing.endsWith('\n') ? `${existing}\n` : existing
  const content = `${shebang}${body}${hookLine()}\n`
  const tmp = join(dir, `.post-commit-${process.pid}.tmp`)
  await writeFile(tmp, content, { mode: 0o755 })
  await rename(tmp, path)
  await chmod(path, 0o755)
  return `installed post-commit hook at ${path}`
}
