#!/usr/bin/env node
// SessionEnd hook: in "background" consolidation mode, spawn a detached headless Claude session that runs the
// consolidate skill (offline consolidation, like sleep). Guards:
//   - mode must be "background" (config.json), chosen at install time (user decision D1)
//   - no recursion: a background session (JOURNAL_BG=1) never spawns another
//   - only when worthwhile: pending (unassimilated) entries >= background.minPending
//   - quota: skip if the 5h window is >= background.maxFiveHourPct used (read from the status line's last input, if present)
//   - one at a time: journal/.consolidate.lock (stale after background.lockStaleMinutes)
//   - spending cap (--max-budget-usd), restricted tools, edits auto-accepted only for the allowed tools
// Writes a log to .claude/journal/logs/. Never fails the hook. JOURNAL_CLAUDE_BIN overrides the binary (tests).
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, execFileSync } = require("child_process");
const { projectRoot, loadConfig, readStdin } = require("./lib");

const PROMPT = [
  "You are the background consolidation agent for this project's journal.",
  "Follow .claude/skills/consolidate/SKILL.md exactly (read it first), and journal/COMPASS.md throughout.",
  "Work only on journal/ files. Never edit journal/COMPASS.md: put compass-change proposals in a `question` entry for the user.",
  "Prefer empirical probes (reading the referenced code/files) over re-arguing. Be conservative: if unsure, record the doubt under `against:` instead of changing a belief.",
  "Finish by running `node .claude/journal/journal.js check` and `node .claude/journal/journal.js index`. Do not run git yourself; the auto-commit hook commits journal/.",
].join(" ");
const ALLOWED = ["Read", "Grep", "Glob", "Edit", "Write",
  "Bash(node .claude/journal/journal.js:*)", "Bash(git log:*)", "Bash(git diff:*)", "Bash(git show:*)"];

function decide(root, cfg, env) {
  if (cfg.consolidation !== "background") return "mode is " + cfg.consolidation;
  if (env.JOURNAL_BG === "1") return "inside a background session (no recursion)";
  let pending = 0;
  try { pending = Number(execFileSync("node", [path.join(__dirname, "journal.js"), "consolidate", "--count"], { cwd: root, encoding: "utf8", env: { ...env, CLAUDE_PROJECT_DIR: root } }).trim()); } catch { return "could not count pending entries"; }
  if (pending < cfg.background.minPending) return `only ${pending} pending (< ${cfg.background.minPending})`;
  try {
    const last = JSON.parse(fs.readFileSync(path.join(env.HOME || os.homedir(), ".claude", "cache", "statusline-last.json"), "utf8"));
    const pct = last.rate_limits && last.rate_limits.five_hour && last.rate_limits.five_hour.used_percentage;
    if (typeof pct === "number" && pct >= cfg.background.maxFiveHourPct) return `5h quota at ${pct}% (>= ${cfg.background.maxFiveHourPct}%)`;
  } catch {}
  const lock = path.join(root, "journal", ".consolidate.lock");
  try {
    const age = Date.now() - fs.statSync(lock).mtimeMs;
    if (age < cfg.background.lockStaleMinutes * 60e3) return "another background consolidation is running";
  } catch {}
  return null; // go
}

(async () => {
  try {
    const ev = await readStdin();
    const root = projectRoot(ev);
    const cfg = loadConfig(root);
    const logDir = path.join(root, ".claude", "journal", "logs");
    const why = decide(root, cfg, process.env);
    if (why) {
      if (cfg.consolidation === "background") { fs.mkdirSync(logDir, { recursive: true }); fs.appendFileSync(path.join(logDir, "session-end.log"), `${new Date().toISOString()} skip: ${why}\n`); }
      return;
    }
    fs.mkdirSync(logDir, { recursive: true });
    const lock = path.join(root, "journal", ".consolidate.lock");
    fs.writeFileSync(lock, `${process.pid} ${new Date().toISOString()}\n`);
    const out = fs.openSync(path.join(logDir, `consolidate-${new Date().toISOString().replace(/[:.]/g, "")}.log`), "a");
    const bin = process.env.JOURNAL_CLAUDE_BIN || "claude";
    const args = ["-p", PROMPT, "--permission-mode", "acceptEdits", "--allowedTools", ALLOWED.join(","), "--max-budget-usd", String(cfg.background.maxBudgetUsd)];
    // Remove the lock when the child exits: wrap in a shell so the lock is released even though we detach.
    const sh = `"$0" "$@"; rm -f ${JSON.stringify(lock)}`;
    const child = spawn("sh", ["-c", sh, bin, ...args], { cwd: root, detached: true, stdio: ["ignore", out, out], env: { ...process.env, JOURNAL_BG: "1", CLAUDE_PROJECT_DIR: root } });
    child.unref();
    fs.appendFileSync(path.join(logDir, "session-end.log"), `${new Date().toISOString()} spawned background consolidation (pid ${child.pid})\n`);
  } catch {}
})();
