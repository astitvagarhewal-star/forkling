# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

**forkling** — a Node.js CLI (npm package, `bin: forkling → dist/cli.js`) that simulates a terminal pet hatching in the user's git repo and evolving from their commit habits. Pure TypeScript, ESM, zero network access. State lives in `$XDG_CONFIG_HOME/forkling/state.json` (see `src/config.ts`).

## Commands

```sh
npm install          # install deps (Node >= 20 required)
npm run build        # tsc -p tsconfig.json → dist/
npm run dev          # tsc --watch
npm test             # vitest run (tests in tests/, mirror src/)
npm run test:watch   # vitest in watch mode
npm run coverage     # vitest run --coverage — v8, enforces 80% lines/statements/functions, 70% branches
npm pack --dry-run   # verify the published tarball
```

Run a single test file:

```sh
npx vitest run tests/core/stats.test.ts
npx vitest run -t "stageForXp"        # single test by name
```

Run the CLI locally against a scratch state file (no `--file` flag exists; override the config dir instead):

```sh
npm run build && XDG_CONFIG_HOME=/tmp/forkling-test node dist/cli.js status
```

## Architecture

Small, layered, mostly pure. ~1000 lines of source total.

```
src/
├── cli.ts            commander entry point; one subcommand per file in commands/
├── config.ts         XDG config dir + state file path
├── core/             PURE logic, no I/O — the unit-testable heart
│   ├── schema.ts     zod schemas + types for PetState (single source of truth)
│   ├── state.ts      defaultState / loadState / saveState (atomic tmp+rename; corrupt file → .bak rename + re-hatch)
│   ├── git.ts        git wrapper (execFile, 16MB maxBuffer) + parseLog/parseReflogLog for %x1f/%x1e-delimited formats
│   ├── stats.ts      commit subject rules → StatDelta, reflog mischief rules, clamp/merge/apply
│   ├── evolution.ts  stage thresholds (egg 0 / sprout 20 / critter 60 / adult 150) + adult form by dominant stat
│   ├── pet.ts        initial stats, stat decay over time, mood derivation
│   └── achievements.ts  achievement definitions + checkAchievements
├── commands/         one thin file per subcommand; sync.ts holds the orchestration (syncPet)
├── render/           ascii.ts (pet art + stat bars), tui.ts (blessed dashboard)
└── util/             lock.ts (file lock), logger.ts, sanitize.ts
```

**The one flow that matters** — `syncPet()` in `src/commands/sync.ts`:

1. Resolve repo root (`git rev-parse --show-toplevel`); reject non-repos.
2. Everything runs under a file lock (`util/lock.ts`) so post-commit hooks and manual runs never lose updates.
3. Load state (or hatch: `defaultState` with `lastSeenSha = HEAD`).
4. Diff `git log <lastSeenSha>..HEAD` and the reflog since `lastSeenReflogSha` (if the marker was pruned by gc, count nothing rather than double-count).
5. `commitsToDelta` + `mischiefEventsToDelta` → `mergeDelta` → apply time decay → clamp → new xp/stage/form → check achievements → atomic save.
6. Return human-readable `events` strings that each command prints (unless `--quiet`).

Every subcommand (`status`, `feed`, `play`, `evolve`, `share`, dashboard) calls `syncPet()` first, so the pet is always up to date.

## Conventions worth knowing

- **ESM with explicit `.js` extensions** on all relative imports (`module: NodeNext`). Required — don't "fix" them to extensionless.
- **Strict TS** with `noUncheckedIndexedAccess` — array index access yields `T | undefined`; use `?? fallback` (see `parseLog`).
- **Zod v4** validates state on load; schema in `src/core/schema.ts` is the contract — bump `version` (currently literal `1`) if it ever changes shape.
- **Stats are 0–100 ints** (`STATS_MAX`); all stat changes go through `applyDelta`/clamp, never direct mutation. Codebase style is immutable updates (`update(state, patch)` = spread).
- **Git access only via `src/core/git.ts`** (`execFile`, never `exec`/shell strings — commit subjects are untrusted input; output parsing is delimiter-based to survive newlines in messages).
- **State writes are atomic** (tmp file + rename) and guarded by the lock file.
- Tests mirror `src/` under `tests/`; `tests/helpers/git-repo.ts` (`makeRepo`, `commitFile`) spins up real temp git repos for integration tests. Coverage excludes `src/cli.ts` and `src/render/tui.ts`.
- Commit messages in *this* repo use conventional commits (`feat:`, `fix:`, …) — fittingly, forkling itself rewards that.
