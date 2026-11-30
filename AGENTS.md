# Repository Guidelines

## Project Structure & Module Organization

This checkout currently contains agent resources rather than application code. `.agents/skills/` holds skill directories and their instructions, references, scripts, and supporting files; `skills-lock.json` records the skill setup. There are no source, test, or asset directories yet. Keep each skill's supporting material within its own directory. If application code is introduced, use clear top-level directories such as `src/`, `tests/`, and `assets/` and update this guide to describe them.

## Build, Test, and Development Commands

No build system, package manifest, or test runner is configured. There are no repository-specific run or test commands at present. When adding executable code, include the relevant manifest and document reproducible setup, build, and test commands here; do not assume a global tool installation.

## Coding Style & Naming Conventions

Follow the conventions of the file type and the surrounding skill. Use descriptive, lowercase kebab-case names for skill and reference files (for example, `environment-configuration.md`). Keep instructions focused, actionable, and consistent with the skill's `SKILL.md`. No formatter or linter is configured; state and use one if code is added.

## Testing Guidelines

There is currently no test suite or coverage requirement. For changes to scripts or future application code, add focused tests alongside the chosen test framework and document the command needed to run them. For documentation-only changes, check links and ensure referenced paths and commands exist.

## Commit & Pull Request Guidelines

This repository has no commit history yet, so no established commit-message convention can be inferred. Use short, imperative summaries (for example, `Document skill setup`). Pull requests should explain the change and its purpose, list any validation performed, and include screenshots only when a visual change makes them useful. Link related issues when available.

## Security & Configuration

Do not commit credentials, tokens, or machine-specific configuration. Keep secrets in environment variables or an approved secret store, and avoid including sensitive values in examples or logs.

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