# Research 03: What the 2026 agent-memory field says, checked against our design

> Pass 3, 2026-11-28. **First full-text read:** Du (2026), "Memory for Autonomous LLM Agents: Mechanisms, Evaluation,
> and Emerging Frontiers", arXiv 2603.07670 (CC BY 4.0). Read in full from the arXiv HTML, §1-§10.
> Plus: Pavlik & Anderson (2005) at abstract level, which settles the spacing question raised by our tests. Six primary papers
> the survey cites are listed in the bibliography in this folder's README.
> Caveat: a single-author survey and a manuscript "targeting" a journal, so not yet peer reviewed. Its benchmark numbers are
> secondhand. Treat it as a map of the field, not as evidence about specific numbers.

## 1. Where we sit in the field

The survey's taxonomy has three axes: **temporal scope** (working / episodic / semantic / procedural), **substrate**
(context text / vector / structured / executable), **control** (heuristic / prompted self-control / learned).

| Axis | Our design |
|---|---|
| Scope | working = context window · **episodic = entries** · **semantic = topics** · procedural = skills (`/consolidate`), CLAUDE.md, scripts |
| Substrate | **context-resident text + structured plain files**, no vectors (C5). The survey: structured stores keep relations ("what caused what"), which vectors lose |
| Control | **heuristic** (hooks, ranking script) + **prompted self-control** (Claude follows CLAUDE.md/skills). Not learned |
| Architecture pattern | Between Pattern B (context + store) and C (tiered). The survey recommends *"start with Pattern B, instrument it thoroughly, and graduate to C only when data shows it helps"*, which is our current path |

The survey's "write → manage → read" loop matches ours: write = `journal.js new` + entry, manage = `/consolidate` + `index`,
read = the SessionStart hook + following breadcrumbs.

## 2. Validations: things the survey independently recommends that we already do

- **Summarization drift** (§4.1): repeated compression silently drops rare, high-importance facts ("never call the production
  DB directly" vanishes by the third pass). Its remedy: *keep raw records at full fidelity*. → Our immutable entries (C3) plus topics, which are synthesized but cite entries.
- **Reflection grounding** (§4.3): *"requiring the agent to cite specific episodic evidence for each reflection"*. → our `for:` field.
- **Source attribution** (§7.3): *user statement > agent inference*. → our source-type ranking (B11, C7).
- **Temporal versioning + contradiction detection + periodic consolidation** (§7.3). → supersedes/refines/corrects, `against:`, `/consolidate`.
- **Operation logs and "memory diffs"** (§7.7): *"a simple 'memory diff' … provides more diagnostic value than traditional log analysis."*
  → access logs plus git (`git diff journal/`) give us this for free. This strengthens B7 (git), whose gap was found in the first consolidation.
- **Regression tests for memory behaviour** (§7.7). → `.claude/journal/test/`.
- **Offline consolidation** (§9.1), modelled on hippocampal replay. → `/consolidate` (and D1).
- **Adversarial probing**: *"periodically challenge stored beliefs with counterexamples"* (§9.3). → challenge budget.
- **Uncertainty-aware memory** (§6.4): keep confidence levels and update them. → status/confidence per belief.

## 3. New risks and ideas for us

1. **Self-reinforcing error** (§4.3, §9.3): a false belief ("API X always fails") makes the agent avoid the very path that would produce
   counter-evidence, so the belief never gets tested. *Its severity grows with the agent's lifetime.* Our challenge budget helps, but
   it challenges by *re-arguing*, not by *re-testing*. → **Proposal:** challenges should prefer an **empirical probe** (run the
   code, re-check the file) over re-reading, whenever the belief is checkable.
2. **Confidence decay without confirmation** (§9.3): *"decay confidence over time without confirming evidence"*, plus expiry for
   unvalidated reflections. We have re-verification scheduling but no decay. → **Proposal:** `consolidate` flags beliefs whose
   last `verified:`/`challenged:` is older than N weeks as *stale*, and status `hypothesis` items older than M weeks with no new
   evidence as *expire candidates*. This fits Bjork: lower retrieval priority, never delete.
3. **Memory blindness** (§4.4): over-archiving means the agent *doesn't know a fact exists in cold storage*. Orchestration failures
   are **silent**. → Our ARCHIVE.md lists every breadcrumb (it's grep-able), but INDEX doesn't say *what kinds* of things are archived.
   **Proposal:** INDEX shows archived counts per topic/tag, so the next session knows what's there to look for.
4. **Causal parents** (§9.2): annotate at write time which earlier record caused this one, and follow those links on retrieval.
   → **Proposal:** a `caused-by: <id>` frontmatter field. We have `refs:` but it doesn't say *why*. Cheap, and useful for debugging-style recall.
5. **Write-path filtering** (§7.1): "storing every interaction verbatim is tempting and almost always wrong". → We journal at
   the granularity of *meaningful* work, not turns, so the filter is Claude's judgment (CLAUDE.md rule 2). An open question is whether
   entries are now *too* fine-grained (13 entries in one session).
6. **A hot buffer with a probation period** (§9.1): new memories stay "hot" and are promoted only after checks. → We have
   this implicitly: "last 24 h are always shown" (hot) + "unassimilated until /consolidate" (probation) + topics (promoted).
   No change needed. It's worth naming in the README.
7. **Selective forgetting is where every system fails** (§5.2, §5.5: only MemoryAgentBench tests it; most systems fail). →
   Our main differentiator (R5) is also the weakest point in the field. It deserves its own evaluation (see 4).
8. **Shared vs private memory and concurrent writes** (§6.5, §9.6): proposes ACL-style access control over natural-language records, and "merge semantics". → R9: our per-session logs are merge-friendly. INDEX is regenerated, so it needs no merge (it's rebuilt).

## 4. Settled: spacing in the ranking

**Pavlik & Anderson (2005)**, *Cognitive Science* 29. In an activation-based model of the spacing effect, *each practice
adds strength that decays as a power function, and **each presentation's decay rate depends on the activation at the moment
of that presentation***. High activation when practising (massed) → faster decay, which is what produces the spacing effect.
[KiltHub record](https://kilthub.cmu.edu/articles/journal_contribution/Practice_and_Forgetting_Effects_on_Vocabulary_Memory_An_Activation-Based_Model_of_the_Spacing_Effect/6617648) · DOI 10.1207/s15516709cog0000_14 *(full text not available, in copyright)*

→ This confirms what our test found: plain base-level (fixed d) can't reward spacing. **Decision for now: don't implement it yet.**
The exact form (`d_j = c·e^(m_{j-1}) + a`) and its fitted parameters aren't verified from the source (only from memory), and
C1 requires evidence. Ranking needs frequency and recency, which plain base-level gives. Spacing already drives *re-verification
scheduling* (Cepeda). Revisit if real use shows burst-read entries crowding the index.

## 5. Evaluation: how would we know it works?

The survey's critique (§5): recall metrics don't measure whether memory *helps the agent act*. MemoryArena: systems that are near-perfect
on recall benchmarks drop to 40-60% on interdependent multi-session tasks. Proposed four-layer stack: task effectiveness,
memory quality (precision/recall, contradiction rate, staleness), efficiency (tokens, latency, growth), governance.

→ **Proposal: our own small eval**, cheap and repeatable:
- **Cold-start test:** a fresh session gets only the SessionStart context and answers N questions about project state
  ("what's in progress?", "why X over Y?", "what failed?"), scored against the journal. This measures *handoff quality*, the core goal.
- **Efficiency:** the token size of INDEX + COMPASS loaded at start (a budget we can track over time).
- **Forgetting quality:** after superseding a belief, does a fresh session cite the *new* one and not the old one?
- **Staleness:** the count of beliefs past their re-verification date.

## 6. Proposed v0.3 changes (proposed at the time; see the shipped design in the README)

| # | Change | Grounds |
|---|---|---|
| P1 | Prefer an **empirical probe** in challenges and re-verification, when the belief is checkable | Self-reinforcing error (§4.3, §9.3); C1 |
| P2 | **Staleness and expiry flags** in `consolidate` (demote stale beliefs, flag old unconfirmed hypotheses) | Confidence decay (§9.3); Bjork |
| P3 | **Archive summary** in INDEX (counts by tag/topic), against memory blindness | §4.4 |
| P4 | A **`caused-by:`** frontmatter field | Causal retrieval (§9.2) |
| P5 | **Cold-start eval** script + start-context token budget | §5; the core goal |
| P6 | Name the "hot buffer → probation → promotion" stages in the README | §9.1 (docs only) |
| P7 | **Auto-commit journal/** (pending from the first consolidation, B7) | §7.7 memory diffs need commits |

## Sources (this pass)
- Du (2026) arXiv 2603.07670, **read in full** 
- Pavlik & Anderson (2005) Cogn. Sci. 29: abstract only, links-only in the manifest
- Archived (see the bibliography in this folder's README) (not yet read): Reflexion (2303.11366), CoALA (2309.02427), MemoryBank (2305.10250), ExpeL (2308.10144),
  MemoryAgentBench (2507.05257), MemoryArena (2602.16313)
