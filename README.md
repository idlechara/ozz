# ozz

<p align="center"><img src="docs/ozz.jpg" alt="Ozz, a gray tabby, looking at the camera" width="420"></p>

*Named after Ozz, a chatty gray tabby who never forgets where the food is.*

**ozz gives Claude Code a memory that survives between sessions.** It's a project journal of plain Markdown files kept in your
repo. Claude writes to it as it works, reads it when a session starts, and consolidates it into beliefs that it re-checks over time.
There's no database, no embeddings and no server, and git versions everything.

Without it, every new session (and every session cut off by a quota limit, compaction or a machine change) starts from zero,
and you explain the project again.

## Install

Requires Node 18+ and Claude Code. From your project's root:

```sh
npx github:idlechara/ozz . --consolidation inline
```

Run it again any time to upgrade. It's idempotent and never overwrites your journal data.

| Option | Meaning |
|---|---|
| `--consolidation inline` | Claude runs `/consolidate` in your session, where you can see and steer it. **Start here.** |
| `--consolidation background` | When a session ends, a headless Claude session consolidates. ⚠ It **uses your quota unattended**, within the limits in `.claude/journal/config.json` (pending count, 5-hour quota %, max spend). |
| `--autocommit yes\|no` | Commit `journal/` automatically from hooks (default `yes`). Only `journal/`, and it never pushes. |
| `--statusline` | Also install a status line that shows quota left and monthly usage (only if you have none). |

Then start a new Claude Code session in the project. Commit the installed files: anyone who clones the repo gets a working journal
with nothing else to install.

## What it installs

```
CLAUDE.md                     + a managed block (between journal:start/end markers) with the journaling rules
.claude/settings.json         + hooks: SessionStart (load index), PostToolUse (access log), Stop/SessionEnd (auto-commit, consolidation)
.claude/journal/              the kit: journal.js CLI, hooks, tests, config.json
.claude/skills/consolidate/   the /consolidate skill
journal/
  INDEX.md                    ranked breadcrumbs + "Active threads" (loaded at session start)
  COMPASS.md                  principles that govern how beliefs may change (only you edit it)
  README.md                   the journal format and revision rules
  entries/                    immutable episodes, one file each
  topics/                     consolidated beliefs, each with evidence for and against
```

## How it works

There are three layers, modeled loosely on how people learn:

1. **Entries:** while working, Claude writes short episodes (what happened, why, and the alternatives it rejected) with a type,
   an importance level and tags. They are never edited. Corrections are new entries.
2. **Topics:** consolidation replays new entries into beliefs. Each belief cites evidence. A belief changes only when stronger
   evidence arrives, and the change is recorded as a supersession, never a silent edit. Each pass also spends a small budget
   re-challenging old beliefs.
3. **Index:** a ranked list of breadcrumbs (importance, recency, access, surprise). Low-priority items are demoted to an archive,
   never deleted, and a breadcrumb always leads back to them.

Useful commands (Claude runs these itself; you rarely need to):

```sh
node .claude/journal/journal.js new <slug> --type work --importance 4 --tags a,b --body - < entry.md
node .claude/journal/journal.js index      # re-rank INDEX.md
node .claude/journal/journal.js last       # newest entries
node .claude/journal/journal.js check      # validate before committing
node --test .claude/journal/test/          # kit tests
```

## Why it works this way

The design comes from research on human memory, belief revision and LLM-agent memory. The research notes and a linked bibliography are in [docs/design/](docs/design/).

## Status

ozz is young (v0.5) and tested on Linux. Known gaps:
- Session ids come from the process tree and are only implemented for Linux. On macOS and Windows, entries record `session: unknown`.
- The optional status line caches monthly totals in `~/.claude/cache/`.

## License

MIT
