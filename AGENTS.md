# Repository Guidelines

## Project Structure & Module Organization

The application is an npm workspace: `src/frontend/` contains the React client, `src/backend/` contains the Express API and PostgreSQL database code, and `tests/backend/` contains Node's built-in test suite. Project docs and specifications are under `docs/`; `.agents/skills/` contains project skills and `skills-lock.json` records their setup. SQL migrations live in `src/backend/database/migrations/`.

## Build, Test, and Development Commands

Use Node.js 26.13.x and npm. From the repository root, run `npm install`, `npm run dev:frontend`, `npm run dev:backend`, `npm run build`, and `npm test` as appropriate. Database integration tests require an explicitly configured disposable `HIMS_TEST_DATABASE_URL`; without it, the migration integration test is skipped. See `README.md` for Neon environment setup and migration commands.

## Coding Style & Naming Conventions

Follow the conventions of the file type and the surrounding skill. Use descriptive, lowercase kebab-case names for skill and reference files (for example, `environment-configuration.md`). Keep instructions focused, actionable, and consistent with the skill's `SKILL.md`. No formatter or linter is configured; state and use one if code is added.

## Testing Guidelines

Add focused tests with application changes and document commands. Run `npm test` and `npm run build` for relevant changes. Do not claim a live Neon connection unless a real connection check succeeded. The migration integration test applies and rolls back schema objects; only run it against a disposable test database, never a production branch.

## Commit & Pull Request Guidelines

This repository has no commit history yet, so no established commit-message convention can be inferred. Use short, imperative summaries (for example, `Document skill setup`). Pull requests should explain the change and its purpose, list any validation performed, and include screenshots only when a visual change makes them useful. Link related issues when available.

## Security & Configuration

Do not commit credentials, tokens, or machine-specific configuration. Keep database URLs and other secrets in `.env` locally or an approved backend secret store; never expose them to frontend variables or logs. `DATABASE_URL` is the Neon pooled application URL and remote PostgreSQL URLs must use `sslmode=verify-full`. `DATABASE_MIGRATION_URL` is a direct, unpooled URL for migrations because the migration runner uses session-level advisory locks. Local loopback PostgreSQL URLs may omit TLS. Keep `DB_POOL_MAX` bounded to 1–20 and budget its value across service instances. Use the migration CLI only against an explicitly selected development/test database until production rollout is approved. Review both `up` and destructive `down` SQL before execution; do not run production migrations or destructive database operations without explicit user approval. Neon provider decision and connection workflow are recorded in [ADR-004](docs/decisions/adr-004-neon-postgresql.md).

## Git and Branch Management Policy

The Git repository is already initialized and published on GitHub.

### Branch strategy
- Keep `main` as the stable branch.
- Never implement features, modules, tasks, bug fixes, refactoring, or documentation changes directly on `main`.
- Create a separate local branch for each independently reviewable feature, module, task, bug fix, or change.
- Use descriptive branch names with prefixes:
  - `feature/<name>` for new features/modules
  - `fix/<name>` for bug fixes
  - `refactor/<name>` for refactoring
  - `docs/<name>` for documentation
  - `test/<name>` for testing-related work
  - `chore/<name>` for tooling/configuration
- Use kebab-case for branch names.
- Every new task branch should start from the latest locally available `main`, unless it explicitly depends on unfinished work in another branch.
- Do not switch branches while uncommitted changes exist without first informing me and getting approval.
- Do not delete branches automatically.

### Branch lifecycle
Before starting a task:
1. Inspect `git status`.
2. Identify the current branch.
3. Ensure there are no unexpected uncommitted changes.
4. Switch to the appropriate base branch.
5. Create a new task-specific branch.
6. Confirm the new branch is active.
7. Only then begin implementation.

After completing a task:
1. Run the required tests and checks.
2. Review the changes.
3. Summarize the implementation.
4. Ask for my approval before committing.
5. If I approve, create a local Git commit with a descriptive conventional commit message.
6. Do not merge branches automatically.
7. Do not delete branches automatically.

### Remote restrictions — CRITICAL
- You are authorized to perform local Git operations only.
- NEVER run `git push`.
- NEVER push a branch, commit, tag, or other object to any remote.
- NEVER create, modify, or merge a GitHub pull request.
- NEVER change GitHub repository settings.
- NEVER modify remote branches.
- Do not run destructive Git commands such as `git reset --hard`, `git clean -fd`, or force-push.
- Do not overwrite or discard user changes.
- Do not modify remote configuration.

The GitHub repository is published, but all development, commits, and branches must remain local until I explicitly decide to publish them.

### Reporting
At the end of every task, report:
- Current branch
- Base branch
- Files changed
- Tests performed
- Commit hash if committed
- Whether the changes exist only locally

Never imply that code has been pushed to GitHub.
