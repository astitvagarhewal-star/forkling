# forkling

![forkling banner](assets/forkling-cover.jpg)

> A terminal pet that hatches in your git repo and evolves from your commit habits.

Run `forkling` inside any git repository and a little ASCII creature hatches. Every
commit you make feeds it: `feat:` builds **creativity**, `fix:` builds **discipline**,
late-night commits and `git commit --amend` raise **mischief**, and enough XP evolves
it from an egg into... something that reflects how you actually write code.

```
🥚 A forkling egg hatched in this repo!
   .-"""-.
  /       \
 |  ^_^  |
  \       /
   '-...-'
stage: egg · xp: 3 · mood: happy
energy      [############--------] 60
happiness   [############--------] 60
discipline  [####----------------] 20
creativity  [#####---------------] 26
mischief    [##------------------] 10
```

## Showcase

![forkling showcase demo](assets/forkling-showcase.gif)

▶ [Watch the full 20 s showcase (MP4)](assets/forkling-showcase.mp4) — hatch → commits feed it → evolution → care.

## Install

```sh
npm install -g forkling
```

Requires Node.js ≥ 20 and git. Works fully offline — no account, no network.

## Quick start

```sh
cd your-favourite-repo
forkling            # hatch + open the TUI dashboard (q to quit)
forkling status     # plain-text status
forkling hook install   # optional: auto-sync on every commit via post-commit hook
```

## Commands

| Command | What it does |
| --- | --- |
| `forkling` | Hatch (first run) and open the dashboard TUI |
| `forkling status` | ASCII pet + stat bars + achievements |
| `forkling sync` | Absorb new commits since last sync (runs automatically on every command) |
| `forkling feed` | +8 energy, +4 happiness |
| `forkling play` | +8 happiness, −6 energy, −2 mischief |
| `forkling evolve` | Show XP progress to the next stage |
| `forkling share` | Print a shareable ASCII card |
| `forkling hook install` | Install a `post-commit` hook so your pet updates instantly |
| `forkling reset --yes` | Delete your forkling forever |
| `--quiet` | Suppress sync chatter on any command |

## How it works

State lives in `$XDG_CONFIG_HOME/forkling/state.json` (or `~/.config/forkling/state.json`),
validated with zod and written atomically.

Every sync, forkling diffs `git log` since the last seen commit and reads the reflog:

| Signal | Effect |
| --- | --- |
| `feat:` / `refactor:` / `style:` | +creativity, +xp |
| `fix:` / `test:` / `docs:` | +discipline, +xp |
| `perf:` | +discipline, +creativity |
| long commit body (≥120 chars) | +2 creativity |
| emoji in subject | +1 creativity, +1 happiness |
| commits on ≥2 different days | +2 discipline |
| commit between 00:00–05:00 | +3 mischief |
| `revert` commit | +6 mischief |
| `amend` / `reset` / `rebase` in reflog | +4 mischief each |
| time passed | energy −2/h, happiness −1/h |

**Stages:** egg (0 xp) → sprout (20) → critter (60) → adult (150).
At adulthood your forkling takes a **form** based on its dominant stat:
`guardian` (discipline), `jester` (creativity), `gremlin` (mischief), or
`scholar` (none of them stand out).

Achievements unlock along the way: First Steps, Night Owl, Gremlin Mode, Scholar,
Well Fed, Playful, Centurion, All Grown Up...

## Development

```sh
npm install
npm test            # vitest, 58 tests
npm run coverage    # v8 coverage with 80% thresholds
npm run build       # tsc → dist/
npm pack --dry-run  # verify the published tarball
```

Layout: `src/core/` (pure, unit-tested logic: git parsing, stats, evolution, state),
`src/commands/` (one thin command per file), `src/render/` (ASCII art + blessed TUI),
`src/cli.ts` (commander entry). Tests in `tests/` mirror the source and spin up real
temporary git repos for integration coverage.

## License

MIT
