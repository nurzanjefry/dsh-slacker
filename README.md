# dsh-slacker

Connect Slack to DeepSeek Harness (DSH) with Slack's official Web API and Socket Mode. This repository contains a reusable DSH plugin, Slack app manifests, a setup guide, tests, and project standards. Use it with any Slack workspace.

- **No third-party Slack package.** The plugin uses Node.js built-ins (`fetch`, `WebSocket`) to call the official Slack Web API and Socket Mode endpoints. It has no npm dependencies.
- **MIT licensed**: fork it, copy it, change it, and share it. See [LICENSE](LICENSE).
- Requires DSH `0.4.0-rc.2` or a compatible 0.4.x release. The bundle declares `engines.dsh: ^0.4.0-rc.2`.
- Tested on Windows 11 Home Single Language 26H2 (build 26300), with DSH `0.4.0-rc.2` and Node.js 24.18.1. macOS and Linux are not tested.
- You supply your own Slack app and tokens. No token is in this repo.

## What you get

| Item | Detail |
| --- | --- |
| Slack plugin | `slack-connector/` DSH bundle, row `slack-bridge`, zero npm dependencies |
| DSH → Slack tools | `slack_channels`, `slack_history`, `slack_replies`, `slack_send`, `slack_users`, `slack_list_items`, `slack_list_add_item`, `slack_list_update_item`, `slack_list_delete_item`, `slack_files_list`, `slack_file_get`, `slack_upload`, `slack_health` |
| Slack → DSH | Socket Mode: `@DSH` mentions and DMs wake the `slack-bridge` session. A "DSH is working..." message appears at once and streams the reply into the thread |
| Slack credentials | You store your own bot token and App-Level token in the DSH credential store. If app-level token rotation is on, also store the refresh token and app credentials; the plugin refreshes them automatically |
| Setup guide | [docs/SLACK_SETUP.md](docs/SLACK_SETUP.md) |
| Coding standard | [docs/CODING_STANDARD.md](docs/CODING_STANDARD.md) |
| Communication standard | [docs/COMMUNICATION_STANDARD.md](docs/COMMUNICATION_STANDARD.md) |
| Decisions | [docs/adr/README.md](docs/adr/README.md) |
| Progress logs | [docs/progress/README.md](docs/progress/README.md) |
| Platform tested | Windows 11 Home Single Language 26H2 (build 26300, 64-bit). macOS and Linux are not tested |
| DSH version tested | `0.4.0-rc.2` (desktop profile), Node.js 24.18.1 |
| License | [MIT](LICENSE) |

## Quick start

1. Create a Slack app from `slack-app/manifest.yml` (YAML) or `slack-app/manifest.json` (JSON) at <https://api.slack.com/apps>. Copy the manifest **content**, not the URL. See [slack-app/README.md](slack-app/README.md).
2. Install the app to your workspace and copy the **Bot User OAuth Token** (`xoxb-...`).
3. Install the bundle: in DSH open **Plugins** > **Add plugin** and select the `slack-connector/` folder, or ask the DSH agent to run `plugin_manager` action `install_bundle` with the absolute path of that folder. Set `cwd` in `slack-connector/cordis.patch.yml` to your project folder, relative to the `slack-connector/` folder. The default `..` is this repo root. Enable the bundle or reload it.
4. Store the Slack credentials in the DSH credential store (`~/.dsh/.credentials.yaml`; on Windows, `C:\Users\<you>\.dsh\.credentials.yaml`): `SLACK_MCP_XOXB_TOKEN` (bot token) and `SLACK_MCP_APP_TOKEN` (App-Level token with `connections:write` for Socket Mode). Quote the values. If app-level token rotation is on, also store the refresh token, Client ID, and Client Secret; see the setup guide.
5. Invite the bot to a channel with `/invite @DSH`, or open a DM with it.
6. In DSH, run `slack_health` and check `socketMode: connected`. In Slack, mention `@DSH` or send a DM.

Windows quick start: double-click `Start-Slack-Bot.cmd` in this folder. The script checks the Slack credentials and starts DSH. The bot connects inside DSH. You can create a Desktop shortcut to this file if you want. To stop only the Slack bot, double-click `Stop-Slack-Bot.cmd`; DSH stays open. To stop DSH too, close it. On other systems, start DSH directly; macOS and Linux are not tested.

Full steps: [docs/SLACK_SETUP.md](docs/SLACK_SETUP.md). Slack manifest help: [slack-app/README.md](slack-app/README.md).

### Share these links

- Repository: <https://github.com/nurzanjefry/dsh-slacker>
- Manifest YAML (paste in the YAML tab): <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/slack-app/manifest.yml>
- Manifest JSON (paste in the JSON tab): <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/slack-app/manifest.json>
- Setup guide: <https://github.com/nurzanjefry/dsh-slacker/blob/main/docs/SLACK_SETUP.md>
- Start script: <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/Start-Slack-Bot.cmd>
- Stop script: <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/Stop-Slack-Bot.cmd>

Slack needs the manifest **content**. Open a raw link, copy all of it, and paste it in the manifest box.

## How to use

- **Slack to DSH:** in Slack, mention the bot you installed (the manifest sets the display name **DSH**) or send it a DM. DSH answers in the same thread. DSH must stay open.
- **DSH to Slack:** ask in DSH, for example "List the Slack channels", "Read the last 20 messages in #general", or "Reply in that thread: ...".
- **Check:** run `slack_health` in DSH. It shows `socketMode: connected` when two-way chat works.
- **Stop:** run `Stop-Slack-Bot.cmd` on Windows to pause the Slack connection and keep DSH open. To stop DSH too, close it. You can also turn off the **Slack (official API)** plugin in **Plugins**.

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
| `Start-Slack-Bot.cmd` | Windows start script: checks credentials, resumes a Slack pause, and starts DSH if needed |
| `Stop-Slack-Bot.cmd` | Windows stop script: pauses the Slack connection; DSH stays open |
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
3. Install the app to your workspace. Store your own bot token as `SLACK_MCP_XOXB_TOKEN` in the DSH credential store, and the App token as `SLACK_MCP_APP_TOKEN`. For rotating App-Level tokens, also store the refresh token and app credentials. Never commit a token.
4. Install the bundle from `slack-connector/` with the DSH plugin manager (**Plugins** > **Add plugin**), or ask your DSH agent to run `plugin_manager` action `install_bundle` with the absolute path of that folder.
5. Set `cwd` in `slack-connector/cordis.patch.yml` to your project folder, relative to the `slack-connector/` folder (the default `..` is the repo root), then reload the bundle.
6. Follow [docs/SLACK_SETUP.md](docs/SLACK_SETUP.md).

## License

MIT. See [LICENSE](LICENSE). You can use, copy, modify, merge, publish, distribute, sublicense, and sell this project. Keep the copyright and permission notice in all copies. The project comes with no warranty.

Slack and the Slack API terms belong to Salesforce, Inc. This project is not an official Slack product. It calls the public Slack Web API and Socket Mode with your own Slack app.

## Scope rules

- Work only in this folder.
- Save every artifact in this folder.
- Put scratch and temporary files in `tmp/`. Do not commit them.
