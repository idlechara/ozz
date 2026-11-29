// Shared helpers for the journal hooks. No dependencies.
const fs = require("fs");
const path = require("path");

const KIT_VERSION = "0.5.0"; // keep in sync with package.json in the published kit (ozz)
const DEFAULT_CONFIG = {
  consolidation: "inline",          // "inline" (/consolidate in-session) | "background" (headless agent at session end)
  autocommit: true,                 // commit journal/ automatically (Stop: throttled; SessionStart/SessionEnd: always)
  autocommitMinIntervalMinutes: 5,  // Stop-hook throttle
  background: { minPending: 3, maxFiveHourPct: 80, maxBudgetUsd: 1.0, lockStaleMinutes: 60 },
};

function projectRoot(ev) {
  return process.env.CLAUDE_PROJECT_DIR || (ev && ev.cwd) || process.cwd();
}
function loadConfig(root) {
  try {
    const c = JSON.parse(fs.readFileSync(path.join(root, ".claude", "journal", "config.json"), "utf8"));
    return { ...DEFAULT_CONFIG, ...c, background: { ...DEFAULT_CONFIG.background, ...(c.background || {}) } };
  } catch { return DEFAULT_CONFIG; }
}
function readStdin() {
  return new Promise((resolve) => {
    let raw = "";
    process.stdin.on("data", (c) => (raw += c));
    process.stdin.on("end", () => { try { resolve(JSON.parse(raw)); } catch { resolve({}); } });
    process.stdin.on("error", () => resolve({}));
  });
}
// --- Session id from the process tree (Linux /proc). Hooks receive session_id; Bash tool calls don't.
// Both are children of the same `claude` process, so hooks record <claude pid> → session_id and journal.js looks it up.
// JOURNAL_SESSION_PROC overrides the process name (tests). Returns null where /proc isn't available.
function ancestorPid(name = process.env.JOURNAL_SESSION_PROC || "claude") {
  let pid = process.ppid;
  for (let i = 0; i < 32 && pid > 1; i++) {
    try {
      const comm = fs.readFileSync(`/proc/${pid}/comm`, "utf8").trim();
      const argv0 = path.basename(fs.readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0")[0] || "");
      if (comm === name || argv0 === name) return pid;
      pid = Number(fs.readFileSync(`/proc/${pid}/stat`, "utf8").replace(/^.*\)\s+\S+\s+/, "").split(" ")[0]);
    } catch { return null; }
  }
  return null;
}
// Machine-wide, not per project: pid → session is process state, and a session often writes into *another* project's journal
// (field test 2: 20/24 mikancita entries were "unknown" because only arr's hooks fired). JOURNAL_RUNTIME_DIR overrides it (tests).
const sessionDir = () => process.env.JOURNAL_RUNTIME_DIR ||
  path.join(process.env.XDG_RUNTIME_DIR || require("os").tmpdir(), "claude-journal", "sessions");
function registerSession(root, ev) {
  try {
    const sid = String((ev && ev.session_id) || "").replace(/[^\w-]/g, "");
    const pid = ancestorPid();
    if (!sid || !pid) return;
    const f = path.join(sessionDir(), String(pid));
    try { if (fs.readFileSync(f, "utf8").startsWith(sid)) return; } catch {}
    fs.mkdirSync(sessionDir(), { recursive: true });
    fs.writeFileSync(f, `${sid} ${new Date().toISOString()}\n`);
  } catch {}
}
function currentSession(root) {
  if (process.env.CLAUDE_SESSION_ID) return process.env.CLAUDE_SESSION_ID;
  const pid = ancestorPid();
  if (!pid) return null;
  try { return fs.readFileSync(path.join(sessionDir(), String(pid)), "utf8").split(" ")[0] || null; } catch { return null; }
}

module.exports = { KIT_VERSION, DEFAULT_CONFIG, projectRoot, loadConfig, readStdin, ancestorPid, registerSession, currentSession };
