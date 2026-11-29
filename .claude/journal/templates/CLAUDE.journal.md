<!-- journal:start (managed by .claude/journal/install.js; edit outside these markers) -->
## Always journal

This project keeps a journal: Claude's durable memory across sessions. `journal/INDEX.md` and `journal/COMPASS.md` are put into context at session start.

1. **On start:** read *Active threads* in `journal/INDEX.md`. Open entries and topics only when needed (follow the breadcrumbs).
2. **While working:** after each meaningful piece of work, decision, discovery or explanation from the human, write an entry in one step:
   ```sh
   node .claude/journal/journal.js new <slug> --type T --importance N --tags a,b [--surprise] [--caused-by <slug-fragment>] [--refs a,b] --body - <<'EOF'
   # Title with the words a future session would search for
   ## What happened
   ## Why
   ## Alternatives considered / rejected
   ## Open threads
   EOF
   ```
   Then run `node .claude/journal/journal.js index`. **Never type entry ids or timestamps**: refer to entries by a slug fragment (`--caused-by`, `trace`)
   or copy ids from `node .claude/journal/journal.js last`. Use `--surprise` when an assumption failed or you were corrected.
   Run `node .claude/journal/journal.js check` before committing.
3. **Before stopping, or when the quota is nearly used up:** update *Active threads* in `journal/INDEX.md` (above the generated marker).
4. Record the *why* and the rejected alternatives, not just the *what*.
5. Never edit `journal/COMPASS.md` without the human's explicit approval.
{{CONSOLIDATION_RULE}}
7. `journal/` is auto-committed by hooks (if enabled). Commit other work as usual.
<!-- journal:end -->
