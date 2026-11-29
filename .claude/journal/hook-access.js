#!/usr/bin/env node
// PostToolUse hook: logs Read/Write/Edit of journal entries and topics to journal/access/<session>.log.
// These accesses feed retrieval strength (ACT-R base-level) in journal.js. It must never block or fail the tool call.
const fs = require("fs");
const path = require("path");
let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  try {
    if (process.env.JOURNAL_EVAL === "1") return; // eval reads are measurement, not use
    const ev = JSON.parse(raw);
    const root = process.env.CLAUDE_PROJECT_DIR || ev.cwd || process.cwd();
    require("./lib").registerSession(root, ev);   // lets `journal.js new` find this session's id
    const fp = ev.tool_input && (ev.tool_input.file_path || ev.tool_input.notebook_path);
    if (!fp) return;
    const relPath = path.relative(path.join(root, "journal"), path.resolve(root, fp)).split(path.sep).join("/");
    if (!/^(entries|topics)\/.+\.md$/.test(relPath)) return;
    const action = { Read: "read", Write: "write", Edit: "edit", MultiEdit: "edit" }[ev.tool_name] || "use";
    const session = String(ev.session_id || "unknown").replace(/[^\w-]/g, "");
    const dir = path.join(root, "journal", "access");
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, `${session}.log`), `${new Date().toISOString()} ${action} ${relPath}\n`);
  } catch {}
});
