import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

export interface TestRepo {
  dir: string
  git: (args: string[], env?: NodeJS.ProcessEnv) => Promise<string>
  cleanup: () => Promise<void>
}

export async function makeRepo(opts: { initialCommit?: boolean } = {}): Promise<TestRepo> {
  const dir = await mkdtemp(join(tmpdir(), 'forkling-repo-'))
  const git = async (args: string[], env?: NodeJS.ProcessEnv): Promise<string> =>
    (await run('git', args, { cwd: dir, env: env ?? process.env })).stdout
  await git(['init', '-b', 'main'])
  await git(['config', 'user.email', 'test@forkling.dev'])
  await git(['config', 'user.name', 'Test'])
  const repo: TestRepo = { dir, git, cleanup: () => rm(dir, { recursive: true, force: true }) }
  if (opts.initialCommit !== false) {
    await commitFile(repo, 'chore: init')
  }
  return repo
}

export async function commitFile(repo: TestRepo, subject: string, body = '', env?: NodeJS.ProcessEnv): Promise<void> {
  const name = `file-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`
  await writeFile(join(repo.dir, name), `content ${name}\n`, 'utf8')
  await repo.git(['add', name], env)
  const args = ['commit', '-m', subject]
  if (body) args.push('-m', body)
  await repo.git(args, env)
}
