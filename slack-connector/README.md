# dsh-slacker Slack plugin

Our own DSH Host plugin for Slack. It uses only the official Slack Web API and Socket Mode. It has zero npm dependencies.

| Field | Value |
| --- | --- |
| Row id | `slack-bridge` |
| Bundle | `@local/dsh-slack-mcp` |
| Entry | `index.js` (`export function apply(ctx, config)`) |
| Tools | `slack_channels`, `slack_history`, `slack_replies`, `slack_send`, `slack_users`, `slack_health` |
| Incoming | Socket Mode: `app_mention` and `message.im` events |
| Secrets | `SLACK_MCP_XOXB_TOKEN` (bot) and `SLACK_MCP_APP_TOKEN` (App-Level) in the DSH credential store |
| DSH session for Slack | `slack-bridge` (config `sessionId` and `cwd`) |

Config fields: `botTokenRef`, `appTokenRef`, `allowPost`, `allowedChannels`, `sessionId`, `cwd`.

Do not edit the DSH profile files by hand. Install the bundle with the DSH plugin manager or with **Plugins** in the DSH UI. See `../docs/SLACK_SETUP.md` for the full setup.
