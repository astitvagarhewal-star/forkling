import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export interface Commit {
  sha: string
  timestamp: number // epoch seconds
  subject: string
  body: string
}

export interface ReflogEvent {
  sha: string
  timestamp: number // epoch seconds
  message: string
}

export class GitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GitError'
  }
}

function toGitError(err: unknown): GitError {
  if (err instanceof GitError) return err
  const message = err instanceof Error ? err.message : String(err)
  if (/maxBuffer/i.test(message)) {
    return new GitError('git output too large (very deep history) — nothing was changed, try again in a smaller repo')
  }
  return new GitError(message)
}

async function git(cwd: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync('git', args, { cwd, maxBuffer: 16 * 1024 * 1024 })
    return stdout
  } catch (err) {
    throw toGitError(err)
  }
}

export async function isGitRepo(cwd: string): Promise<boolean> {
  try {
    const out = await git(cwd, ['rev-parse', '--is-inside-work-tree'])
    return out.trim() === 'true'
  } catch {
    return false
  }
}

export async function toplevel(cwd: string): Promise<string | null> {
  try {
    return (await git(cwd, ['rev-parse', '--show-toplevel'])).trim() || null
  } catch {
    return null
  }
}

export async function headSha(cwd: string): Promise<string | null> {
  try {
    return (await git(cwd, ['rev-parse', 'HEAD'])).trim() || null
  } catch {
    return null
  }
}

export async function hooksDir(cwd: string): Promise<string> {
  return (await git(cwd, ['rev-parse', '--git-path', 'hooks'])).trim()
}

const LOG_FORMAT = '%H%x1f%ct%x1f%s%x1f%b%x1e'
const REFLOG_FORMAT = '%H%x1f%ct%x1f%gs%x1e'

function splitRecords(text: string): string[] {
  return text
    .split('\x1e')
    .map(record => record.replace(/^\r?\n+/, '').replace(/\r?\n+$/, ''))
    .filter(record => record.length > 0)
}

export function parseLog(text: string): Commit[] {
  return splitRecords(text).map(record => {
    const parts = record.split('\x1f')
    return {
      sha: parts[0] ?? '',
      timestamp: Number.parseInt(parts[1] ?? '0', 10) || 0,
      subject: parts[2] ?? '',
      body: parts[3] ?? ''
    }
  })
}

export function parseReflogLog(text: string): ReflogEvent[] {
  return splitRecords(text).map(record => {
    const parts = record.split('\x1f')
    return {
      sha: parts[0] ?? '',
      timestamp: Number.parseInt(parts[1] ?? '0', 10) || 0,
      message: parts[2] ?? ''
    }
  })
}

export async function commitsSince(cwd: string, sinceSha: string | null, limit = 200): Promise<Commit[]> {
  const range = sinceSha ? [`${sinceSha}..HEAD`] : []
  const out = await git(cwd, ['log', `--format=${LOG_FORMAT}`, ...range, '-n', String(limit)])
  return parseLog(out)
}

export async function reflogEvents(cwd: string, limit = 100): Promise<ReflogEvent[]> {
  const out = await git(cwd, ['log', '-g', `--format=${REFLOG_FORMAT}`, 'HEAD', '-n', String(limit)])
  return parseReflogLog(out)
}
