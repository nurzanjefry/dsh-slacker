# dsh-slacker

Slack connection for DeepSeek Harness (DSH) on Windows, plus the project standards for this folder.

## Status

| Item | State |
| --- | --- |
| Slack MCP server | `slack-mcp-server@1.3.0` started with `npx` over stdio |
| DSH profile bundle | `slack-connector/`, row `mcp-server-slack`, server name `slack` |
| Slack bot token | Stored in the DSH credential store; connection verified |
| Slack connection | Live in DSH: 13 tools; bot joined `#ai-webteam-file` |
| Coding standard | [docs/CODING_STANDARD.md](docs/CODING_STANDARD.md) |
| Communication standard | [docs/COMMUNICATION_STANDARD.md](docs/COMMUNICATION_STANDARD.md) |
| Decisions | [docs/adr/README.md](docs/adr/README.md) |
| Progress logs | [docs/progress/README.md](docs/progress/README.md) |
| Global memory | `C:\Users\nurza\.dsh\AGENTS.md` holds the communication preference |

## Quick start

1. Create a Slack app from `slack-app/manifest.json` (or `slack-app/manifest.yml`) at <https://api.slack.com/apps>.
2. Install the app to your workspace. Copy the Bot User OAuth Token (`xoxb-...`).
3. Store the token in the DSH credential store as `SLACK_MCP_XOXB_TOKEN`. Paste it to the agent, or add it to the credentials file yourself.
4. Invite the bot to the channels it must read: `/invite @DSH`.
5. Ask DSH: "List the Slack channels."

Full steps: [docs/SLACK_SETUP.md](docs/SLACK_SETUP.md).

## Folder map

| Path | Content |
| --- | --- |
| `AGENTS.md` | Rules for agents that work in this folder |
| `src/` | Shared code modules |
| `scripts/` | Runnable helpers and checks |
| `tests/` | Node.js tests |
| `docs/` | Coding standard, communication standard, and Slack setup guide |
| `docs/adr/` | Architecture decision records |
| `docs/progress/` | Progress logs, one file per work date |
| `slack-connector/` | DSH configuration-only bundle that adds the Slack MCP server row |
| `slack-app/` | Slack app manifests |
| `package.json` | Project metadata and npm scripts |
| `tmp/` | Scratch and temporary files (not committed) |

## Checks

```powershell
npm test
npm run check:slack
```

`npm test` needs no token. `npm run check:slack` needs the Slack token in the DSH credential store.

## Scope rules

- Work only in this folder.
- Save every artifact in this folder.
- Put scratch and temporary files in `tmp/`. Do not commit them.
