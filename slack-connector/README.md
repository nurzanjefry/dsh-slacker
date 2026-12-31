# Slack MCP connector bundle

This configuration-only DSH bundle adds one server row to the profile.

| Field | Value |
| --- | --- |
| Row id | `mcp-server-slack` |
| Server name | `slack` |
| Transport | `stdio` |
| Command | `npx -y slack-mcp-server@1.3.0 --transport stdio` |
| Credential | `${credential:SLACK_MCP_XOXB_TOKEN}` |
| Tools | `mcp__slack__<tool>` after the token is valid |

Posting is off by default. Set `SLACK_MCP_ADD_MESSAGE_TOOL` in the row config to `true` or to a comma-separated channel list to enable `conversations_add_message`.

Do not edit the DSH profile files by hand. Install the bundle with the DSH plugin manager or with **Plugins** in the DSH UI. See `../docs/SLACK_SETUP.md` for the full setup steps.
