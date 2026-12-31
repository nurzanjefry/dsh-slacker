# dsh-slacker coding standard

Version: 1.0.0. Date: 2026-12-31.

This standard applies to every file in this folder. Follow it for new code, scripts, configuration, and documentation. If a rule does not fit the task, say why in the pull request or commit message.

## 1. Principles

- Prefer simple, small, and testable code.
- Keep every artifact in this folder.
- Put no secret in a tracked file.
- Give every change a check.
- Use one primary language for each task.

## 2. Folder layout

| Path | Content |
| --- | --- |
| `AGENTS.md` | Rules for agents that work in this folder |
| `src/` | Shared code modules |
| `scripts/` | Command-line entry points and checks |
| `tests/` | Node.js tests |
| `docs/` | Standards and setup guides |
| `docs/adr/` | Architecture decision records |
| `docs/progress/` | Progress logs, one file per work date |
| `slack-connector/` | DSH configuration-only bundle for the Slack MCP server |
| `slack-app/` | Slack app manifests |
| `package.json` | Project metadata and npm scripts |
| `tmp/` | Scratch and temporary files (ignored by Git) |

Do not add a new top-level folder without an update to this table and `README.md`. Add a local `AGENTS.md` in a subfolder only when the subfolder needs rules that differ from this file.

## 3. File naming

- Use lower-case kebab-case for scripts and folders: `save-token.mjs`, `slack-connector/`.
- Use `UPPER_SNAKE_CASE.md` for documents in `docs/`: `CODING_STANDARD.md`.
- Use `README.md` and `AGENTS.md` for the root files.
- Do not use spaces in file or folder names.
- Use `.mjs` for small zero-dependency Node.js scripts. Use `.ts` when the project has a type check and build step.
- Use `.test.mjs` for test files.

## 4. Encoding and formatting

- Use UTF-8 without BOM.
- Use LF line endings.
- End every file with one newline.
- Do not leave trailing spaces. Markdown hard line breaks are an exception.
- Use 2 spaces for JavaScript, TypeScript, YAML, JSON, and Markdown.
- Use 4 spaces for PowerShell and Python.
- Keep code lines at 100 characters or fewer. Keep Markdown lines at 120 characters or fewer.
- Let `.editorconfig` and the formatter decide whitespace. Do not change whitespace by hand when a formatter exists.

## 5. JavaScript and TypeScript

- Use Node.js 24. This host has Node.js v24.18.1.
- Use ESM only: set `"type": "module"` in `package.json` and use `import` and `export`.
- Prefer TypeScript when the package has a build and type check. Use plain `.mjs` for small helpers with no build step.
- Use `const` by default. Use `let` only when the value changes. Do not use `var`.
- Use strict equality (`===` and `!==`).
- Use the `node:` prefix for built-in modules: `import fs from 'node:fs'`.
- Await every promise. Do not leave an unhandled promise. Catch errors near the action, and add useful context.
- Set a timeout on every network call. Use `AbortSignal.timeout()`.
- Redact token values in logs and error messages. Do not print an environment object that contains secrets.
- Export named functions. Use a default export only when a plugin entry requires it.
- Add a short JSDoc comment when the function contract is not clear from the name and types.
- Start a new dependency only when the standard library or an existing dependency cannot do the work. Pin the version and commit the lockfile when the package has one.
- When a code package exists, add Prettier and ESLint (flat config). Use 2 spaces, single quotes, semicolons, and trailing commas. Add `lint`, `format`, and `test` scripts to `package.json`.

## 6. PowerShell

- Use PowerShell 7 or later.
- Start scripts with `Set-StrictMode -Version Latest` and `$ErrorActionPreference = 'Stop'`.
- Use approved verbs for function names.
- Add `-ErrorAction Stop` to cmdlets that support it when a failure must stop the script.
- Quote every path that can contain spaces. Build paths with `Join-Path`.
- Do not use `Invoke-Expression` or run untrusted text as code.
- Write text files with `Set-Content -Encoding utf8NoBOM`. Do not let PowerShell change the encoding of a file it only reads.
- Do not put a secret in a script or in command history.

## 7. Python

Use Python only when a task needs it.

- Use Python 3.12 or later.
- Create the virtual environment in `.venv/` inside this folder. Do not install packages globally.
- Use 4 spaces, type hints on public functions, and `pathlib` for paths.
- Use `subprocess.run(..., check=True)`. Do not use a bare `except:`.
- Format with Ruff or Black when the tool is available. Keep pinned requirements in `requirements.txt`.

## 8. YAML and JSON

- Use 2 spaces. Do not use tab characters.
- Quote values that contain `:`, `${...}`, or a leading special character.
- In DSH patch files, keep row ids stable. Use `mcp-server-<name>` for a server row. Keep `serverName` in `[A-Za-z0-9_-]{1,32}`.
- Do not put a secret value in YAML or JSON. Use a `${credential:NAME}` reference.
- Do not use trailing commas in JSON.

## 9. Markdown and documentation

- Use sentence-case headings.
- Use one H1 per document.
- Put one blank line around headings, lists, tables, and code fences.
- Give every code fence a language name.
- Use relative links to files in this folder.
- Put the result first, then the steps, then the limits.
- Update `README.md` and the related guide when behavior changes.
- Write with the rules in `docs/COMMUNICATION_STANDARD.md`.
- Do not include a token, a password, or personal data in an example.

## 10. Security and secrets

- Store a secret only in the DSH credential store (`~/.dsh/.credentials.yaml`; on Windows: `C:\Users\<you>\.dsh\.credentials.yaml`) or in a local `.env` file that Git ignores.
- Reference a stored secret with `${credential:NAME}`.
- Request the minimum Slack scopes that the task needs. Read `docs/SLACK_SETUP.md` for the scope list.
- If a token leaks, revoke it in the Slack app and store a new token.
- Do not paste a secret into a commit, a log, an issue, or a third-party chat.
- Do not echo a token value in a reply. If the user pastes a token, save it and confirm only that it is saved.
- Run `git diff --staged` before each commit. Check that it has no secret, no `tmp/` file, and no scratch file.

## 11. Testing and verification

- Run the script or tool after you change it.
- Add a repeatable check in `scripts/` when the check can run again. Example: `scripts/check-slack.mjs`.
- Report the command you ran, the result, and what stays unverified.
- Do not report success when a check failed, or when you skipped a check without a reason.

## 12. Git

- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
- Write the subject in the imperative mood and keep it at 72 characters or fewer. Put a blank line before the body.
- Make one logical change per commit.
- Do not commit `tmp/`, `node_modules/`, `.env`, a token, or a scratch file.
- Rebase or merge the remote commits before a push when the remote has new commits.
- Do not force push `main` unless the user asks for it.

## 13. DSH bundle rules

- A bundle is a package with `dsh.bundle.patch` in `package.json` and a `cordis.patch.yml` file.
- A configuration-only bundle needs no JavaScript. This project uses one for the Slack MCP server row.
- Keep the row id `mcp-server-<serverName>` and keep `serverName` unique in the profile.
- Install a bundle with `plugin_manager` action `install_bundle`, or with **Plugins** in the DSH UI. Do not edit the profile `package.json` or `cordis.patch.yml` by hand.
- A change to a row config reloads live. A change to module code needs a new module URL or a DSH restart.
- Do not change a profile, a preset, or global memory unless the user asks for it.

## 14. Decisions, progress logs, and agent rules

- Record each architecture or tool choice in `docs/adr/`. Copy `docs/adr/0000-template.md` and use the next number. Include Status, Context, Decision, Consequences, and Alternatives.
- Record each work session in `docs/progress/YYYY-MM-DD.md`. Add four sections: Done, Decisions, Next steps, and Blockers. Append to the same file if it exists for that date.
- Add a local `AGENTS.md` in a subfolder only when the subfolder needs rules that differ from this file. Keep it short. Local rules override this file for that subfolder.
- Update `README.md`, this layout table, and the related guide when you add a folder, a script, or a command.

## 15. Definition of done

- [ ] The change is in this folder.
- [ ] The change has no secret and no temporary file.
- [ ] The code runs on the stated runtime.
- [ ] The related documents are current.
- [ ] An ADR records each new architecture or tool decision.
- [ ] The progress log for today is current.
- [ ] `AGENTS.md`, or a local `AGENTS.md`, is current when the scope or the rules change.
- [ ] The check ran, and the result is reported.
- [ ] The commit is pushed when the user asked for a push.
