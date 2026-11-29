// Run: node --test .claude/journal/test/
// Black-box tests: each test builds a throwaway journal and runs the CLI / hook as subprocesses.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

// Isolate the machine-wide session registry: hooks run by these tests walk up to the *real* claude process and would
// overwrite its pid → session entry (observed: the live session briefly resolved to the fixture id "abcdef123456").
process.env.JOURNAL_RUNTIME_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "journal-rt-suite-"));

const TOOL = path.resolve(__dirname, "..", "journal.js");
const HOOK = path.resolve(__dirname, "..", "hook-access.js");

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "journal-test-"));
  fs.mkdirSync(path.join(root, "journal", "entries", "2026", "11"), { recursive: true });
  fs.mkdirSync(path.join(root, "journal", "topics"), { recursive: true });
  fs.writeFileSync(path.join(root, "journal", "INDEX.md"), "# Index\n\n## Active threads\n- HAND-WRITTEN THREAD\n");
  return root;
}
function entry(root, id, fm = {}) {
  const lines = Object.entries({ id, type: "work", importance: 3, tags: "[t]", ...fm }).map(([k, v]) => `${k}: ${v}`);
  fs.writeFileSync(path.join(root, "journal", "entries", "2026", "11", id + ".md"), `---\n${lines.join("\n")}\n---\n# Title of ${id}\n`);
}
function run(root, args, env = {}) {
  return execFileSync("node", [TOOL, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root, ...env }, encoding: "utf8" });
}
function scores(root, now) {
  const out = run(root, ["scores"], { JOURNAL_NOW: now });
  const m = {};
  for (const l of out.trim().split("\n")) {
    const [P, B] = [l.match(/^\s*(-?[\d.]+)/)[1], l.match(/B=\s*(-?[\d.]+)/)[1]];
    m[l.trim().split(/\s+/).pop().replace(/\s*\[superseded\]/, "")] = { P: +P, B: +B, superseded: l.includes("[superseded]") };
    if (l.includes("[superseded]")) m[l.trim().split(/\s+/).slice(-2)[0]] = { P: +P, B: +B, superseded: true };
  }
  return m;
}
const read = (root, f) => fs.readFileSync(path.join(root, "journal", f), "utf8");

test("index keeps the hand-written section and is idempotent", () => {
  const r = fixture();
  entry(r, "20261101T000000Z-a");
  run(r, ["index"]);
  const once = read(r, "INDEX.md");
  run(r, ["index"]);
  assert.equal(read(r, "INDEX.md"), once);
  assert.match(once, /HAND-WRITTEN THREAD/);
  assert.equal(once.match(/journal:generated/g).length, 1);
});

test("budget: overflow goes to ARCHIVE.md, entries from the last 24h are always shown", () => {
  const r = fixture();
  for (let i = 1; i <= 5; i++) entry(r, `2026110${i}T000000Z-old${i}`);
  entry(r, "20261120T120000Z-recent", { importance: 1 });
  run(r, ["index", "--budget", "2"], { JOURNAL_NOW: "2026-11-21T00:00:00Z" });
  const idx = read(r, "INDEX.md"), arch = read(r, "ARCHIVE.md");
  assert.match(idx, /20261120T120000Z-recent/);
  assert.equal((idx.match(/^- 2026/gm) || []).length, 2);
  assert.equal((arch.match(/^- 2026/gm) || []).length, 4);
});

test("supersedes archives; refines does not; corrects voids a supersedes", () => {
  const r = fixture();
  entry(r, "20261101T000000Z-old");
  entry(r, "20261102T000000Z-partial");
  entry(r, "20261103T000000Z-wrongly-supersedes", { supersedes: "20261102T000000Z-partial" });
  entry(r, "20261104T000000Z-fix", { type: "correction", corrects: "[20261103T000000Z-wrongly-supersedes]", refines: "[20261102T000000Z-partial]" });
  entry(r, "20261105T000000Z-new", { supersedes: "20261101T000000Z-old" });
  run(r, ["index"], { JOURNAL_NOW: "2026-11-06T00:00:00Z" });
  const idx = read(r, "INDEX.md"), arch = read(r, "ARCHIVE.md");
  assert.doesNotMatch(idx, /20261101T000000Z-old/);
  assert.match(arch, /20261101T000000Z-old .*superseded by 20261105T000000Z-new/);
  assert.match(idx, /20261102T000000Z-partial/, "a corrected supersedes must not archive");
});

test("ACT-R base level: more uses and more recent uses rank higher; importance and surprise add", () => {
  const r = fixture();
  entry(r, "20261101T000000Z-a");
  entry(r, "20261101T000000Z-b");
  entry(r, "20261101T000000Z-c", { importance: 5 });
  entry(r, "20261101T000000Z-d", { surprise: "true" });
  fs.mkdirSync(path.join(r, "journal", "access"));
  fs.writeFileSync(path.join(r, "journal", "access", "s.log"),
    "2026-11-09T00:00:00Z read entries/2026/11/20261101T000000Z-b.md\n2026-11-09T12:00:00Z read entries/2026/11/20261101T000000Z-b.md\n");
  const s = scores(r, "2026-11-10T00:00:00Z");
  assert.ok(s["20261101T000000Z-b"].B > s["20261101T000000Z-a"].B, "accessed > never accessed");
  assert.ok(Math.abs(s["20261101T000000Z-c"].P - s["20261101T000000Z-a"].P - 1.0) < 0.01, "+0.5 per importance point");
  assert.ok(Math.abs(s["20261101T000000Z-d"].P - s["20261101T000000Z-a"].P - 1.0) < 0.01, "+1 surprise");
});

test("FINDING: plain base-level does NOT reward spacing; a massed burst outranks spaced uses at every delay", () => {
  // Documents a limitation (see journal correction entry): spacing benefits need Pavlik & Anderson (2005)-style decay.
  const r = fixture();
  entry(r, "20261001T000000Z-massed");
  entry(r, "20261001T000000Z-spaced");
  fs.mkdirSync(path.join(r, "journal", "access"));
  const log = (id, ts) => ts.map((t) => `${t} read entries/2026/11/${id}.md`).join("\n");
  fs.writeFileSync(path.join(r, "journal", "access", "s.log"), [
    log("20261001T000000Z-massed", ["2026-11-10T00:00:00Z", "2026-11-10T00:10:00Z", "2026-11-10T00:20:00Z"]),
    log("20261001T000000Z-spaced", ["2026-10-20T00:00:00Z", "2026-11-01T00:00:00Z", "2026-11-10T00:20:00Z"]),
  ].join("\n") + "\n");
  for (const now of ["2026-11-10T01:00:00Z", "2026-11-20T00:00:00Z", "2027-03-01T00:00:00Z"]) {
    const s = scores(r, now);
    assert.ok(s["20261001T000000Z-massed"].B >= s["20261001T000000Z-spaced"].B, `massed >= spaced at ${now}`);
  }
});

test("topic beliefs with any letter prefix are counted (regression: E1/M1 were ignored)", () => {
  const r = fixture();
  fs.writeFileSync(path.join(r, "journal", "topics", "env.md"),
    "# Topic: env\nupdated: 2026-11-01 · tags: [x]\nsources: []\n\n## Beliefs\n- [E1] claim one\n  status: belief · confidence: high · context: all · verified: - · challenged: -\n- [M12] claim two\n  status: hypothesis · confidence: low\n\n## Superseded\n- [E0] old\n");
  entry(r, "20261101T000000Z-a");
  run(r, ["index"]);
  assert.match(read(r, "INDEX.md"), /env · env · 2 beliefs/);
  assert.match(run(r, ["consolidate"]), /env E1 \[belief\/high/);
});

test("consolidate: unassimilated entries, recurring tags, widening re-verification, cooling challenge budget", () => {
  const r = fixture();
  entry(r, "20261001T000000Z-x", { tags: "[alpha]" });
  entry(r, "20261002T000000Z-y", { tags: "[alpha]" });
  entry(r, "20261003T000000Z-z", { tags: "[alpha]" });
  fs.writeFileSync(path.join(r, "journal", "topics", "t.md"),
    "# Topic: t\nupdated: 2026-10-01 · tags: [beta]\nsources: [20261001T000000Z-x]\n\n## Beliefs\n" +
    "- [B1] due once\n  status: verified · confidence: high · verified: 2026-10-01 (x1) · challenged: -\n" +
    "- [B2] not due yet (x3 → 28 days)\n  status: verified · confidence: high · verified: 2026-10-01 (x3) · challenged: 2026-10-02\n");
  const out = run(r, ["consolidate"], { JOURNAL_NOW: "2026-10-20T00:00:00Z" });
  assert.match(out, /Replay.*\(2\)/);
  assert.doesNotMatch(out.split("## 2.")[0], /20261001T000000Z-x/, "assimilated entry not listed");
  assert.match(out, /alpha ×3/);
  assert.match(out, /t B1 \[verified\/high\]: due once/);
  assert.doesNotMatch(out.split("## 4.")[1].split("## 5.")[0], /B2/);
  const young = +out.match(/challenge budget (\d+)/)[1];
  const old = +run(r, ["consolidate"], { JOURNAL_NOW: "2027-10-01T00:00:00Z" }).match(/challenge budget (\d+)/)[1];
  assert.ok(young > old && old >= 1, `budget cools (${young} → ${old}) but never reaches 0`);
});

test("new: creates a clock-stamped entry and refuses to overwrite", () => {
  const r = fixture();
  const p = run(r, ["new", "hello-world", "--type", "idea", "--importance", "2", "--tags", "a,b", "--surprise"]).trim();
  const text = fs.readFileSync(path.join(r, p), "utf8");
  assert.match(path.basename(p), /^\d{8}T\d{6}Z-hello-world\.md$/);
  assert.match(text, /type: idea/); assert.match(text, /surprise: true/); assert.match(text, /tags: \[a,b\]/);
  assert.throws(() => run(r, ["new", "Bad Slug"]), "rejects non-kebab slugs");
});

test("check: flags guessed ids that don't exist (regression: ids typed before the entry was created)", () => {
  const r = fixture();
  entry(r, "20261101T000000Z-real");
  fs.writeFileSync(path.join(r, "journal", "topics", "t.md"), "# Topic: t\nsources: [20261101T000000Z-real, 20261101T000500Z-guessed]\n");
  assert.throws(() => run(r, ["check"]), (e) => /dangling: 20261101T000500Z-guessed in topics\/t\.md/.test(e.stdout));
  fs.writeFileSync(path.join(r, "journal", "topics", "t.md"), "# Topic: t\nsources: [20261101T000000Z-real]\nsee entries/2026/11/20261101T000000Z-real.md\nand journal/eval/runs/20261101T000500Z-breadcrumbs.md (not an entry)\n");
  assert.match(run(r, ["check"]), /ok: all references resolve/);
});

test("hook: logs journal entries/topics only, ignores other files, never fails on garbage", () => {
  const r = fixture();
  const hook = (input) => execFileSync("node", [HOOK], { input, env: { ...process.env, CLAUDE_PROJECT_DIR: r }, encoding: "utf8" });
  hook(JSON.stringify({ session_id: "s1", tool_name: "Read", tool_input: { file_path: path.join(r, "journal/topics/t.md") } }));
  hook(JSON.stringify({ session_id: "s1", tool_name: "Edit", tool_input: { file_path: path.join(r, "journal/entries/2026/11/x.md") } }));
  hook(JSON.stringify({ session_id: "s1", tool_name: "Read", tool_input: { file_path: path.join(r, "CLAUDE.md") } }));
  hook(JSON.stringify({ session_id: "s1", tool_name: "Read", tool_input: { file_path: path.join(r, "journal/INDEX.md") } }));
  hook("not json at all");
  hook(JSON.stringify({ session_id: "../../evil", tool_name: "Read", tool_input: { file_path: path.join(r, "journal/topics/t.md") } }));
  const log = fs.readFileSync(path.join(r, "journal", "access", "s1.log"), "utf8").trim().split("\n");
  assert.deepEqual(log.map((l) => l.split(" ").slice(1).join(" ")), ["read topics/t.md", "edit entries/2026/11/x.md"]);
  assert.deepEqual(fs.readdirSync(path.join(r, "journal", "access")).sort(), ["evil.log", "s1.log"], "session id is sanitized");
});

// ---------------------------------------------------------------- v0.3
const AUTOCOMMIT = path.resolve(__dirname, "..", "hook-autocommit.js");
const SESSION_END = path.resolve(__dirname, "..", "hook-session-end.js");
const INSTALL = path.resolve(__dirname, "..", "install.js");
const EVAL = path.resolve(__dirname, "..", "eval-coldstart.js");
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", ...opts });
const topic = (r, name, body) => fs.writeFileSync(path.join(r, "journal", "topics", name + ".md"), body);

test("P1: worklist says PROBE for beliefs with code/test evidence, ARGUE otherwise", () => {
  const r = fixture();
  entry(r, "20261101T000000Z-a");
  topic(r, "t", "# Topic: t\nupdated: 2026-11-01\nsources: []\n\n## Beliefs\n" +
    "- [B1] checkable\n  status: belief · confidence: high · challenged: -\n  for: [code: src/x.js, user: said so] · against: []\n" +
    "- [B2] opinion\n  status: belief · confidence: high · challenged: -\n  for: [inference: vibes] · against: []\n");
  const out = run(r, ["consolidate"], { JOURNAL_NOW: "2026-11-02T00:00:00Z" });
  assert.match(out, /t B1 [^\n]*\n\s+PROBE → code: src\/x\.js/);
  assert.match(out, /t B2 [^\n]*\n\s+ARGUE/);
});

test("P2: stale beliefs and expiring hypotheses are flagged; recent ones are not", () => {
  const r = fixture();
  entry(r, "20261001T000000Z-a");
  topic(r, "t", "# Topic: t\nupdated: 2026-09-01\nsources: []\n\n## Beliefs\n" +
    "- [B1] old belief\n  status: belief · confidence: med · verified: - · challenged: 2026-09-01\n" +
    "- [B2] fresh belief\n  status: belief · confidence: med · challenged: 2026-11-25\n" +
    "- [B3] old hypothesis\n  status: hypothesis · confidence: low · challenged: -\n");
  const out = run(r, ["consolidate"], { JOURNAL_NOW: "2026-12-01T00:00:00Z" });
  const stale = out.split("## 6.")[1].split("## 7.")[0], exp = out.split("## 7.")[1];
  assert.match(stale, /B1/); assert.doesNotMatch(stale, /B2|B3/);
  assert.match(exp, /B3/); assert.doesNotMatch(exp, /B1|B2/);
});

test("P3: INDEX summarizes the archive (counts, tags, superseded) and pending consolidation", () => {
  const r = fixture();
  for (let i = 1; i <= 4; i++) entry(r, `2026100${i}T000000Z-e${i}`, { tags: "[alpha, beta]" });
  entry(r, "20261005T000000Z-new", { supersedes: "20261001T000000Z-e1", tags: "[gamma]" });
  run(r, ["index", "--budget", "1"], { JOURNAL_NOW: "2026-11-01T00:00:00Z" });
  const idx = read(r, "INDEX.md");
  assert.match(idx, /## Archive\n- 4 more entries in ARCHIVE\.md \(1 superseded\)\. Tags: alpha×4, beta×4/);
  assert.match(idx, /Awaiting consolidation: 5 entries/);
});

test("P4: --caused-by is validated and trace walks the chain up and down", () => {
  const r = fixture();
  entry(r, "20261001T000000Z-root");
  entry(r, "20261002T000000Z-mid", { "caused-by": "20261001T000000Z-root" });
  entry(r, "20261003T000000Z-leaf", { "caused-by": "20261002T000000Z-mid" });
  const t = run(r, ["trace", "20261002T000000Z-mid"]);
  assert.match(t, /↑ 20261001T000000Z-root[\s\S]*● 20261002T000000Z-mid[\s\S]*↓ 20261003T000000Z-leaf/);
  assert.throws(() => run(r, ["new", "x", "--caused-by", "20990101T000000Z-nope"]));
  assert.match(run(r, ["new", "y", "--caused-by", "20261003T000000Z-leaf"]), /-y\.md/);
});

test("P5: eval reports startup context size and fails when over budget", () => {
  const r = fixture();
  fs.writeFileSync(path.join(r, "journal", "COMPASS.md"), "# Compass\n");
  assert.match(run(r, ["eval"]), /startup context .* tokens \(budget 8000\) ok/);
  fs.appendFileSync(path.join(r, "journal", "INDEX.md"), "x".repeat(40000));
  assert.throws(() => run(r, ["eval"]), (e) => /OVER BUDGET/.test(e.stdout));
});

function gitRepo() {
  const r = fixture();
  sh("git", ["init", "-q", "-b", "main"], { cwd: r });
  sh("git", ["config", "user.email", "t@t"], { cwd: r }); sh("git", ["config", "user.name", "t"], { cwd: r });
  fs.writeFileSync(path.join(r, "other.txt"), "x"); sh("git", ["add", "-A"], { cwd: r }); sh("git", ["commit", "-qm", "init"], { cwd: r });
  return r;
}
const hookRun = (script, r, event, env = {}) => sh("node", [script, event].filter(Boolean),
  { input: JSON.stringify({ session_id: "abcdef123456", cwd: r }), env: { ...process.env, CLAUDE_PROJECT_DIR: r, ...env } });

test("P7: auto-commit commits journal/ only, throttles Stop, and is a no-op when disabled", () => {
  const r = gitRepo();
  entry(r, "20261101T000000Z-a");
  fs.writeFileSync(path.join(r, "other.txt"), "changed but not journal");
  hookRun(AUTOCOMMIT, r, "SessionStart");
  const last = sh("git", ["show", "--stat", "--format=%s", "HEAD"], { cwd: r });
  assert.match(last, /^journal: auto-commit \(SessionStart, session abcdef12\)/);
  assert.match(last, /journal\/entries\/2026\/11\/20261101T000000Z-a\.md/);
  assert.doesNotMatch(last, /other\.txt/);
  assert.match(sh("git", ["status", "--porcelain"], { cwd: r }), /M other\.txt/, "non-journal changes untouched");
  entry(r, "20261102T000000Z-b");
  hookRun(AUTOCOMMIT, r, "Stop");                       // throttled: an auto-commit happened < 5 min ago
  assert.match(sh("git", ["status", "--porcelain"], { cwd: r }), /\?\? journal\/entries\/2026\/11\/20261102T000000Z-b\.md/);
  hookRun(AUTOCOMMIT, r, "SessionEnd", { JOURNAL_EVAL: "1" });   // eval sessions never commit
  assert.match(sh("git", ["status", "--porcelain"], { cwd: r }), /20261102T000000Z-b/);
  hookRun(AUTOCOMMIT, r, "SessionEnd");                  // not throttled
  assert.equal(sh("git", ["status", "--porcelain", "--", "journal"], { cwd: r }), "");
  fs.mkdirSync(path.join(r, ".claude", "journal"), { recursive: true });
  fs.writeFileSync(path.join(r, ".claude", "journal", "config.json"), JSON.stringify({ autocommit: false }));
  entry(r, "20261103T000000Z-c");
  hookRun(AUTOCOMMIT, r, "SessionEnd");
  assert.match(sh("git", ["status", "--porcelain"], { cwd: r }), /20261103T000000Z-c/, "disabled → no commit");
});

function stubClaude(dir) {
  const stub = path.join(dir, "fake-claude.sh");
  fs.writeFileSync(stub, `#!/bin/sh\necho "BG=$JOURNAL_BG ARGS=$*" >> "${path.join(dir, "calls.log")}"\n` +
    `case "$*" in *"Grade each answer"*) echo '[{"id":"Q1","score":2,"why":"ok"},{"id":"Q2","score":0,"why":"no"}]';; *) echo "Q1: a"; echo "Q2: unknown";; esac\n`);
  fs.chmodSync(stub, 0o755);
  return stub;
}
const waitFor = (f, ms = 3000) => { const t0 = Date.now(); while (!fs.existsSync(f) && Date.now() - t0 < ms) sh("sleep", ["0.05"]); return fs.existsSync(f); };

test("D1 background mode: spawns only when mode=background, enough pending, quota ok, no lock, not recursive", () => {
  const r = fixture();
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "journal-home-"));
  const stub = stubClaude(r);
  const env = { JOURNAL_CLAUDE_BIN: stub, HOME: home };
  for (let i = 1; i <= 3; i++) entry(r, `2026110${i}T000000Z-p${i}`);
  fs.mkdirSync(path.join(r, ".claude", "journal"), { recursive: true });
  const cfg = (c) => fs.writeFileSync(path.join(r, ".claude", "journal", "config.json"), JSON.stringify(c));
  const calls = path.join(r, "calls.log");

  cfg({ consolidation: "inline" }); hookRun(SESSION_END, r, null, env);
  assert.ok(!waitFor(calls, 300), "inline → never spawns");

  cfg({ consolidation: "background", background: { minPending: 5 } }); hookRun(SESSION_END, r, null, env);
  assert.ok(!waitFor(calls, 300), "below minPending → no spawn");

  cfg({ consolidation: "background", background: { minPending: 3, maxFiveHourPct: 80 } });
  fs.mkdirSync(path.join(home, ".claude", "cache"), { recursive: true });
  fs.writeFileSync(path.join(home, ".claude", "cache", "statusline-last.json"), JSON.stringify({ rate_limits: { five_hour: { used_percentage: 91 } } }));
  hookRun(SESSION_END, r, null, env);
  assert.ok(!waitFor(calls, 300), "quota too high → no spawn");

  fs.writeFileSync(path.join(home, ".claude", "cache", "statusline-last.json"), JSON.stringify({ rate_limits: { five_hour: { used_percentage: 20 } } }));
  hookRun(SESSION_END, r, null, { ...env, JOURNAL_BG: "1" });
  assert.ok(!waitFor(calls, 300), "inside a background session → no recursion");

  hookRun(SESSION_END, r, null, env);
  assert.ok(waitFor(calls), "all guards pass → spawns");
  const call = fs.readFileSync(calls, "utf8");
  assert.match(call, /^BG=1 ARGS=-p .*consolidate.*--permission-mode acceptEdits --allowedTools Read,.*--max-budget-usd 1/);
  const lock = path.join(r, "journal", ".consolidate.lock");
  const t0 = Date.now(); while (fs.existsSync(lock) && Date.now() - t0 < 3000) sh("sleep", ["0.05"]);
  assert.ok(!fs.existsSync(lock), "lock released when the child exits");
  assert.match(fs.readFileSync(path.join(r, ".claude", "journal", "logs", "session-end.log"), "utf8"), /skip: only 3 pending[\s\S]*skip: 5h quota at 91%[\s\S]*spawned/);
});

test("R7 installer: fresh install, chosen mode recorded, idempotent re-run, never overwrites journal data", () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), "journal-install-"));
  fs.writeFileSync(path.join(t, "CLAUDE.md"), "# My project\n\nExisting rules.\n");
  const out = sh("node", [INSTALL, t, "--consolidation", "background", "--autocommit", "no"]);
  assert.match(out, /consolidation: background, autocommit: false/);
  const cfg = JSON.parse(fs.readFileSync(path.join(t, ".claude/journal/config.json"), "utf8"));
  assert.equal(cfg.consolidation, "background"); assert.equal(cfg.autocommit, false); assert.equal(cfg.background.minPending, 3);
  for (const f of ["journal/INDEX.md", "journal/COMPASS.md", "journal/README.md", "journal/eval/questions.md", ".claude/skills/consolidate/SKILL.md", ".claude/journal/journal.js"])
    assert.ok(fs.existsSync(path.join(t, f)), f);
  const claude = fs.readFileSync(path.join(t, "CLAUDE.md"), "utf8");
  assert.match(claude, /^# My project\n\nExisting rules\.\n\n<!-- journal:start/);
  const settings = JSON.parse(fs.readFileSync(path.join(t, ".claude/settings.json"), "utf8"));
  assert.deepEqual(Object.keys(settings.hooks).sort(), ["PostToolUse", "SessionEnd", "SessionStart", "Stop"]);
  // the installed tool works in the new project
  assert.match(sh("node", [path.join(t, ".claude/journal/journal.js"), "new", "first"], { cwd: t }), /journal\/entries\/.*-first\.md/);
  fs.appendFileSync(path.join(t, "journal/COMPASS.md"), "\n| C8 | custom | me |\n");
  const before = JSON.stringify(settings);
  sh("node", [INSTALL, t, "--consolidation", "inline"]);
  assert.equal(JSON.stringify(JSON.parse(fs.readFileSync(path.join(t, ".claude/settings.json"), "utf8")).hooks), JSON.stringify(JSON.parse(before).hooks), "no duplicate hooks");
  assert.match(fs.readFileSync(path.join(t, "journal/COMPASS.md"), "utf8"), /C8 \| custom/, "journal data kept");
  assert.equal((fs.readFileSync(path.join(t, "CLAUDE.md"), "utf8").match(/journal:start/g) || []).length, 1);
  assert.equal(JSON.parse(fs.readFileSync(path.join(t, ".claude/journal/config.json"), "utf8")).consolidation, "inline");
  assert.throws(() => sh("node", [INSTALL, t], { input: "" }), "mode required when not interactive");
});

test("P5 cold-start eval: asks with tools denied, grades, writes a run report", () => {
  const r = fixture();
  fs.mkdirSync(path.join(r, "journal", "eval"), { recursive: true });
  fs.writeFileSync(path.join(r, "journal", "eval", "questions.md"), "## Q1\nquestion: What?\nexpect: a\n\n## Q2\nquestion: Why?\nexpect: b\n");
  const stub = stubClaude(r);
  const out = sh("node", [EVAL, "--mode", "index-only"], { cwd: r, env: { ...process.env, CLAUDE_PROJECT_DIR: r, JOURNAL_CLAUDE_BIN: stub } });
  assert.match(out, /score 2\/4 \(index-only\) → journal\/eval\/runs\/.*-index-only\.md/);
  const calls = fs.readFileSync(path.join(r, "calls.log"), "utf8").split(/^BG=/m).filter(Boolean);
  assert.equal(calls.length, 2, "one ask + one grade call");
  assert.match(calls[0], /--disallowedTools Bash,[^\n]*Read,Grep,Glob/);
});

test("eval grader: lenient parse of malformed JSON (regression: live run 20261128T234159Z scored 0/14 on a typo)", () => {
  const r = fixture();
  fs.mkdirSync(path.join(r, "journal", "eval", "runs"), { recursive: true });
  fs.writeFileSync(path.join(r, "journal", "eval", "questions.md"), "## Q1\nquestion: a?\nexpect: a\n\n## Q2\nquestion: b?\nexpect: b\n");
  const bad = '[{"id":"Q1","score":2,"why":"fine"},{"id":"Q2":"","score":1,"why":"partly"}]';   // the exact defect seen live
  const run_ = path.join(r, "journal", "eval", "runs", "20261101T000000Z-breadcrumbs.md");
  fs.writeFileSync(run_, `# Cold-start eval 20261101T000000Z · mode breadcrumbs · score 0/4\n\n## Answers\n\nQ1: a\nQ2: b\n\n## Grader raw\n\n\`\`\`\n${bad}\n\`\`\`\n`);
  const out = sh("node", [EVAL, "--rescore", run_], { cwd: r, env: { ...process.env, CLAUDE_PROJECT_DIR: r } });
  assert.match(out, /score 3\/4 \(breadcrumbs\)/);
  assert.match(fs.readFileSync(run_, "utf8"), /grader parse: lenient/);
  fs.writeFileSync(run_, `# Cold-start eval 20261101T000000Z · mode breadcrumbs · score ?\n\n## Answers\n\nQ1: a\n\n## Grader raw\n\n\`\`\`\nI refuse to output JSON\n\`\`\`\n`);
  assert.throws(() => sh("node", [EVAL, "--rescore", run_], { cwd: r, env: { ...process.env, CLAUDE_PROJECT_DIR: r } }), (e) => /GRADER PARSE FAILED/.test(e.stdout));
});

test("access hook ignores reads made during evals (JOURNAL_EVAL=1)", () => {
  const r = fixture();
  execFileSync("node", [HOOK], { input: JSON.stringify({ session_id: "ev", tool_name: "Read", tool_input: { file_path: path.join(r, "journal/topics/t.md") } }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: r, JOURNAL_EVAL: "1" } });
  assert.ok(!fs.existsSync(path.join(r, "journal", "access", "ev.log")));
});

// ---------------------------------------------------------------- v0.4 (field-test lessons)
test("v0.4 new --body -: one-step entry from stdin, refs, and title validation", () => {
  const r = fixture();
  const p = sh("node", [TOOL, "new", "one-step", "--type", "idea", "--refs", "a.md,b.md", "--body", "-"],
    { cwd: r, input: "# Searchable title\n\n## What happened\nstuff\n", env: { ...process.env, CLAUDE_PROJECT_DIR: r } }).trim();
  const t = fs.readFileSync(path.join(r, p), "utf8");
  assert.match(t, /^---\nid: \d{8}T\d{6}Z-one-step\n[\s\S]*refs: \[a\.md,b\.md\]\n---\n# Searchable title\n\n## What happened\nstuff\n$/);
  assert.throws(() => sh("node", [TOOL, "new", "bad-body", "--body", "-"], { cwd: r, input: "no title here", env: { ...process.env, CLAUDE_PROJECT_DIR: r } }));
});

test("v0.4 --caused-by and trace accept a unique slug fragment; ambiguous or unknown fragments fail with candidates", () => {
  const r = fixture();
  entry(r, "20261001T000000Z-alpha-design");
  entry(r, "20261002T000000Z-beta-design");
  const p = run(r, ["new", "child", "--caused-by", "alpha"]).trim();
  assert.match(fs.readFileSync(path.join(r, p), "utf8"), /caused-by: 20261001T000000Z-alpha-design/);
  assert.throws(() => run(r, ["new", "x", "--caused-by", "design"]), (e) => /ambiguous "design": 20261002T000000Z-beta-design, 20261001T000000Z-alpha-design/.test(e.stderr));
  assert.throws(() => run(r, ["new", "y", "--caused-by", "gamma"]), (e) => /no entry matches "gamma"/.test(e.stderr));
  assert.match(run(r, ["trace", "alpha"]), /● 20261001T000000Z-alpha-design[\s\S]*↓ \d{8}T\d{6}Z-child/);
});

test("v0.4 last: newest first, count and fragment filter", () => {
  const r = fixture();
  entry(r, "20261001T000000Z-old-one"); entry(r, "20261003T000000Z-new-one"); entry(r, "20261002T000000Z-mid-two");
  assert.deepEqual(run(r, ["last", "2"]).trim().split("\n").map((l) => l.split(" ")[0]), ["20261003T000000Z-new-one", "20261002T000000Z-mid-two"]);
  assert.deepEqual(run(r, ["last", "one"]).trim().split("\n").map((l) => l.split(" ")[0]), ["20261003T000000Z-new-one", "20261001T000000Z-old-one"]);
});

test("v0.4 session id: a hook registers <ancestor pid> → session_id, and journal.js new records it (regression: session: unknown)", () => {
  const r = fixture();
  const rt = fs.mkdtempSync(path.join(os.tmpdir(), "journal-rt-"));
  const env = { ...process.env, CLAUDE_PROJECT_DIR: r, JOURNAL_SESSION_PROC: "node", JOURNAL_RUNTIME_DIR: rt };   // in tests the shared ancestor is the node test process
  delete env.CLAUDE_SESSION_ID;
  execFileSync("node", [HOOK], { input: JSON.stringify({ session_id: "sess-1234", tool_name: "Bash", tool_input: { command: "ls" } }), env });
  const p = execFileSync("node", [TOOL, "new", "with-session"], { cwd: r, env, encoding: "utf8" }).trim();
  assert.match(fs.readFileSync(path.join(r, p), "utf8"), /^session: sess-1234$/m);
  // v0.5: the registry is machine-wide, so another project's journal written from the same session gets the id too (field test 2)
  const other = fixture();
  const o = execFileSync("node", [TOOL, "new", "cross-project"], { cwd: other, env: { ...env, CLAUDE_PROJECT_DIR: other }, encoding: "utf8" }).trim();
  assert.match(fs.readFileSync(path.join(other, o), "utf8"), /^session: sess-1234$/m);
  const noReg = fixture();
  const emptyRt = fs.mkdtempSync(path.join(os.tmpdir(), "journal-rt-"));
  const q = execFileSync("node", [TOOL, "new", "without"], { cwd: noReg, env: { ...env, CLAUDE_PROJECT_DIR: noReg, JOURNAL_RUNTIME_DIR: emptyRt }, encoding: "utf8" }).trim();
  assert.match(fs.readFileSync(path.join(noReg, q), "utf8"), /^session: unknown$/m, "no registration → unknown, not someone else's id");
});

test("v0.4 installer: CLAUDE.md consolidation rule depends on the mode (background → encode only)", () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), "journal-mode-"));
  sh("node", [INSTALL, t, "--consolidation", "background"]);
  let c = fs.readFileSync(path.join(t, "CLAUDE.md"), "utf8");
  assert.match(c, /background mode\): only write entries\. Do not edit `journal\/topics\/`/);
  assert.doesNotMatch(c, /\{\{CONSOLIDATION_RULE\}\}/);
  sh("node", [INSTALL, t, "--consolidation", "inline"]);
  c = fs.readFileSync(path.join(t, "CLAUDE.md"), "utf8");
  assert.match(c, /inline mode\)/); assert.doesNotMatch(c, /background mode/);
  assert.equal((c.match(/journal:start/g) || []).length, 1);
});

// ---------------------------------------------------------------- v0.5 (distribution)
test("v0.5 installer stamps kitVersion and reports upgrades", () => {
  const { KIT_VERSION } = require("../lib");
  const t = fs.mkdtempSync(path.join(os.tmpdir(), "journal-install-"));
  assert.match(sh("node", [INSTALL, t, "--consolidation", "inline"]), new RegExp(`kit +v${KIT_VERSION.replace(/\./g, "\\.")}\\n`));
  const cfgPath = path.join(t, ".claude/journal/config.json");
  assert.equal(JSON.parse(fs.readFileSync(cfgPath, "utf8")).kitVersion, KIT_VERSION);
  assert.match(sh("node", [INSTALL, t, "--consolidation", "inline"]), /\(re-install\)/);
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")); cfg.kitVersion = "0.1.0"; fs.writeFileSync(cfgPath, JSON.stringify(cfg));
  assert.match(sh("node", [INSTALL, t, "--consolidation", "inline"]), new RegExp(`v0\\.1\\.0 → v${KIT_VERSION.replace(/\./g, "\\.")} \\(upgrade\\)`));
});
