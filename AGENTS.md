# Plan Lah! development instructions

Read [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for intended requirements and [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for the local comparison. Inspect current code before editing. Cloud verification and commit titles do not establish local behavior. Later Phase 2 rules supersede earlier MVP rules where they differ. Keep aspirational features separate from current scope.

## Working safely

- Confirm the checkout with pwd, git rev-parse --show-toplevel, git status -sb and git remote. Avoid exposing credentials. Work in this repository. Preserve teammate edits, local settings, Git metadata, remotes, Netlify configuration and existing lockfile changes. Avoid importing Cloud copies, creating replacement repositories or generating archives.
- Run app commands from plan-lah/ with Node 22.12+ and npm. Install with npm ci when needed. Preview with npm run dev and check production with npm run build after application edits.
- Use free services only. Keep GEMINI_API_KEY and optional GEMINI_MODEL server-side. VITE_LIVE_AI is a public opt-in flag. Preserve mock development and no-key fallback. Never log or commit secrets.
- Keep scoring deterministic. Share rules between draft checks, grading and ideal-route search. Protect existing browser saves and unlocks when changing persisted state.
- Test affected flows locally, including reload, keyboard sorting, mobile layout and fallback play. Use the handover acceptance cases as features land. Report missing or untested paths accurately.
- Let the owner preview and test locally before committing or pushing. Await explicit authorization for each. Never force-push.

## Documentation upkeep

Update IMPLEMENTATION_STATUS.md alongside changes to behavior, gaps and verification. Preserve the original handover in PROJECT_CONTEXT.md and append dated, owner-approved requirement changes when needed. Update this file when workflow or project conventions change. Keep links current and distinguish inspected code from tests actually run.
