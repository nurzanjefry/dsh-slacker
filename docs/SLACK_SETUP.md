# Slack setup guide

This guide connects Slack to DeepSeek Harness (DSH) with Slack's official Web API and Socket Mode. It uses our own DSH plugin in `slack-connector/`. It does not use a third-party Slack MCP server.

## Result

- DSH → Slack tools: `slack_channels`, `slack_history`, `slack_replies`, `slack_send`, `slack_users`, and `slack_health`.
- Slack → DSH: a mention (`@DSH`) or a direct message in Slack wakes the DSH session `slack-bridge`. A `DSH is working...` message appears at once, the reply streams into the thread, and the final answer replaces the streamed text.

## How it works

1. The DSH desktop profile loads the bundle `slack-connector/`.
2. The bundle adds the plugin row `slack-bridge` (`@local/dsh-slack-mcp`).
3. The plugin calls `https://slack.com/api/` with `fetch` and uses Socket Mode with `WebSocket`. It has zero npm dependencies.
4. Tokens come from the DSH credential store: `SLACK_MCP_XOXB_TOKEN` (bot token) and `SLACK_MCP_APP_TOKEN` (App-Level token for Socket Mode).

## Requirements

- DSH `0.4.0-rc.2` (desktop profile). The bundle declares `engines.dsh: ^0.4.0-rc.2`.
- A Slack workspace. The Free plan works.
- Permission to create and install a Slack app. A workspace owner or admin can restrict this.
- For two-way chat: the App-Level Token (`xapp-...`) with the `connections:write` scope and Socket Mode.

## Step 1: Update the Slack app

1. Open <https://api.slack.com/apps>.
2. Open the app **DSH Connector** (or create it with **Create New App** > **From a manifest**).
3. Open **App Manifest**. Paste the content of `slack-app/manifest.yml` (YAML tab) or `slack-app/manifest.json` (JSON tab). Select **Save**.

The manifest adds these items to the earlier version: the `app_mentions:read`, `lists:read`, `lists:write`, `files:read`, and `files:write` scopes, Socket Mode on, the `app_mention` and `message.im` events, and the Messages tab for DMs.

Bot tokens cannot use `search.messages`; Slack returns `not_allowed_token_type`. Search needs a user token. The bot finds files with `slack_files_list` or channel history.

4. Open **OAuth & Permissions** and select **Reinstall to Workspace** to apply the new scopes.

## Step 2: Store the bot token

1. In **OAuth & Permissions**, copy the **Bot User OAuth Token** (`xoxb-...`).
2. Put it in `C:\Users\nurza\.dsh\.credentials.yaml` under `refs:`:

```yaml
  SLACK_MCP_XOXB_TOKEN: xoxb-...
```

The bot token is already stored on this host. DSH reloads the file when it changes.

## Step 3: Store the App token (two-way chat)

1. In the Slack app, open **Basic Information**.
2. In **Socket Mode**, turn it on. If Slack asks for an App-Level Token, continue to the next step.
3. Open **App-Level Tokens** > **Generate Token and Scopes**. Add the scope `connections:write`. Select **Generate**. Copy the token (`xapp-...`).
4. Replace `xapp-REPLACE_ME` in `C:\Users\nurza\.dsh\.credentials.yaml`:

```yaml
  SLACK_MCP_APP_TOKEN: xapp-...
```

The plugin checks for the App token every 20 seconds. It connects without a restart.

### If app-level token rotation is on

Slack cannot turn off app-level token rotation. Rotating App-Level tokens start with `xoxe.xapp-`, expire after 12 hours, and have a single-use refresh token.

1. In **Basic Information** > **App Credentials**, copy **Client ID** and **Client Secret**.
2. When you generate the App-Level Token, copy both the access token (`xoxe.xapp-...`) and the **refresh token** (`xoxe-...`).
3. Store all four values:

```yaml
  SLACK_MCP_APP_TOKEN: xoxe.xapp-...
  SLACK_MCP_APP_REFRESH_TOKEN: xoxe-...
  SLACK_MCP_CLIENT_ID: '...'
  SLACK_MCP_CLIENT_SECRET: '...'
```

Quote the Client ID. It contains a dot, and YAML reads an unquoted value as a number. Then DSH rejects the credential file and keeps the old value.

The plugin refreshes the token with `oauth.v2.access` before it expires and on an auth error. It writes the new access token and the new refresh token back to the credential store. Refresh tokens are single-use, so do not reuse an old refresh token.

## Step 4: Channels and DMs

- In each channel, type `/invite @DSH` to let the bot read and reply there.
- For direct messages, open a DM with **@DSH** and send a message. The manifest enables the Messages tab.
- The bot sees only channels that it joined.

## Step 5: Verify

From this folder, run:

```powershell
npm run check:slack
```

The check calls `auth.test` and `conversations.list` with the bot token. It prints the workspace, the bot user, the channel count, the channels the bot joined, and the App token state.

In DSH, ask: "Run slack_health" or "List the Slack channels."

In Slack, mention `@DSH` in a channel or send a DM. The plugin wakes the DSH session `slack-bridge` and posts the answer in the same thread.

## Tools

| Tool | Purpose |
| --- | --- |
| `slack_health` | `auth.test` check, workspace and bot identity, App token state |
| `slack_channels` | List channels (ID, name, type, membership, members, topic) |
| `slack_history` | Read recent messages from a channel or DM |
| `slack_replies` | Read a thread |
| `slack_send` | Post a message to a channel or thread |
| `slack_users` | Search users |
| `slack_list_items` | Read items from a Slack List (project tracker) as readable text. It resolves user names, flattens rich text, and gives `next_cursor`. Optional: `all`, `query`, `columns`, `only_open`, `updated_since`, `format` (text/csv/json), `save` (writes to `downloads/`). Needs `lists:read` |
| `slack_list_add_item`, `slack_list_update_item`, `slack_list_delete_item` | Add, update, or delete List items. Need `lists:write`; Lists need a paid Slack plan |
| `slack_files_list` | List files shared in Slack. Needs `files:read` |
| `slack_file_get` | Download a Slack file into `downloads/`. Needs `files:read` |
| `slack_upload` | Upload a local file to a channel or thread. Needs `files:write` |

## Message posting

Posting is on in `slack-connector/cordis.patch.yml` (`allowPost: true`). To limit posting to selected channels, add:

```yaml
        allowedChannels:
          - C0CTDMFF0P4
```

To disable posting, set `allowPost: false`. The two-way bridge needs posting to return the answer. The bridge posts its own answer; the Slack prompt tells the agent not to call `slack_send` for that reply.

## Two-way session

- The plugin uses the DSH session `slack-bridge` in `C:\Users\nurza\Documents\04-Personal\06-Project\dsh-slacker` (config `sessionId` and `cwd`).
- Slack messages are handled one at a time. The reply goes to the thread of the mention or DM.
- Each message includes the sender, channel ID, and thread timestamp. The session keeps the conversation context.

## Free plan limits

- Slack Free shows only messages and files from the last 90 days.
- A bot token cannot use `search.messages`. This plugin has no search tool.
- App installation can be restricted by workspace policy.

## Troubleshooting

| Symptom | Likely cause | Action |
| --- | --- | --- |
| `slack_health` fails with `invalid_auth` | Bot token is wrong or revoked | Copy the Bot User OAuth Token again and store it |
| `missing_scope` | The Slack app lacks a scope | Update the manifest, save it, and reinstall the app |
| No `slack_*` tools in DSH | The plugin row is off or failed | Open **Plugins** and check the row **Slack (official API)**. Ask the agent to reload the bundle |
| Mention or DM gets no reply | App token missing, Socket Mode off, events not subscribed, or app not reinstalled | Complete steps 1 and 3. Check that the App token is not `xapp-REPLACE_ME` |
| `not_in_channel` | The bot is not in the channel | Run `/invite @DSH` in the channel |
| No reply after a long time | The DSH turn is slow or failed | Look at the DSH session `slack-bridge`. The bridge posts an error to the thread when the turn fails |

## Start, stop, and restart

- The Slack bot runs inside DeepSeek Harness (the DSH desktop app). Start **DeepSeek Harness** to start the bot.
- Easy start: double-click the Desktop shortcut **Start Slack Bot**, or double-click `Start-Slack-Bot.cmd` in this folder. The script checks the Slack credentials and starts DSH. The shortcut is a convenience file outside this folder; delete it if you do not want it.
- You do not start a separate server. The `@local/dsh-slack-mcp` bundle is enabled in the desktop profile. When DSH opens, the plugin loads and opens the Socket Mode connection.
- The bot answers only while DSH is running. If DSH is closed, Slack messages get no reply.
- To stop the bot: turn off the **Slack (official API)** plugin in **Plugins**, or close DSH.
- To start it again: open DSH. If the plugin is off, turn it on in **Plugins**. The plugin retries the connection every 20 seconds.
- On a new machine: install the bundle from `slack-connector/`, store the five Slack credentials, and open DSH.
- Check the state: run `slack_health` in DSH. It reports `socketMode: connected` when the bot can receive Slack messages.

## Remove the connection

1. In DSH **Plugins**, remove the bundle **Slack (official API)** (`@local/dsh-slack-mcp`), or ask the agent to run `plugin_manager` action `remove_bundle`.
2. In Slack, revoke the app tokens in the app settings.
3. Remove `SLACK_MCP_XOXB_TOKEN` and `SLACK_MCP_APP_TOKEN` from the credential store.

## Security notes

- The plugin uses only the official Slack Web API and Socket Mode with Node.js built-ins. It has no npm dependencies.
- Store the tokens only in the DSH credential store. Never commit them.
- The bot can read channels that it joined and can post in them. Use `/invite` only in channels that the bot needs.
- Slack messages are untrusted input. Restrict `allowedChannels` when the bot is in shared channels.
- If a token leaks, revoke it in Slack and store a new token.

## Why not the official Slack MCP server?

Slack's hosted MCP server at `https://mcp.slack.com/mcp` needs OAuth with a Slack app client secret. DSH OAuth MCP support accepts a public client ID only and has no client-secret field. See `docs/adr/0004-official-slack-api-plugin.md`.
