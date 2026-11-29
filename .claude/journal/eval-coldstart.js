#!/usr/bin/env node
// Cold-start handoff test (v0.3, P5): does a FRESH session, given only what the SessionStart hook injects, know the project state?
//   node .claude/journal/eval-coldstart.js [--mode index-only|breadcrumbs] [--budget USD]
//   index-only  : no tools at all, so it measures INDEX + COMPASS alone
//   breadcrumbs : read-only tools (Read/Grep/Glob), so it measures whether the breadcrumbs lead to the answers
// Questions + expected answers: journal/eval/questions.md (sections "## Q<n>" with "question:" and "expect:" lines).
// A second headless call grades each answer 0-2 against `expect`. Writes journal/eval/runs/<stamp>-<mode>.md.
// Uses quota. JOURNAL_CLAUDE_BIN overrides the binary (tests).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf("--" + k); return i >= 0 ? argv[i + 1] : d; };
const mode = opt("mode", "index-only");
const budget = opt("budget", "0.5");
const bin = process.env.JOURNAL_CLAUDE_BIN || "claude";
const ALL_TOOLS = "Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Agent,Task,Skill,Read,Grep,Glob";
const READ_ONLY_DENY = "Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Agent,Task,Skill";

const qfile = path.join(root, "journal", "eval", "questions.md");
const qs = fs.readFileSync(qfile, "utf8").split(/^## /m).slice(1).map((blk) => {
  const id = blk.split("\n")[0].trim();
  const q = (blk.match(/^question:\s*(.+)$/m) || [])[1];
  const e = (blk.match(/^expect:\s*(.+)$/m) || [])[1];
  return q && e ? { id, q, e } : null;
}).filter(Boolean);
if (!qs.length) { console.error("no questions in " + qfile); process.exit(2); }

function claude(prompt, deny) {
  return execFileSync(bin, ["-p", prompt, "--disallowedTools", deny, "--max-budget-usd", budget, "--output-format", "text"],
    // JOURNAL_EVAL=1: the access hook ignores eval reads (measurement must not change retrieval strength)
    { cwd: root, encoding: "utf8", env: { ...process.env, JOURNAL_BG: "1", JOURNAL_EVAL: "1", CLAUDE_PROJECT_DIR: root }, maxBuffer: 16 << 20, timeout: 600e3 });
}

// Grader output → scores. Strict JSON first; if the model emits slightly broken JSON, fall back to per-item extraction
// (a parse failure must never masquerade as a score of 0: observed live, 20261128T234159Z).
function parseScores(raw) {
  try { const a = JSON.parse(raw.slice(raw.indexOf("["), raw.lastIndexOf("]") + 1)); if (Array.isArray(a)) return { scores: a, how: "json" }; } catch {}
  const scores = [];
  for (const m of raw.matchAll(/\{[^{}]*?"id"\s*:\s*"(Q\d+)"[^{}]*?"score"\s*:\s*([012])[^{}]*?(?:"why"\s*:\s*"((?:[^"\\]|\\.)*)")?[^{}]*\}/g))
    scores.push({ id: m[1], score: Number(m[2]), why: m[3] || "" });
  return { scores, how: scores.length ? "lenient" : "failed" };
}

function report(mode, answers, graded, stamp) {
  const { scores, how } = parseScores(graded);
  const byId = new Map(scores.map((s) => [s.id, s]));
  const graded_n = qs.filter((x) => byId.has(x.id)).length;
  const total = qs.reduce((s, x) => s + (Number((byId.get(x.id) || {}).score) || 0), 0);
  const scoreTxt = how === "failed" ? "GRADER PARSE FAILED (no score)" : `${total}/${qs.length * 2}${graded_n < qs.length ? ` (${qs.length - graded_n} ungraded)` : ""}`;
  const outDir = path.join(root, "journal", "eval", "runs");
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `${stamp}-${mode}.md`);
  fs.writeFileSync(out, [
    `# Cold-start eval ${stamp} · mode ${mode} · score ${scoreTxt}`, "", `grader parse: ${how}`, "",
    "| Q | Score | Why |", "|---|---|---|",
    ...qs.map((x) => { const s = byId.get(x.id) || {}; return `| ${x.id} | ${s.score ?? "?"} | ${String(s.why || "ungraded").replace(/\|/g, "/")} |`; }),
    "", "## Answers", "", answers.trim(), "", "## Grader raw", "", "```", graded.trim(), "```", "",
  ].join("\n"));
  console.log(`score ${scoreTxt} (${mode}) → ${path.relative(root, out)}`);
  if (how === "failed") process.exitCode = 1;
}

// --rescore <run.md>: re-parse a saved run's grader output (no quota used)
if (opt("rescore")) {
  const t = fs.readFileSync(opt("rescore"), "utf8");
  const m = t.match(/^# Cold-start eval (\S+) · mode (\S+)/m);
  report(m[2], t.split("## Answers")[1].split("## Grader raw")[0], (t.match(/## Grader raw\n\n```\n([\s\S]*?)\n```/) || [, ""])[1], m[1]);
  process.exit();
}

const askPrompt = [
  "This is a cold-start memory test. Answer ONLY from what you know about this project right now",
  mode === "breadcrumbs" ? "(you may use Read/Grep/Glob to follow breadcrumbs in journal/)" : "(you have no tools; use only the context you were given at session start)",
  '. If you do not know, say "unknown". Do not guess. Answer each question in 1-3 sentences, formatted exactly as "Q<n>: <answer>".\n\n',
  qs.map((x) => `${x.id}: ${x.q}`).join("\n"),
].join(" ");
const answers = claude(askPrompt, mode === "breadcrumbs" ? READ_ONLY_DENY : ALL_TOOLS);

const gradePrompt = [
  "Grade each answer against the expected answer. Score 2 = correct and specific, 1 = partially correct or vague, 0 = wrong, missing or 'unknown'.",
  'Reply with ONLY a JSON array: [{"id":"Q1","score":2,"why":"..."}, ...]. No prose.\n\n',
  qs.map((x) => `${x.id}\nQUESTION: ${x.q}\nEXPECTED: ${x.e}`).join("\n\n"),
  "\n\nANSWERS:\n", answers,
].join("");
const graded = claude(gradePrompt, ALL_TOOLS);
report(mode, answers, graded, new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"));
