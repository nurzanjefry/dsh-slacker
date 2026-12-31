# dsh-slacker workspace instructions

This folder is the whole working area for the dsh-slacker project.

## Folder and artifact rules

- Work only in this folder: `C:\Users\nurza\Documents\04-Personal\06-Project\dsh-slacker`.
- Do not use a temporary workspace or another folder for project work.
- Save every deliverable in this folder: code, docs, config, manifests, and exports.
- Scratch and temporary files are the only exception. Put them in `tmp/`. Do not commit them.
- Do not write project artifacts to `%TEMP%`, the DSH install directory, or another project.

## Project structure

| Path | Purpose |
| --- | --- |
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

## Extending this project

- Put shared code in `src/`. Put a runnable entry point in `scripts/`.
- Add a test in `tests/` for each new module or check. Run `npm test`.
- Record each architecture or tool choice in `docs/adr/`. Copy `docs/adr/0000-template.md` and use the next number.
- Record each work session in `docs/progress/YYYY-MM-DD.md`. Add Done, Decisions, Next steps, and Blockers.
- Add a local `AGENTS.md` in a subfolder only when that subfolder needs rules that differ from this file. Keep it short. Local rules override this file for that subfolder.
- Update `README.md` and the layout table in `docs/CODING_STANDARD.md` when you add a folder, a command, or a standard.
- For a new DSH bundle, follow `docs/CODING_STANDARD.md` section 13.

## Communication

- Write to the user and in project documentation with ASD-STE100 (Simplified Technical English) and ISO 24495-1:2023 (Plain language) principles.
- Read `docs/COMMUNICATION_STANDARD.md` for the rules.
- Always write to the user in English unless the user asks for another language.

## Coding

- Follow `docs/CODING_STANDARD.md`.
- Primary language: TypeScript or Node.js ESM. Node.js 24 is installed.
- PowerShell 7 is the shell on this host.

## Checks

- `npm test`: runs the tests in `tests/`. No token is needed.
- `npm run check:slack`: starts the Slack MCP server and prints its tool list. It needs the Slack token in the credential store.

## Secrets

- Never commit Slack tokens, API keys, or other secrets.
- The Slack bot token is stored in the DSH credential store: `C:\Users\nurza\.dsh\.credentials.yaml`, under `refs`, as `SLACK_MCP_XOXB_TOKEN`.
- Reference the token with `${credential:SLACK_MCP_XOXB_TOKEN}`. Do not write the token value in this folder.
- Do not echo token values in replies, logs, or commands.

## Slack connection

- The Slack MCP server is the local bundle `slack-connector/` installed in the DSH desktop profile.
- The profile row id is `mcp-server-slack` and the server name is `slack`.
- Tools appear as `mcp__slack__<tool>` after the token is valid.
- Setup guide: `docs/SLACK_SETUP.md`.

## Global memory

- The user's global communication preference is saved in `C:\Users\nurza\.dsh\AGENTS.md`.
