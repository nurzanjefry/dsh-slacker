# dsh-slacker workspace instructions

This folder is the whole working area for the dsh-slacker project.

## Folder and artifact rules

- Work only in this repository folder.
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
| `slack-connector/` | Our DSH Host plugin bundle for Slack (official Web API + Socket Mode) |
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
- `npm run check:slack`: calls the official Slack Web API (`auth.test` and `conversations.list`). It needs the Slack bot token in the credential store.

## Secrets

- Never commit Slack tokens, API keys, or other secrets.
- Slack tokens are stored in the DSH credential store: `~/.dsh/.credentials.yaml` (on Windows: `C:\Users\<you>\.dsh\.credentials.yaml`), under `refs`:
  - `SLACK_MCP_XOXB_TOKEN`: Bot User OAuth Token (`xoxb-...`).
  - `SLACK_MCP_APP_TOKEN`: App-Level Token (`xapp-...`, or rotating `xoxe.xapp-...`) with `connections:write` for Socket Mode.
  - `SLACK_MCP_APP_REFRESH_TOKEN`, `SLACK_MCP_CLIENT_ID`, `SLACK_MCP_CLIENT_SECRET`: needed only when app-level token rotation is on. The plugin refreshes the token with `oauth.v2.access` and writes the new tokens back with `ctx.credentials.set`.
- Quote every Slack value in the credential file. The Client ID contains a dot; an unquoted value becomes a YAML number and DSH rejects the file.
- The plugin reads them with `ctx.credentials.resolve`. Do not write the token values in this folder.
- Do not echo token values in replies, logs, or commands.

## Slack connection

- Slack is our own DSH Host plugin in `slack-connector/` (row `slack-bridge`). It uses only the official Slack Web API and Socket Mode. It has no npm dependencies.
- Tools: `slack_channels`, `slack_history`, `slack_replies`, `slack_send`, `slack_users`, `slack_list_items`, `slack_list_add_item`, `slack_list_update_item`, `slack_list_delete_item`, `slack_files_list`, `slack_file_get`, `slack_upload`, `slack_health`.
- Slack replies stream into the thread: `chat.startStream` / `chat.appendStream` / `chat.stopStream` with `chat.update` for the final text. A placeholder message is the fallback.
- Slack mentions (`app_mention`) and DMs (`message.im`) wake the DSH session `slack-bridge`. The final answer posts in the Slack thread.
- Do not read the Slack tokens from the credential store to call Slack directly in a session. Use the `slack_*` tools. `slack_list_items` returns readable text for all items with a `next_cursor` when more pages exist.
- Setup guide: `docs/SLACK_SETUP.md`.

## Slack workspace resources

- **Project tracker**: Slack List `F0CU88LGTG8` (title "Project tracker") in `#ai-webteam-file` (`C0CTDMFF0P4`). Read it with `slack_list_items`. `slack_files_list` shows it as a file named "Project tracker".
- **Project overview**: Quip file `F0CTHJ8TQ2G` (title "Project overview"). Download it with `slack_file_get`.
- To create a document from the tracker, read the list, then write the file into this repo (for example `downloads/SDLC.md`, which is ignored by Git). Use `slack_upload` to post the file back to Slack.
- Do not ask the user for the list ID when the name is known. Use `slack_files_list` and match the title "Project tracker".

## Global memory

- The user's global communication preference is saved in `~/.dsh/AGENTS.md`.
