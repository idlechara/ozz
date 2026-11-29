# Research 01: How people learn, consolidate and forget, and what it means for the journal

> Pass 1, 2026-11-28. **How the sources were checked:** citations confirmed against PubMed, publishers or
> author pages, and findings taken from abstracts plus reputable secondary summaries. **No full texts read
> yet.** Where a claim rests only on a secondary source, it says so. Each finding is paired with a
> *design implication*, a proposal and not a decision.

## 1. Two learning systems: fast episodic, slow structured

**Complementary Learning Systems (CLS).** McClelland, McNaughton & O'Reilly (1995), *Psychological Review* 102(3):419-457.
The hippocampus learns fast, one experience at a time, without disturbing what's already known. The neocortex learns
slowly and pulls out shared structure. The hippocampus *replays* episodes so the neocortex can absorb them
**interleaved** with older knowledge, which avoids *catastrophic interference* (new learning overwriting old).
[PubMed](https://pubmed.ncbi.nlm.nih.gov/7624455/) · [PDF](https://stanford.edu/%7Ejlmcc/papers/McCMcNaughtonOReilly95.pdf)

→ **Implication:** this is the author's two-tier design, almost exactly. The full journal is the hippocampus: one-shot,
detailed, append-only. Synthesized knowledge is the neocortex. Synthesis must **re-read older related entries
together with the new ones**, not just summarize the latest. Otherwise new conclusions silently overwrite old ones.

**Hippocampal memory indexing theory.** Teyler & DiScenna (1986), *Behavioral Neuroscience* 100:147-152; updated by Teyler & Rudy (2007).
The hippocampus doesn't store the content of an experience. It stores an **index (pointer) to the cortical traces**,
and a partial cue can bring back the whole memory through that index. Recent experiments give direct support (Goode et al. 2020, *Neuron*).
[PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7486247)

→ **Implication:** the pruned index should hold *pointers plus cues*, not summaries of content. A breadcrumb line
should be just enough of a cue to decide whether to follow it.

## 2. Consolidation happens offline and is helped by schemas

**Sleep and consolidation.** Diekelmann & Born (2010), *Nature Reviews Neuroscience* 11:114-126.
Information is encoded and retrieved best while awake. Consolidation mostly happens *offline* (during sleep), and it
changes memories both in amount and in *kind* (reorganizing them, extracting the gist).
[DOI](https://www.doi.org/10.1038/NRN2762) · [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC2739268)

→ **Implication:** split the work into **encoding** (cheap journaling inline, while working) and **consolidation**
(synthesis and pruning as a separate pass: end of session, a scheduled run, or a background agent). This is
evidence for deferred decision **D1**: consolidation doesn't need to block the working session.

**Schemas make consolidation fast.** Tse et al. (2007), *Science* 316:76-82.
When a matching *schema* already exists, new associations learned in a single trial become independent of the
hippocampus (consolidated) within about a day instead of weeks.
[PubMed](https://pubmed.ncbi.nlm.nih.gov/17412951/)

→ **Implication:** keep **topic/schema files** (for example "auth flow", "build system"). A new entry that fits an existing
topic can be merged right away. One that fits nothing stays episodic until enough similar entries pile up to form a new topic.

**Reconsolidation.** Nader, Schafe & LeDoux (2000), *Nature* 406:722-726.
Bringing back a consolidated memory makes it **editable again** for a short window. Only memories that were *directly*
recalled become editable, not their associates (Dębiec et al. 2006).
[PubMed](https://pubmed.ncbi.nlm.nih.gov/10963596/) · [Dębiec 2006](https://pmc.ncbi.nlm.nih.gov/articles/PMC1413871)

→ **Implication:** the right moment to update a piece of knowledge is **when it's used**. When a session follows a
breadcrumb and finds the knowledge stale, it revises it on the spot (a new superseding entry plus an updated topic).
Revise only what was touched. Don't rewrite things just because they're nearby.

## 3. Forgetting is lost access, not lost storage, and it's rational

**The New Theory of Disuse.** Bjork & Bjork (1992).
Every memory has a **storage strength** (how well it's learned, never lost) and a **retrieval strength** (how
reachable it is right now, which decays when unused). Recalling an item whose retrieval strength is *low* boosts its
storage the most, so forgetting helps relearning.
[Bjork Lab](https://bjorklab.psych.ucla.edu/research/) · [Bjork & Bjork 2020](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2021/01/RABjorkELBjorkJARMAC2020ForPostingSingleSpaced.pdf)

→ **Implication:** this is the formal version of the author's "forgetting = needing a breadcrumb". **Storage = the
immutable entry (never deleted). Retrieval = its place in the index** (prominent → demoted → archived behind a topic → reachable only by search).
When a demoted item is pulled back in and turns out useful, **promote it strongly**.

**Rational analysis of memory.** Anderson & Schooler (1991), *Psychological Science* 2(6):396-408.
How available a memory is tracks how often, how recently, and at what spacing it was used before. Those same
statistics predict how likely an item is to be *needed* again in the environment. Memory is tuned to that need,
and this underlies ACT-R's base-level activation.
[APS](https://www.psychologicalscience.org/journals/psychological-science/j.1467-9280.1991.tb00174.x/) · [PDF](https://dyurovsky.github.io/learning-humans-machines/class/13-class/papers/anderson1991.pdf)

→ **Implication:** a **rational priority score** for what stays in the index: the estimated chance that a future
session needs it, based on how often, how recently and how spaced out its uses were. This needs an **access log** (when each entry or topic was read or used).
One candidate meaning for the author's "rationality" (D2).

**Forgetting serves decisions.** Richards & Frankland (2017), *Neuron* 94:1071-1084.
Transience (forgetting) is as important as persistence. It drops outdated details and helps generalization, so
memory-guided decisions stay good in a changing, noisy world. *(Abstract-level; full text not checked.)*
[DOI 10.1016/j.neuron.2017.04.037](https://doi.org/10.1016/j.neuron.2017.04.037)

→ **Implication:** the index should prefer **generalizations over specifics**, and specifics fade first. Stale facts about
code that has changed are actively harmful, not merely useless.

**Active forgetting.** Anderson & Hulbert (2021), *Annual Review of Psychology* 72:1-36.
The prefrontal cortex deliberately *suppresses* memories that are unwanted or outdated (memory, process and context inhibition).
*(Abstract/database level.)* [Cambridge repository](https://www.repository.cam.ac.uk/handle/1810/325361)

→ **Implication:** besides passive decay, an explicit **supersede/deprecate** action that keeps disproven beliefs out of the
index even when they're recent or used often. They stay in the journal for the record. One way to "challenge" knowledge (D2).

## 4. How babies learn: statistics and surprise

**Statistical learning.** Saffran, Aslin & Newport (1996), *Science* 274:1926-1928.
After about 2 minutes of exposure, 8-month-olds pick out word boundaries using only how often syllables follow each other.
[PubMed](https://pubmed.ncbi.nlm.nih.gov/8943209/) · [Aslin & Newport 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3758750)

→ **Implication:** recurring patterns across entries (the same file, error, kind of correction or tag showing up again and again)
are signals. Consolidation should **count repetitions** and promote a pattern into a topic or rule once it recurs.

**Surprise drives learning.** Stahl & Feigenson (2015), *Science* 348:91-94.
11-month-olds who saw an object break their expectations learned new information about *that* object better and
explored it as if testing hypotheses. Infants who saw nearly identical, expected events didn't learn it. (N = 110)
[PubMed](https://pubmed.ncbi.nlm.nih.gov/25838378/) · [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC5861377)

→ **Implication:** **prediction error raises importance.** Entries where an assumption failed (a bug from a wrong belief, a
user correction, "this didn't work as expected") get higher importance and should prompt a check of related beliefs.
Worth adding a `surprise` field or entry type.

## 5. Retrieval: cues and practice

**Encoding specificity.** Tulving & Thomson (1973), *Psychological Review* 80(5):352-373.
Recall works when the retrieval cue overlaps with how the memory was encoded. Much forgetting is a *missing cue*,
not decay. [Springer](https://link.springer.com/article/10.3758/BF03198232) *(mostly secondary summaries)*

→ **Implication:** index lines and tags should use the **words a future session will actually have in hand**: file
paths, function names, error strings, the author's own vocabulary. Without RAG, keyword match (grep) is the retrieval
cue, so cue quality matters more than the wording of the summary.

**Testing effect.** Roediger & Karpicke (2006), *Psychological Science* 17(3):249-255.
After 2 days and after a week, people who had been tested remembered more than people who restudied, although restudying won at 5 minutes.
[PubMed](https://pubmed.ncbi.nlm.nih.gov/16507066/)

→ **Implication:** knowledge that gets *used and checked* (checked against the code, confirmed by the human) should gain
strength and a `verified` date. Knowledge that's only reread shouldn't. Spaced re-verification of important topics keeps them trustworthy.

## 6. Prior art

| System | What it does | Takeaway for us |
|---|---|---|
| **Generative Agents**, Park et al. 2023 ([arXiv 2304.03442](https://arxiv.org/abs/2304.03442)) | A natural-language memory stream. Retrieval scores recency + importance + relevance. **Reflection** turns memories into higher-level insights that go back into the stream, triggered when recent importance passes a threshold *(threshold detail from a secondary source)* | A trigger for consolidation, and reflections as entries themselves. Their relevance score uses embeddings, which we replace with tags, cues and grep |
| **MemGPT**, Packer et al. 2023 ([arXiv 2310.08560](https://arxiv.org/abs/2310.08560)) | Memory tiers like an OS: the LLM pages information between its context and external storage itself, through function calls | The index is "main memory" with a budget, and entries/topics are archival. Claude decides what to page in or out |
| **Log-structured FS**, Rosenblum & Ousterhout 1992, *ACM TOCS* 10(1) ([PDF](https://www.cs.princeton.edu/courses/archive/fall15/cos518/papers/lfs.pdf)) | The log is the only structure. A **cleaner** compacts live data, and a cost-benefit policy separating hot and cold data works best | Consolidation is the cleaner. Keep hot (active threads) apart from cold (stable topics) |

## 7. Draft architecture this suggests (for discussion, not decided)

The science suggests a **third layer** between the author's two tiers:

```
            encode (inline, cheap)            consolidate (offline: end of session / background)
work ──► journal/entries/*  (episodic, immutable = storage strength, never lost)
                │   replay related entries together (CLS), count repeats (statistical learning)
                ▼
         journal/topics/*   (schemas: synthesized, editable, "verified" dates; fast merge if a topic fits (Tse))
                │   rank by rational priority: frequency, recency, spacing of use (Anderson & Schooler)
                ▼               + importance + surprise (Stahl & Feigenson) − superseded (active forgetting)
         journal/INDEX.md   (pointers plus cues within a budget = retrieval strength; demoted ≠ deleted (Bjork))
                ▲
         access log: every read/use of an entry or topic updates its retrieval strength; using it reopens it for revision (reconsolidation)
```

Open questions this raises:
- Should a topic layer be added (three tiers instead of two)? CLS and Tse argue for it.
- Where to record accesses (hook on Read of `journal/**`? Claude logging it explicitly?) and how to keep it concurrency-safe.
- Index budget: by lines or tokens? What to do when the budget is exceeded?
- Consolidation trigger: by count, by accumulated importance (Generative Agents), by time, or at session end?

## Gaps for the next research pass

- Read full texts (especially CLS, Richards & Frankland, Generative Agents' reflection, Anderson & Schooler's equations).
- ACT-R base-level activation equation and its decay parameter, for the priority score.
- Spacing effect (e.g. Cepeda et al. 2006 meta-analysis); replications of Ebbinghaus's forgetting curve.
- More on development: Bayesian or "child as scientist" learning (Gopnik), Piaget's assimilation vs accommodation (the counterpart of schema merge vs new topic), infantile amnesia.
- Catastrophic interference and continual learning in ML (how replay prevents it).
- Recent surveys of LLM agent memory (e.g. arXiv 2603.07670, "Memory for Autonomous LLM Agents"), to avoid reinventing things.
