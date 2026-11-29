#!/usr/bin/env node
// Install (or upgrade) the journal kit into a project. Idempotent; never overwrites journal data.
//
//   node .claude/journal/install.js <target-project-dir> --consolidation inline|background [--autocommit yes|no] [--statusline]
//
//   --consolidation  inline     : Claude runs /consolidate in-session (you see and steer it)
//                    background : a headless Claude session consolidates at session end (uses quota unattended;
//                                 guarded by pending-count, 5h-quota and spend limits in .claude/journal/config.json)
//                    (asked interactively if omitted and stdin is a terminal)
//   --autocommit     commit journal/ automatically from hooks (default yes; only journal/, never pushes)
//   --statusline     also install the quota status line, if the project has none
//
// Copies: .claude/journal/* (kit code, upgraded on re-run), .claude/skills/consolidate/, journal/ skeleton (only missing files).
// Merges: .claude/settings.json hooks (adds missing ones), CLAUDE.md block (between journal:start/end markers), .gitignore lines.
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const KIT = __dirname;                                  // <source>/.claude/journal
const SRC_ROOT = path.resolve(KIT, "..", "..");
const KIT_FILES = ["journal.js", "lib.js", "hook-access.js", "hook-autocommit.js", "hook-session-end.js", "eval-coldstart.js", "install.js",
  "test/journal.test.js", "templates/COMPASS.md", "templates/INDEX.md", "templates/questions.md", "templates/CLAUDE.journal.md"];

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf("--" + k); return i >= 0 ? argv[i + 1] : undefined; };
const target = argv.find((a, i) => !a.startsWith("--") && !(i > 0 && ["--consolidation", "--autocommit"].includes(argv[i - 1])));
if (!target) { console.error("usage: install.js <target-project-dir> --consolidation inline|background [--autocommit yes|no] [--statusline]"); process.exit(2); }
const T = path.resolve(target);
if (!fs.existsSync(T)) { console.error(`target does not exist: ${T}`); process.exit(2); }
const log = (s) => console.log("  " + s);

async function ask(q, choices) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question(`${q} [${choices.join("/")}] `, (a) => { rl.close(); res(a.trim()); }));
}

function copy(rel, from, to, { overwrite }) {
  const dst = path.join(to, rel);
  if (path.resolve(path.join(from, rel)) === path.resolve(dst)) return "same";
  if (fs.existsSync(dst) && !overwrite) return "kept";
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(path.join(from, rel), dst);
  return "written";
}

function mergeHooks(settings, root) {
  const P = '"${CLAUDE_PROJECT_DIR:-.}/.claude/journal/';
  const want = {
    SessionStart: [
      { cmd: 'cd "${CLAUDE_PROJECT_DIR:-.}" && cat journal/INDEX.md journal/COMPASS.md 2>/dev/null; git log --oneline -5 2>/dev/null; true', key: "journal/INDEX.md" },
      { cmd: `node ${P}hook-autocommit.js" SessionStart`, key: "hook-autocommit.js\" SessionStart" },
    ],
    PostToolUse: [{ cmd: `node ${P}hook-access.js"`, key: "hook-access.js", matcher: "Read|Write|Edit|MultiEdit" }],
    Stop: [{ cmd: `node ${P}hook-autocommit.js" Stop`, key: "hook-autocommit.js\" Stop" }],
    SessionEnd: [
      { cmd: `node ${P}hook-autocommit.js" SessionEnd`, key: "hook-autocommit.js\" SessionEnd" },
      { cmd: `node ${P}hook-session-end.js"`, key: "hook-session-end.js" },
    ],
  };
  settings.hooks = settings.hooks || {};
  let added = 0;
  for (const [event, hooks] of Object.entries(want)) {
    const groups = (settings.hooks[event] = settings.hooks[event] || []);
    const existing = JSON.stringify(groups);
    for (const h of hooks) {
      if (existing.includes(h.key.replace(/"/g, '\\"')) || existing.includes(h.key)) continue;
      const group = { ...(h.matcher ? { matcher: h.matcher } : {}), hooks: [{ type: "command", command: h.cmd }] };
      groups.push(group); added++;
    }
  }
  return added;
}

(async () => {
  let mode = opt("consolidation");
  if (!mode && process.stdin.isTTY) {
    console.log("Consolidation mode:\n  inline     - Claude runs /consolidate in your session (visible, steerable)\n  background - a headless Claude session consolidates when a session ends (unattended; uses quota)");
    mode = await ask("Choose", ["inline", "background"]);
  }
  if (!["inline", "background"].includes(mode)) { console.error("--consolidation must be inline or background (required when not interactive)"); process.exit(2); }
  const autocommit = (opt("autocommit") || "yes") !== "no";

  console.log(`Installing journal kit into ${T} (consolidation: ${mode}, autocommit: ${autocommit})`);
  for (const f of KIT_FILES) log(`${copy(f, KIT, path.join(T, ".claude", "journal"), { overwrite: true }).padEnd(7)} .claude/journal/${f}`);
  log(`${copy("SKILL.md", path.join(SRC_ROOT, ".claude", "skills", "consolidate"), path.join(T, ".claude", "skills", "consolidate"), { overwrite: true }).padEnd(7)} .claude/skills/consolidate/SKILL.md`);

  // config: keep existing tuning, set the chosen options
  const cfgPath = path.join(T, ".claude", "journal", "config.json");
  let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")); } catch {}
  const { KIT_VERSION, DEFAULT_CONFIG } = require("./lib");
  const prev = cfg.kitVersion;
  cfg = { ...DEFAULT_CONFIG, ...cfg, consolidation: mode, autocommit, kitVersion: KIT_VERSION };
  console.log(prev ? (prev === KIT_VERSION ? `  kit     v${KIT_VERSION} (re-install)` : `  kit     v${prev} → v${KIT_VERSION} (upgrade)`) : `  kit     v${KIT_VERSION}`);
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n"); log(`config  .claude/journal/config.json`);

  // journal skeleton: only missing files (never overwrite data)
  const tpl = path.join(KIT, "templates");
  for (const [src, dst] of [[path.join(tpl, "INDEX.md"), "journal/INDEX.md"], [path.join(tpl, "COMPASS.md"), "journal/COMPASS.md"],
    [path.join(tpl, "questions.md"), "journal/eval/questions.md"], [path.join(SRC_ROOT, "journal", "README.md"), "journal/README.md"]]) {
    const d = path.join(T, dst);
    if (path.resolve(src) === path.resolve(d) || fs.existsSync(d)) { log(`kept    ${dst}`); continue; }
    fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(src, d); log(`written ${dst}`);
  }
  for (const d of ["journal/entries", "journal/topics", "journal/access"]) fs.mkdirSync(path.join(T, d), { recursive: true });

  // settings.json hooks
  const sPath = path.join(T, ".claude", "settings.json");
  let settings = {}; try { settings = JSON.parse(fs.readFileSync(sPath, "utf8")); } catch {}
  const added = mergeHooks(settings, T);
  if (argv.includes("--statusline") && !settings.statusLine) {
    const st = copy("statusline.js", path.join(SRC_ROOT, ".claude"), path.join(T, ".claude"), { overwrite: false });
    settings.statusLine = { type: "command", command: 'node "${CLAUDE_PROJECT_DIR:-.}/.claude/statusline.js"', padding: 0 };
    log(`${st.padEnd(7)} .claude/statusline.js (status line)`);
  }
  fs.mkdirSync(path.dirname(sPath), { recursive: true });
  fs.writeFileSync(sPath, JSON.stringify(settings, null, 2) + "\n"); log(`hooks   .claude/settings.json (+${added})`);

  // CLAUDE.md block
  const cPath = path.join(T, "CLAUDE.md");
  // Mode-specific rule. In background mode the working session must only ENCODE: if it also folds entries into topics, the
  // background consolidation never has pending work (observed in the openrazer field test: "skip: only 0 pending" twice).
  const RULES = {
    inline: "6. **Consolidation (inline mode):** beliefs live in `journal/topics/`; change them only as the revision rules in `journal/README.md` allow.\n" +
      "   Run `/consolidate` at the end of a work block, or when the index says entries await consolidation.",
    background: "6. **Consolidation (background mode): only write entries. Do not edit `journal/topics/` and do not add entries to topic `sources:`.**\n" +
      "   A headless consolidation session folds pending entries into topics when this session ends (encode now, consolidate offline).\n" +
      "   Read topics freely. If a belief is wrong, record that in an entry (`--surprise`); consolidation will revise it.",
  };
  const block = fs.readFileSync(path.join(tpl, "CLAUDE.journal.md"), "utf8").trim().replace("{{CONSOLIDATION_RULE}}", RULES[mode]);
  let claude = fs.existsSync(cPath) ? fs.readFileSync(cPath, "utf8") : "";
  const re = /<!-- journal:start[\s\S]*?<!-- journal:end -->/;
  claude = re.test(claude) ? claude.replace(re, block) : (claude.trimEnd() + (claude ? "\n\n" : "") + block + "\n");
  fs.writeFileSync(cPath, claude); log(`block   CLAUDE.md`);

  // .gitignore
  const gPath = path.join(T, ".gitignore");
  let gi = fs.existsSync(gPath) ? fs.readFileSync(gPath, "utf8") : "";
  const lines = [".claude/journal/logs/", "journal/.consolidate.lock", ".claude/settings.local.json"].filter((l) => !gi.split("\n").includes(l));
  if (lines.length) { gi = gi.trimEnd() + (gi ? "\n" : "") + "# journal kit\n" + lines.join("\n") + "\n"; fs.writeFileSync(gPath, gi); }
  log(`ignore  .gitignore (+${lines.length})`);

  console.log(`Done. Start a new Claude Code session in ${T}. Tests: node .claude/journal/test/ via \`node --test\`.`);
  if (!fs.existsSync(path.join(T, ".git"))) console.log("Note: not a git repo. Run `git init` so the journal gets version history (auto-commit needs it).");
})();
