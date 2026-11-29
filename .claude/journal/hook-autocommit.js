#!/usr/bin/env node
// Hook (Stop, SessionStart, SessionEnd): commit changes under journal/ ONLY, so the journal keeps version history
// even when a session is cut off (e.g. quota) before a manual commit. Approved by the user (v0.3, P7).
//   - Never touches files outside journal/ (git commit <pathspec>), never pushes.
//   - Stop is throttled (config.autocommitMinIntervalMinutes); SessionStart recovers leftovers from a cut-off session.
//   - Skips during merge/rebase/cherry-pick, outside git repos, or when config.autocommit is false. Never fails the hook.
// Usage: node hook-autocommit.js <EventName>
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { projectRoot, loadConfig, readStdin } = require("./lib");

const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";

(async () => {
  try {
    const ev = await readStdin();
    const event = process.argv[2] || ev.hook_event_name || "unknown";
    const root = projectRoot(ev);
    require("./lib").registerSession(root, ev);   // SessionStart runs before any tool call
    const cfg = loadConfig(root);
    if (!cfg.autocommit) return;
    if (process.env.JOURNAL_EVAL === "1") return; // eval sessions must not commit (they'd claim the working session's changes)
    const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    let gitDir;
    try { gitDir = path.resolve(root, git("rev-parse", "--git-dir")); } catch { return; }
    if (["MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply"].some((f) => fs.existsSync(path.join(gitDir, f)))) return;
    if (!fs.existsSync(path.join(root, "journal"))) return;

    if (event === "Stop") {
      let last = 0;
      try { last = Number(git("log", "-1", "--format=%ct", "--grep=^journal: auto-commit", "--", "journal")) * 1000; } catch {}
      if (Date.now() - last < cfg.autocommitMinIntervalMinutes * 60e3) return;
    }
    git("add", "-A", "--", "journal");
    const changed = git("diff", "--cached", "--name-only", "--", "journal").split("\n").filter(Boolean);
    if (!changed.length) return;
    const session = String(ev.session_id || "unknown").slice(0, 8);
    const msg = `journal: auto-commit (${event}, session ${session})\n\n${changed.slice(0, 20).map((f) => "- " + f).join("\n")}${changed.length > 20 ? `\n- … ${changed.length - 20} more` : ""}\n\n${TRAILER}`;
    git("commit", "-q", "-m", msg, "--", "journal");
  } catch {} // e.g. index.lock held by a concurrent session: next event retries
})();
