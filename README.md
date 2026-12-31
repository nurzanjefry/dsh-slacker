# dsh-slacker

Connect Slack to DeepSeek Harness (DSH) with Slack's official Web API and Socket Mode. This repo contains our own DSH plugin, the Slack app manifests, the setup guide, tests, and project standards.

- **No third-party Slack package.** The plugin uses Node.js built-ins (`fetch`, `WebSocket`) to call the official Slack Web API and Socket Mode endpoints. It has no npm dependencies.
- **MIT licensed**: fork it, copy it, change it, and share it. See [LICENSE](LICENSE).
- Requires DSH `0.4.0-rc.2` or a compatible 0.4.x release. The bundle declares `engines.dsh: ^0.4.0-rc.2`.
- You supply your own Slack app and tokens. No token is in this repo.

## Status

| Item | State |
| --- | --- |
| Slack plugin | `slack-connector/`, row `slack-bridge`, zero npm dependencies |
| DSH → Slack tools | `slack_channels`, `slack_history`, `slack_replies`, `slack_send`, `slack_users`, `slack_list_items`, `slack_list_add_item`, `slack_list_update_item`, `slack_list_delete_item`, `slack_files_list`, `slack_file_get`, `slack_upload`, `slack_health` |
| Slack → DSH | Socket Mode: `@DSH` mentions and DMs wake the `slack-bridge` session. A "DSH is working..." message appears at once and streams the reply into the thread |
| Slack bot token | Stored in the DSH credential store; verified |
| Slack App token | App-level token rotation is on: store the `xoxe.xapp-...` token, its refresh token, and the app Client ID/Secret. The plugin refreshes it automatically |
| Coding standard | [docs/CODING_STANDARD.md](docs/CODING_STANDARD.md) |
| Communication standard | [docs/COMMUNICATION_STANDARD.md](docs/COMMUNICATION_STANDARD.md) |
| Decisions | [docs/adr/README.md](docs/adr/README.md) |
| Progress logs | [docs/progress/README.md](docs/progress/README.md) |
| License | [MIT](LICENSE) |
| DSH version tested | `0.4.0-rc.2` (desktop profile) |

## Quick start

1. Create or update the Slack app from `slack-app/manifest.yml` (YAML) or `slack-app/manifest.json` (JSON) at <https://api.slack.com/apps>. The manifest includes Socket Mode, the `app_mention` and `message.im` events, and the `app_mentions:read` scope.
2. Install the app to your workspace and copy the Bot User OAuth Token (`xoxb-...`).
3. Store the bot token as `SLACK_MCP_XOXB_TOKEN` in the DSH credential store.
4. For two-way chat: turn on Socket Mode in the app, create an App-Level Token with `connections:write`, and store it as `SLACK_MCP_APP_TOKEN` (replace `xapp-REPLACE_ME`).
5. Invite the bot to channels with `/invite @DSH`, or open a DM with it.
6. Ask DSH to run `slack_health`. Mention `@DSH` in Slack or send a DM to test two-way chat.

Easy start: double-click **Start Slack Bot** on the Desktop, or `Start-Slack-Bot.cmd` in this folder. The script checks the Slack credentials and starts DSH; the bot connects inside DSH.

Full steps: [docs/SLACK_SETUP.md](docs/SLACK_SETUP.md). Slack manifest help: [slack-app/README.md](slack-app/README.md).

### Reference URLs (for sharing)

- Repository: <https://github.com/nurzanjefry/dsh-slacker>
- Manifest YAML (paste in the YAML tab): <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/slack-app/manifest.yml>
- Manifest JSON (paste in the JSON tab): <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/slack-app/manifest.json>
- Setup guide: <https://github.com/nurzanjefry/dsh-slacker/blob/main/docs/SLACK_SETUP.md>

Slack needs the manifest **content**. Open the raw link, copy all of it, and paste it in the manifest box.

## How to use

- **Slack to DSH:** in Slack, mention the bot in a channel or send it a DM. Its handle on this host is `dsh_agent`; the manifest sets the display name **DSH**. DSH answers in the same thread. DSH must stay open.
- **DSH to Slack:** ask in DSH, for example "List the Slack channels", "Read the last 20 messages in #ai-webteam-file", or "Reply in that thread: ...".
- **Check:** run `slack_health` in DSH. It shows `socketMode: connected` when two-way chat works.
- **Stop:** close DSH, or turn off the **Slack (official API)** plugin in **Plugins**.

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
| `slack-connector/` | DSH Host plugin and bundle for Slack (official Web API + Socket Mode) |
| `slack-app/` | Slack app manifests and [how to use them](slack-app/README.md) |
| `Start-Slack-Bot.cmd` | Clickable start script: checks credentials and starts DSH |
| `package.json` | Project metadata and npm scripts |
| `tmp/` | Scratch and temporary files (not committed) |

## Checks

```powershell
npm test
npm run check:slack
```

`npm test` needs no token. `npm run check:slack` calls the official Slack Web API `auth.test` and `conversations.list` with the stored bot token.

## Fork or copy

1. Fork this repo on GitHub, or select **Code** > **Download ZIP**.
2. Create your own Slack app from `slack-app/manifest.json` (or `manifest.yml`).
3. Install the app to your workspace. Store your own bot token as `SLACK_MCP_XOXB_TOKEN` in the DSH credential store, and the App token as `SLACK_MCP_APP_TOKEN`. Never commit a token.
4. Install the bundle from `slack-connector/` with the DSH plugin manager (**Plugins** > **Add plugin**), or ask your DSH agent to run `plugin_manager` action `install_bundle` with the absolute path of that folder.
5. Change `cwd` in `slack-connector/cordis.patch.yml` to your project folder, then reload the bundle.
6. Follow [docs/SLACK_SETUP.md](docs/SLACK_SETUP.md).

## License

MIT. See [LICENSE](LICENSE). You can use, copy, modify, merge, publish, distribute, sublicense, and sell this project. Keep the copyright and permission notice in all copies. The project comes with no warranty.

Slack and the Slack API terms belong to Salesforce, Inc. This project is not an official Slack product. It calls the public Slack Web API and Socket Mode with your own Slack app.

## Scope rules

- Work only in this folder.
- Save every artifact in this folder.
- Put scratch and temporary files in `tmp/`. Do not commit them.
