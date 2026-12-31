# Slack setup guide

This guide connects Slack to DeepSeek Harness (DSH) on this Windows machine.

## Result

When the setup is complete, DSH has Slack tools with names like `mcp__slack__channels_list`. The tools read channels, messages, threads, and users. Message posting is off by default.

## How the connection works

1. The DSH desktop profile loads the local bundle `slack-connector/`.
2. The bundle adds the profile row `mcp-server-slack` with server name `slack`.
3. DSH starts `npx -y slack-mcp-server@1.3.0 --transport stdio` for the row.
4. The row passes the bot token from the DSH credential store as `SLACK_MCP_XOXB_TOKEN`.
5. The Slack MCP server calls the Slack Web API with that token.

The row uses the reference `${credential:SLACK_MCP_XOXB_TOKEN}`. The token value is not in this folder.

## Requirements

- A Slack workspace. The Free plan works, with limits that are listed below.
- Permission to create and install a Slack app. A workspace owner or admin can restrict app installs. If the install is blocked, ask an owner or admin.
- DSH `0.4.0-rc.2` (desktop profile). The connector bundle declares `engines.dsh` as `^0.4.0-rc.2`.
- Node.js with `npx` on `PATH`. This host has Node.js v24.18.1 and `npx` 12.0.2 (checked).
- Internet access. The first start downloads the Slack MCP server package.

## Steps

### Step 1: Create the Slack app

1. Open <https://api.slack.com/apps>.
2. Select **Create New App** > **From a manifest**.
3. Select your workspace.
4. Paste the full content of `slack-app/manifest.json` in the **JSON** tab. If you prefer YAML, paste `slack-app/manifest.yml` in the **YAML** tab. Do not paste the file path or the link.
5. Select **Create**.

The manifest sets the app name **DSH Connector** and the bot name **DSH**. It requests these bot scopes: `channels:history`, `channels:read`, `channels:join`, `groups:history`, `groups:read`, `im:history`, `im:read`, `im:write`, `mpim:history`, `mpim:read`, `mpim:write`, `users:read`, `chat:write`, `reactions:write`, and `usergroups:read`.

If Slack shows **We can't translate a manifest with errors**, use the JSON file and the JSON tab. Paste the full file with no edits. If the error stays, send the red error text under the message.

### Step 2: Install the app and copy the bot token

1. Open **OAuth & Permissions** in the app settings.
2. Select **Install to Workspace** > **Allow**.
3. Copy the **Bot User OAuth Token**. It starts with `xoxb-`.

Do not copy the user token for this bot setup. Keep the token private.

### Step 3: Invite the bot to channels

The bot sees only conversations that it is a member of.

- For a public or private channel, type `/invite @DSH` in the channel.
- For a direct message, open a DM with the bot **DSH** and send one message.

### Step 4: Store the token in the DSH credential store

The credential store already has a placeholder entry `SLACK_MCP_XOXB_TOKEN: xoxb-REPLACE_ME`. Replace that value with your real bot token. The Slack app manifest does not hold a token. Slack issues the token after you install the app.

Use one of these options.

**Option A (agent):** Paste the token to the agent in this conversation. Ask: "Save this as the Slack bot token." The agent writes it to the credential store and does not echo it.

**Option B (manual):** Open `C:\Users\nurza\.dsh\.credentials.yaml` in a text editor. Find the `SLACK_MCP_XOXB_TOKEN: xoxb-REPLACE_ME` line under `refs:` and replace `xoxb-REPLACE_ME` with your real bot token. Keep the two spaces of indentation. A copy of the shape is in `docs/credentials.example.yaml`.

Save the file. DSH watches this file and reloads it. The Slack server row retries when the value changes.

Until you replace the placeholder, the Slack row stays disconnected and reports an authentication error. That is expected.

Do not commit the token. Do not put the token in this folder.

### Step 5: Verify the connection

From this folder, run:

```powershell
npm run check:slack
```

The check reads the token from the credential store. It prints the server name, the protocol version, the tool count, and the tool names. It does not print the token.

The first run can take longer because `npx` downloads the server package.

You can also ask DSH: "List the Slack channels." DSH calls `mcp__slack__channels_list`.

## Enable message posting (optional)

Posting is off by default for safety. The tool `conversations_add_message` is hidden until you enable it.

**Option A (DSH UI):** Open **Plugins** > **Connectors** > row **slack** > **Edit**. Add the environment variable `SLACK_MCP_ADD_MESSAGE_TOOL` with value `true`, or with a comma-separated list of channel IDs such as `C01234567,C76543210`. Save.

**Option B (bundle file):** Add this line to the `env:` block of `slack-connector/cordis.patch.yml`:

```yaml
          SLACK_MCP_ADD_MESSAGE_TOOL: 'true'
```

Then reload the bundle. Ask the agent to run the bundle through `plugin_manager` with action `set_plugin` and `enabled: true`.

Use a channel ID list when the bot must post only to selected channels.

## Free plan limits

- Slack Free shows only messages and files from the last 90 days. Search covers only that window.
- A bot token cannot use `search.messages`. The tool `conversations_search_messages` is not available with a bot token.
- The bot sees only channels and conversations that it joined.
- App installation can be restricted by workspace policy.

## Available tools

The exact list is in the output of `npm run check:slack`. Common tools are:

| Tool | Purpose |
| --- | --- |
| `channels_list` | List channels |
| `conversations_history` | Read messages in a channel or DM |
| `conversations_replies` | Read a thread |
| `conversations_unreads` | List unread messages |
| `users_search` | Find users |
| `usergroups_list` | List user groups |
| `reactions_add`, `reactions_remove` | Add or remove a reaction |
| `conversations_add_message` | Post a message (off by default) |

In DSH, the tool names have the prefix `mcp__slack__`. Example: `mcp__slack__channels_list`.

## Troubleshooting

| Symptom | Likely cause | Action |
| --- | --- | --- |
| No `mcp__slack__` tools | Row is off, or the credential is missing | Open **Plugins** > **Connectors** and check the row **slack**. Check the token in the credential store. |
| `invalid_auth` | Token is wrong, revoked, or has a space | Copy the Bot User OAuth Token again. Save it again. |
| `missing_scope` | A scope is missing | Add the scope in **OAuth & Permissions**. Reinstall the app. Copy the new token if it changed. |
| `not_in_channel` | The bot is not in the channel | Run `/invite @DSH` in the channel. |
| `npx` is not found | Node.js is not on `PATH` | Install Node.js or add it to `PATH`. |
| First start times out | `npx` is still downloading | Wait, then retry. The row has a 60-second startup timeout. |
| `conversations_search_messages` is missing | Bot token cannot search | Use a user token (see below), or do not use search. |

## Switch to a user token (optional)

A user token acts as you. It can search messages and read your DMs. It has broader access, so use it only when you need it.

1. Create the app from `slack-app/manifest-user-token.yml`.
2. Install the app. Copy the **User OAuth Token** (`xoxp-...`).
3. Store it in the credential store as `SLACK_MCP_XOXP_TOKEN`.
4. Change the row environment variable to `SLACK_MCP_XOXP_TOKEN: '${credential:SLACK_MCP_XOXP_TOKEN}'`. Ask the agent to change `slack-connector/cordis.patch.yml` and reload, or use the Connectors form.
5. Run `npm run check:slack` again.

## Remove the connection

1. In DSH, open **Plugins** and remove the bundle **Slack MCP** (`@local/dsh-slack-mcp`), or ask the agent to run `plugin_manager` action `remove_bundle`.
2. In Slack, revoke the token in the app settings.
3. Remove `SLACK_MCP_XOXB_TOKEN` from the credential store.

## Security notes

- The token is a secret. Store it only in the DSH credential store.
- Request only the scopes that the task needs. Remove a scope when you do not need it.
- If the token leaks, revoke it in Slack and create a new token.
- Do not paste the token into a Git commit, an issue, a screenshot, or a third-party chat.

## Why not the official Slack MCP server?

DSH has a Connections page that supports OAuth MCP servers with a public client ID. Slack's official MCP server at `https://mcp.slack.com/mcp` requires a client secret and does not support dynamic client registration. DSH does not support a Slack-style OAuth client secret. The Slack MCP server over stdio with a bot token is the supported route for this setup. See `docs/adr/0001-slack-mcp-stdio-bot-token.md`.
