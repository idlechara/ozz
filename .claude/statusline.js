#!/usr/bin/env node
// Claude Code status line: model, context, rate-limit quota left, session cost, monthly usage.
// Reads the status-line JSON from stdin. rate_limits.five_hour / seven_day are only sent for
// Claude.ai subscription logins; they're skipped if absent. Monthly totals are summed from local
// transcripts (~/.claude/projects/**/*.jsonl), so they only cover sessions on this machine. Cached 60s.
const fs = require("fs");
const path = require("path");
const os = require("os");

const HOME = os.homedir();
const CACHE = path.join(HOME, ".claude/cache/statusline-month.json");
const CACHE_TTL = 60_000;
const RESET = "\x1b[0m", DIM = "\x1b[2m";
const GREEN = "\x1b[32m", YELLOW = "\x1b[33m", RED = "\x1b[31m", CYAN = "\x1b[36m";

const colorFor = (p) => (p < 50 ? GREEN : p < 80 ? YELLOW : RED);
const bar = (p, w = 8) => {
  const f = Math.max(0, Math.min(w, Math.round((p / 100) * w)));
  return "█".repeat(f) + "░".repeat(w - f);
};
const human = (n) => {
  for (const [u, d] of [["B", 1e9], ["M", 1e6], ["k", 1e3]]) if (n >= d) return (n / d).toFixed(1) + u;
  return String(n);
};
function until(ts) {
  let t = typeof ts === "number" ? (ts > 1e12 ? ts : ts * 1000) : Date.parse(ts);
  if (!Number.isFinite(t)) return "";
  let s = Math.floor((t - Date.now()) / 1000);
  if (s <= 0) return "now";
  const d = Math.floor(s / 86400); s %= 86400;
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d${h}h` : h ? `${h}h${String(m).padStart(2, "0")}m` : `${m}m`;
}

function walk(dir, out = []) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".jsonl")) out.push(p);
  }
  return out;
}

function monthlyUsage() {
  const month = new Date().toISOString().slice(0, 7);
  try {
    const c = JSON.parse(fs.readFileSync(CACHE, "utf8"));
    if (c.month === month && Date.now() - c.at < CACHE_TTL) return c;
  } catch {}

  const monthStart = Date.parse(month + "-01T00:00:00Z");
  const seen = new Set();
  const tot = { input: 0, output: 0, cache_read: 0, cache_write: 0, msgs: 0 };
  for (const file of walk(path.join(HOME, ".claude/projects"))) {
    try {
      if (fs.statSync(file).mtimeMs < monthStart) continue;
      for (const line of fs.readFileSync(file, "utf8").split("\n")) {
        if (!line.includes('"usage"') || !line.includes(month)) continue;
        let e; try { e = JSON.parse(line); } catch { continue; }
        if (!String(e.timestamp || "").startsWith(month)) continue;
        const msg = e.message || {}, u = msg.usage;
        if (!u) continue;
        const key = `${msg.id}|${e.requestId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        tot.input += u.input_tokens || 0;
        tot.output += u.output_tokens || 0;
        tot.cache_read += u.cache_read_input_tokens || 0;
        tot.cache_write += u.cache_creation_input_tokens || 0;
        tot.msgs++;
      }
    } catch {}
  }
  Object.assign(tot, { month, at: Date.now() });
  try {
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, JSON.stringify(tot));
  } catch {}
  return tot;
}

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let data = {};
  try { data = JSON.parse(raw); } catch {}
  try { fs.mkdirSync(path.dirname(CACHE), { recursive: true }); fs.writeFileSync(path.join(path.dirname(CACHE), "statusline-last.json"), raw); } catch {}
  const parts = [];

  const model = data.model?.display_name;
  if (model) parts.push(`${CYAN}${model}${RESET}`);

  const ctx = data.context_window?.used_percentage;
  if (ctx != null) parts.push(`ctx ${colorFor(ctx)}${Math.round(ctx)}%${RESET}`);

  const limits = data.rate_limits || {};
  for (const [key, label] of [["five_hour", "5h"], ["seven_day", "7d"]]) {
    const lim = limits[key];
    if (!lim || lim.used_percentage == null) continue;
    const used = Number(lim.used_percentage), left = Math.max(0, 100 - used);
    const r = lim.resets_at ? until(lim.resets_at) : "";
    parts.push(`${label} ${colorFor(used)}${bar(used)} ${Math.round(left)}% left${RESET}${r ? ` ${DIM}↻${r}${RESET}` : ""}`);
  }
  if (!Object.keys(limits).length) parts.push(`${DIM}quota n/a${RESET}`);

  const cost = data.cost?.total_cost_usd;
  if (cost != null) parts.push(`session $${cost.toFixed(2)}`);

  const m = monthlyUsage();
  const total = m.input + m.output + m.cache_read + m.cache_write;
  parts.push(`month ${human(total)} tok ${DIM}(out ${human(m.output)}, ${m.msgs} reqs)${RESET}`);

  process.stdout.write(parts.join(` ${DIM}│${RESET} `) + "\n");
});
