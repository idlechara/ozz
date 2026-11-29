# Design research

These are the research notes written while designing ozz (v0.1 → v0.3). They explain *why* the journal works the way it does:
complementary learning systems → entries + topics, storage vs. retrieval strength → demote-don't-delete, the rational
analysis of memory → the priority score, belief revision → evidence-backed beliefs and the compass, and a 2026 survey of agent memory.

They are working notes, not a paper. "Proposed" designs were decided afterwards; the README describes what shipped.
Ids such as C1–C7 (compass principles), B1… (beliefs) and P1–P7 (v0.3 proposals) refer to the design process at the time.

| Note | Topic |
|---|---|
| [01-learning-and-memory.md](01-learning-and-memory.md) | Learning and memory science applied to the journal; why there are three layers |
| [02-belief-revision-and-priority.md](02-belief-revision-and-priority.md) | Spacing and decay, belief revision, challenge, rational priority |
| [03-agent-memory-survey.md](03-agent-memory-survey.md) | What the 2026 LLM-agent-memory survey changes |

## Bibliography

Links only; the papers themselves aren't redistributed here.

- Du (2026) Memory for Autonomous LLM Agents, arXiv 2603.07670: <https://arxiv.org/abs/2603.07670> (used in 02 §F)
- Park et al. (2023) Generative Agents, UIST '23: <https://arxiv.org/abs/2304.03442> (used in 01 §6)
- Packer et al. (2023) MemGPT: <https://arxiv.org/abs/2310.08560> (used in 01 §6)
- Murre & Dros (2015) PLOS ONE 10(7):e0120644: <https://doi.org/10.1371/journal.pone.0120644> (used in 02 §A)
- Gershman, Monfils, Norman & Niv (2017) eLife 6:e23763: <https://elifesciences.org/articles/23763> (used in 02 §C)
- van de Ven, Siegelmann & Tolias (2020) Nat. Commun. 11:4069: <https://doi.org/10.1038/s41467-020-17866-2> (used in 02 §F)
- Du (2026), arXiv HTML version (read in full, pass 3): <https://arxiv.org/html/2603.07670> (used in 03)
- Shinn et al. (2023) Reflexion: <https://arxiv.org/abs/2303.11366> (used in 03 (to read))
- Sumers et al. (2023/24) Cognitive Architectures for Language Agents (CoALA): <https://arxiv.org/abs/2309.02427> (used in 03 (to read))
- Zhong et al. (2023/24) MemoryBank (Ebbinghaus decay), AAAI 2024: <https://arxiv.org/abs/2305.10250> (used in 03 (to read))
- Zhao et al. (2023/24) ExpeL: experiential learners: <https://arxiv.org/abs/2308.10144> (used in 03 (to read))
- Hu, Wang & McAuley (2025) MemoryAgentBench (selective forgetting): <https://arxiv.org/abs/2507.05257> (used in 03 (to read))
- He et al. (2026) MemoryArena: <https://arxiv.org/abs/2602.16313> (used in 03 (to read))
- McClelland, McNaughton & O'Reilly (1995) Psych. Rev. 102(3): <https://stanford.edu/~jlmcc/papers/McCMcNaughtonOReilly95.pdf> (used in 01 §1)
- Anderson & Schooler (1991) Psych. Sci. 2(6): <https://dyurovsky.github.io/learning-humans-machines/class/13-class/papers/anderson1991.pdf> (used in 01 §3, 02 §A)
- Bjork & Bjork (2020) JARMAC (disuse theory reflection): <https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2021/01/RABjorkELBjorkJARMAC2020ForPostingSingleSpaced.pdf> (used in 01 §3)
- Roediger & Karpicke (2006) Psych. Sci. 17(3): <https://psychology.ecu.edu/wp-content/pv-uploads/sites/216/2019/03/Roediger-Karpicke-2006.pdf> (used in 01 §5)
- Cepeda et al. (2006) Psych. Bull. 132(3): <https://www.evullab.org/pdf/CepedaPashlerVulWixtedRohrer-PB-2006.pdf> (used in 02 §A)
- Nickerson (1998) Rev. Gen. Psychol. 2(2): <https://pages.ucsd.edu/~cmckenzie/nickersonConfirmationBias.pdf> (used in 02 §E)
- Rosenblum & Ousterhout (1992) ACM TOCS 10(1): <https://www.cs.princeton.edu/courses/archive/fall15/cos518/papers/lfs.pdf> (used in 01 §6)
- Stanford Encyclopedia of Philosophy: Reflective Equilibrium: <https://plato.stanford.edu/entries/reflective-equilibrium/> (used in 02 §D)
- Stanford Encyclopedia of Philosophy: Logic of Belief Revision: <https://plato.stanford.edu/entries/logic-belief-revision/> (used in 02 §D)
- Gopnik (2020) Phil. Trans. R. Soc. B 375:20190502: <https://pmc.ncbi.nlm.nih.gov/articles/PMC7293160> (used in 02 §B)
- Stahl & Feigenson (2015) Science 348:91-94: <https://pmc.ncbi.nlm.nih.gov/articles/PMC5861377> (used in 01 §4)
- Diekelmann & Born (2010) Nat. Rev. Neurosci. 11:114-126: <https://www.doi.org/10.1038/NRN2762> (used in 01 §2)
- Huber, Belief Revision I: The AGM Theory: <https://huber.artsci.utoronto.ca/wp-content/uploads/2013/07/Belief-Revision-I-The-AGM-Theory.pdf> (used in 02 §D)
- Tse et al. (2007) Science 316:76-82: <https://pubmed.ncbi.nlm.nih.gov/17412951/> (used in 01 §2)
- Nader, Schafe & LeDoux (2000) Nature 406:722-726: <https://pubmed.ncbi.nlm.nih.gov/10963596/> (used in 01 §2)
- Saffran, Aslin & Newport (1996) Science 274:1926-1928: <https://pubmed.ncbi.nlm.nih.gov/8943209/> (used in 01 §4)
- Teyler & DiScenna (1986) Behav. Neurosci. 100:147-152: <https://pmc.ncbi.nlm.nih.gov/articles/PMC7486247> (used in 01 §1)
- Tulving & Thomson (1973) Psych. Rev. 80(5): <https://link.springer.com/article/10.3758/BF03198232> (used in 01 §5)
- Richards & Frankland (2017) Neuron 94:1071-1084: <https://doi.org/10.1016/j.neuron.2017.04.037> (used in 01 §3)
- Anderson & Hulbert (2021) Annu. Rev. Psychol. 72: <https://www.repository.cam.ac.uk/handle/1810/325361> (used in 01 §3)
- Sperber et al. (2010) Mind & Language 25(4): <https://www.dan.sperber.fr/?p=833> (used in 02 §E)
- Porter & Schumann (2018) Self and Identity 17: <https://bibbase.org/network/publication/porter-schumann-intellectualhumilityandopennesstotheopposingview-2018> (used in 02 §E)
- Alchourrón, Gärdenfors & Makinson (1985) J. Symb. Logic (used in 02 §D) (covered by the SEP page above)
- Pavlik & Anderson (2005) Cogn. Sci. 29: <https://doi.org/10.1207/s15516709cog0000_14> (used in 03 §4)
