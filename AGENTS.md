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
