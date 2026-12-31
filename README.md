# dsh-slacker

Connect Slack to DeepSeek Harness (DSH) so your DSH sessions can list channels, read messages and threads, and manage user groups. This repo contains the DSH connector bundle, Slack app manifests, setup guide, tests, and project standards.

- **MIT licensed**: fork it, copy it, change it, and share it. See [LICENSE](LICENSE).
- Requires DSH `0.4.0-rc.2` or a compatible 0.4.x release. The bundle declares `engines.dsh: ^0.4.0-rc.2`.
- You supply your own Slack app and token. No token is in this repo.
- The Slack MCP server is a separate open-source project (`slack-mcp-server`, MIT) that `npx` runs on demand. It is not copied into this repo.

## Status

| Item | State |
| --- | --- |
| Slack MCP server | `slack-mcp-server@1.3.0` started with `npx` over stdio |
| DSH profile bundle | `slack-connector/`, row `mcp-server-slack`, server name `slack` |
| Slack bot token | Stored in the DSH credential store; connection verified |
| Slack connection | Live in DSH: 14 tools; bot joined `#ai-webteam-file`; posting enabled |
| Coding standard | [docs/CODING_STANDARD.md](docs/CODING_STANDARD.md) |
| Communication standard | [docs/COMMUNICATION_STANDARD.md](docs/COMMUNICATION_STANDARD.md) |
| Decisions | [docs/adr/README.md](docs/adr/README.md) |
| Progress logs | [docs/progress/README.md](docs/progress/README.md) |
| Global memory | `C:\Users\nurza\.dsh\AGENTS.md` holds the communication preference |
| License | [MIT](LICENSE) |
| DSH version tested | `0.4.0-rc.2` (desktop profile) |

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

## Fork or copy

1. Fork this repo on GitHub, or select **Code** > **Download ZIP**.
2. Create your own Slack app from `slack-app/manifest.json` (or `manifest.yml`).
3. Install the app to your workspace. Store your own bot token as `SLACK_MCP_XOXB_TOKEN` in the DSH credential store. Never commit the token.
4. Follow [docs/SLACK_SETUP.md](docs/SLACK_SETUP.md).
5. Change the app name and the bot name in the manifest if you want your own names.

The connector bundle installs with the DSH plugin manager: use **Plugins** > **Add plugin** with the `slack-connector/` folder, or ask your DSH agent to run `plugin_manager` action `install_bundle` with the absolute path of that folder.

## License

MIT. See [LICENSE](LICENSE). You can use, copy, modify, merge, publish, distribute, sublicense, and sell this project. Keep the copyright and permission notice in all copies. The project comes with no warranty.

The Slack MCP server started by `npx` is the separate project [`korotovsky/slack-mcp-server`](https://github.com/korotovsky/slack-mcp-server), also MIT licensed. Slack, the Slack logo, and Slack API terms belong to Salesforce, Inc. This project is not an official Slack product.

## Scope rules

- Work only in this folder.
- Save every artifact in this folder.
- Put scratch and temporary files in `tmp/`. Do not commit them.
