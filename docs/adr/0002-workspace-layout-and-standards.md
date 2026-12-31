# 0002: Project layout, standards, progress logs, and agent rules

- Status: Accepted
- Date: 2026-12-31
- Owners: user, DSH agent

## Context

- The user wants all work and artifacts in this folder, not in a temporary workspace.
- The user asked for a coding standard, progress logs, architecture decision records (ADRs), and an `AGENTS.md` that makes the project easy to extend.
- The user prefers ASD-STE100 and ISO 24495-1:2023 for communication.
- The folder started empty. It must be a place where future DSH plugins, scripts, and docs can live.

## Decision

- Use this layout: `src/` for shared modules, `scripts/` for command-line entry points, `tests/` for Node.js tests, `docs/` for standards and guides, `docs/adr/` for decisions, `docs/progress/` for progress logs, `slack-connector/` and `slack-app/` for the Slack connection, and `tmp/` for scratch files.
- Write the coding standard in `docs/CODING_STANDARD.md` and the communication standard in `docs/COMMUNICATION_STANDARD.md`.
- Put workspace rules in `AGENTS.md`. Put a local `AGENTS.md` in a subfolder only when that subfolder needs different rules.
- Write an ADR for each architecture or tool choice. Write a progress log entry for each work session.
- Save the communication preference in the global DSH memory `C:\Users\nurza\.dsh\AGENTS.md` so that it applies to every workspace.
- Push the project to `https://github.com/nurzanjefry/dsh-slacker` with a `.gitignore` that blocks secrets and scratch files.

## Consequences

- A new project folder, script, or standard must update the layout table in `docs/CODING_STANDARD.md` and `README.md`.
- Each work session has a short progress log. Each decision has one ADR.
- The global memory adds a small amount of text to every DSH session.
- The repository contains no Slack token. The token stays in the DSH credential store.

## Alternatives

- **One flat folder**: rejected. It does not scale when code, tests, and docs grow.
- **A separate docs repository**: rejected. The user wants all artifacts in this folder.
- **No progress log**: rejected. The user asked for progress logs.
