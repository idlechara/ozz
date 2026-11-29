# Research 02: Belief revision, challenge, and a rational priority score

> Pass 2, 2026-11-28. Same method as pass 1: citations confirmed, findings taken from abstracts and reputable summaries,
> **no full texts read**. Focus: (a) the math for "rational" priority (what stays reachable), (b) how beliefs should
> change: challenge, mediation, the compass. Builds on `01-learning-and-memory.md`.

## A. Rational priority: what stays reachable

**ACT-R base-level activation** (Anderson & Lebiere; grounded in Anderson & Schooler 1991):
`B = ln( Σ_j t_j^(-d) )`, summed over every past use j of an item (created, retrieved, reinforced), where t_j is the
time since that use. **d = 0.5** is the conventional default. Caveat: the commonly used *approximation* of this formula has a decay
parameter that can't be pinned down from data (Comput. Brain & Behav. 2018), so use the exact sum.
[CB&B 2018](https://rd.springer.com/content/pdf/10.1007%2Fs42113-018-0015-3.pdf) · [ACT-R tutorial summary](https://huxianyin.github.io/blog/2020/11/09/tutorialUnit4)

→ **Implication:** this is a ready-made, well-tested formula for **retrieval strength** (Bjork). Log every
access to an entry or topic, compute `B` exactly (there are few accesses per item, so it's cheap), and rank the index by
`B + importance + surprise bonus` (weights to be tuned). Superseded items are excluded.

> **Correction (2026-11-28, found by test):** I originally wrote here that "an item reached rarely but at spaced intervals
> outranks one read in a single burst". **That's false for plain base-level activation.** With a fixed decay `d`, a
> burst of equally many uses always scores ≥ the spaced uses, at every delay
> (`.claude/journal/test/journal.test.js`, "FINDING" test). Capturing the spacing effect requires decay that depends on
> activation at the moment of each use (Pavlik & Anderson 2005, ACT-R spacing model). Plain base-level still captures
> frequency and recency, which is what ranking needs. Spacing matters for *re-verification scheduling* (Cepeda, below), handled separately.

**Spacing.** Cepeda et al. (2006), *Psychological Bulletin* 132(3):354-380, a meta-analysis of 839 assessments.
Spaced practice beats massed practice, and **the best spacing grows with how long the memory must last**.
[PubMed](https://pubmed.ncbi.nlm.nih.gov/16719566/)

→ **Implication:** re-verifying important beliefs should happen at *widening* intervals (on a schedule, not every session).

**The forgetting curve replicated.** Murre & Dros (2015), *PLOS ONE* 10(7):e0120644.
Ebbinghaus's curve replicates: forgetting is fast early and slower later, *with an upward jump around 24 h* (likely sleep/consolidation).
[PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC4492928)

→ **Implication:** it's sensible to keep new entries visible for about a session or a day. After that, what stays reachable
should come from *consolidation into topics*, not from staying in the raw index.

## B. Exploring vs exploiting across a "lifetime"

**Childhood as exploration.** Gopnik (2020), *Phil. Trans. R. Soc. B* 375:20190502.
A long, protected childhood allows broad searching of hypotheses before goal-driven exploitation, like
**simulated annealing**: start hot (explore widely), then cool down. Young learners explore more than adults.
[PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC7293160)

**Adolescence.** Reviews describe it as a time of **more exploration, more uncertainty and social reorientation**
(updating beliefs from peers' information; Bayesian accounts). Jepma et al. (2020): adolescents explore more than adults, and both
explore less over time. A 2025 UCL study argues that what develops is less the learning rate than the ability to
**put prediction errors in context**. *(Reviews and lab studies; no single consensus yet.)*
[Dev. Cogn. Neurosci. 2022 review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9526184) · [Psychon. Bull. Rev. 2023](https://link.springer.com/10.3758/s13415-023-01098-0) · [UCL 2025](https://discovery.ucl.ac.uk/id/eprint/10214716/1/Neil%20et%20al%202025.pdf)

→ **Implication (the author's "rebellious adolescent"):** the journal should have **life stages**. A young project keeps many
hypotheses and low entrenchment, and challenges often. A mature project challenges less, *but never zero*: a **challenge budget**
per consolidation that cools as the project matures. The key skill is *putting surprises in context* before reacting (next section).

## C. Update the old belief or create a new one?

**Latent-cause inference.** Gershman, Monfils, Norman & Niv (2017), *eLife* 6:e23763.
Whether a surprising event *modifies an existing memory* or *creates a new one* depends on whether the learner infers
it came from **the same hidden cause or a new one**. A small surprise → update the old memory. A large or
context-shifted one → a new memory (which is also why extinguished fears can come back).
[eLife](https://elifesciences.org/articles/23763)

**Assimilation vs accommodation.** Piaget: new experiences are either *assimilated* into an existing schema or the
schema is *accommodated* (changed, or a new one formed). *Equilibration* balances the two. *(Textbook-level sources;
check the primary texts if we lean on details.)* [Overview](https://www.simplypsychology.org/piaget.html)

→ **Implication:** a concrete **decision rule** for the topic layer. When new evidence arrives:
1. *Same cause / same context* (same module, same situation) → **assimilate**: update the belief in the existing topic.
2. *New cause / new context* (different conditions, e.g. "this holds in prod but not in dev") → **accommodate**: add a
   context-qualified belief or a new topic, and **keep the old belief valid within its own context** instead of overwriting it.
This avoids a classic failure of agent memory: overwriting a belief that was right in its context.

## D. Mediated belief change: the compass

**AGM belief revision.** Alchourrón, Gärdenfors & Makinson (1985), *J. Symbolic Logic*, still the core of the field.
**Minimal change:** keep as much as possible when revising. **Epistemic entrenchment:** when beliefs conflict,
give up the *least entrenched* first. An entrenchment ordering and a well-behaved revision operator are two sides of the same thing.
[SEP: Logic of Belief Revision](https://plato.stanford.edu/archives/sum2016/entries/logic-belief-revision/) · [Huber review](https://huber.artsci.utoronto.ca/wp-content/uploads/2013/07/Belief-Revision-I-The-AGM-Theory.pdf)

→ **Implication:** our status ladder **hypothesis < belief < verified < compass** *is* an entrenchment ordering.
Revision rule: change the fewest beliefs needed and drop the least entrenched first. This gives our README table a formal basis.

**Reflective equilibrium.** Goodman (1955), Rawls (1971); per the SEP, the dominant method in moral philosophy.
Justification through **mutual adjustment between principles and considered judgments** about cases. Neither is
untouchable: a firm judgment about a case can revise a principle. Only *considered* judgments count, and ones made with
hesitation are set aside. "Wide" equilibrium also weighs alternative sets of principles.
[SEP](https://plato.stanford.edu/entries/reflective-equilibrium/)

→ **Implication:** this is how a **moral compass** works, as the author described it. The compass mediates belief change, but a
*confident, well-evidenced* conflict between a compass principle and a concrete case is legitimate grounds to
**propose** a compass change (to the author, per C6). It shouldn't be suppressed, and it shouldn't be applied unilaterally either.

## E. Guardrails on challenging

**Confirmation bias.** Nickerson (1998), *Rev. Gen. Psychol.* 2(2):175-220. People seek and interpret evidence in favour of
what they already believe, everywhere and in many forms. [PDF](https://pages.ucsd.edu/~cmckenzie/nickersonConfirmationBias.pdf)

→ **Implication:** an LLM reading its own journal is especially prone to this (it treats past entries as ground truth).
Every belief records **evidence against** as well as evidence for. A challenge must actively look for *disconfirming* evidence,
and arguing for the alternative is part of the protocol.

**Epistemic vigilance.** Sperber et al. (2010), *Mind & Language* 25(4):359-393. Humans have mechanisms that check both
*the content* and *the source's reliability*, to avoid being misinformed. [CEU](https://research.ceu.edu/en/publications/epistemic-vigilance/)

→ **Implication:** evidence carries its **source type and reliability**: `code`/`test` (checkable) > `user` (authoritative on
goals, C6) > `external source` > `claude-inference`. **Past journal entries are testimony from earlier sessions, not facts.**
Recheck them against the code when it matters. This matters even more once several agents write concurrently (R9).

**Intellectual humility.** Porter & Schumann (2018), *Self and Identity* 17:139-162. Higher intellectual humility goes with
more openness to opposing views. Lowering the motivation to defend being right increases it.
*(The construct's boundaries are debated.)* [Bibbase](https://bibbase.org/network/publication/porter-schumann-intellectualhumilityandopennesstotheopposingview-2018)

→ **Implication:** beliefs have no "owner". Claude shouldn't defend a belief because an earlier session wrote it.
Candidate compass principle (proposed at the time; see the shipped design in the README): *"Beliefs are held for their evidence, not for who wrote them."*

## F. Consolidation without catastrophic forgetting

**Brain-inspired replay.** van de Ven, Siegelmann & Tolias (2020), *Nature Communications* 11:4069.
Replaying **abstract internal representations** (not raw data) prevents catastrophic forgetting in continual learning.
[DOI](https://doi.org/10.1038/s41467-020-17866-2)

→ **Implication:** consolidation doesn't need to reread every raw entry. Replay *topic summaries plus the few entries that
touch the same subject*. That keeps consolidation cheap as the journal grows.

**LLM agent memory survey.** Du (2026), arXiv 2603.07670. Treats memory as a **write → manage → read** loop. Its open challenges include
*continual consolidation, trustworthy reflection, learned forgetting*, and it covers coding agents and filtering what gets written.
[arXiv](https://arxiv.org/abs/2603.07670)

→ **Implication:** our open problems are recognized ones in the field. **Read this survey in full next** to borrow from existing work
and avoid reinventing it.

## G. Proposed v0.2 design (proposed at the time; see the shipped design in the README)

1. **Access log.** A `PostToolUse` hook on `Read` appends a line `<ts> <session> read <path>` for paths under `journal/`
   to `journal/access/<session>.log` (one file per session, so concurrent writers can't collide). Creating or editing an entry also counts as a use.
2. **Priority.** A Node script computes `B = ln Σ t^-0.5` per entry/topic from the logs, plus importance and surprise, and
   regenerates the *Entries* section of INDEX.md within a budget. Lower-ranked items go to a generated `journal/ARCHIVE.md`
   (breadcrumbs kept, C4). The *Active threads* section stays hand-written.
3. **Beliefs v2.** Each belief gets `context:` (where it holds), evidence split into `for:`/`against:` with source types
   (`code|test|user|external|inference`), and status as its entrenchment level.
4. **Revision protocol** for a surprise or a challenge:
   contextualize (same cause or new?) → assimilate or accommodate → minimal change, least entrenched first → look for
   disconfirming evidence → check source reliability → if it conflicts with the compass, write a reflective-equilibrium proposal to the author.
5. **Consolidation pass** (manual command first; background later, per D1): replay topic + related entries, count recurring
   patterns, spend the challenge budget (cools with project age, never zero), re-verify due beliefs at widening intervals.

## Gaps → pass 3

- Read the full texts: the LLM memory survey (2603.07670), Generative Agents' reflection, Gershman et al. 2017, the AGM postulates.
- Tune the priority weights. Look at evidence on how importance and surprise combine with recency in human memory.
- Infantile amnesia, and whether "losing the early raw episodes while keeping the schemas" is a feature to imitate.
