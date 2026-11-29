---
name: consolidate
description: Consolidate the project journal - replay new entries into topics, apply the belief-revision protocol, spend the challenge budget, re-rank the index. Use when the user types /consolidate or asks to consolidate, synthesize or tidy the journal.
---

# Consolidate the journal

The offline phase (like sleep consolidation): turn recent episodes into schema knowledge. Follow `journal/COMPASS.md` throughout.

1. Run `node .claude/journal/journal.js consolidate` and work through the worklist it prints.
2. **Replay (§1):** read each unassimilated entry *together with* the topic(s) it touches (interleaved replay, so new conclusions
   don't silently overwrite old ones). For each, follow the **revision protocol**:
   1. *Contextualize:* is this the same cause/context as an existing belief, or a new one? (latent cause, Gershman 2017)
   2. Same → **assimilate**: update that belief's evidence/status. New → **accommodate**: add a context-qualified belief or a new topic, keeping the old belief within its context.
   3. *Minimal change:* touch the fewest beliefs. On conflict, give up the least entrenched first (hypothesis < belief < verified < compass).
   4. *Look for disconfirming evidence* and record it under `against:`. Check source types (code/test > user > external > inference). Past entries are testimony (C7).
   5. If a belief change would break a compass principle, **do not apply it**. Write a `question` entry proposing the compass change to the user (reflective equilibrium, C6).
   6. Moved beliefs go to *Superseded* with a reason and the entry id. Add the entry id to the topic's `sources:`.
3. **Surprises (§2):** re-check beliefs related to each surprise/correction.
4. **Patterns (§3):** a tag recurring across ≥3 entries without a topic → create a topic if it's coherent (statistical learning).
5. **Re-verify (§4):** check each due belief against code/tests/user. Bump `verified: <date> (xN+1)` or revise it.
6. **Challenge (§5):** for each picked belief, look for counter-evidence and honestly argue for the alternative. Set `challenged: <date>`. Change the belief only if the evidence warrants it.
   - **`PROBE →` items: run the probe first** (read the referenced file, run the code or test, check git). An empirical re-test beats
     re-arguing, because a false belief steers you away from the evidence that would disprove it (self-reinforcing error).
   - **`ARGUE` items** have no checkable evidence. Look for some. If none can exist, ask the user, or leave it and note the challenge.
7. **Stale (§6):** re-verify (probe), or lower `confidence` one step and note why. Stale isn't false. It just hasn't been confirmed lately.
8. **Expiry (§7):** find new evidence for the hypothesis, or move it to *Superseded* as `expired <date>: no evidence since <date>`.
   It's demoted, not deleted (C4): the breadcrumb stays.
9. Run `node .claude/journal/journal.js check` and `node .claude/journal/journal.js index`. Update *Active threads* in INDEX.md by hand
   (skip this in background mode: the human's threads are theirs).
10. Record it: `node .claude/journal/journal.js new consolidation --type consolidation --importance 3`, summarizing what changed and why.
11. Commit: in inline mode, `journal: consolidate <date>`. In background mode, don't commit (the auto-commit hook does).
