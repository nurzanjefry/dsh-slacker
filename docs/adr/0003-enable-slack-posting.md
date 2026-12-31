# 0003: Enable Slack message posting in the connector bundle

- Status: Superseded by ADR 0004
- Date: 2026-12-31
- Owners: user, DSH agent

## Context

- The Slack connection worked in read-only mode. The Slack MCP server hides its message tool unless `SLACK_MCP_ADD_MESSAGE_TOOL` is set.
- The user asked to enable the capabilities needed to chat with Slack from DSH.

## Decision

- Set `SLACK_MCP_ADD_MESSAGE_TOOL: 'true'` in the `env` block of `slack-connector/cordis.patch.yml`.
- Keep the token in the DSH credential store as before. The field holds a mode flag, not a secret.
- The tool `mcp__slack__conversations_add_message` is now available. The server lists 14 tools.

## Consequences

- The agent can post messages and thread replies in channels where the bot is a member.
- The setting applies to everyone who installs this bundle. A fork can set a comma-separated channel ID list instead of `true` to limit posting to selected channels.
- Posting is a write action. Ask the user before sending a message to a shared channel.

## Alternatives

- **Keep posting off**: rejected. The user asked to enable what is needed.
- **Restrict to one channel ID list**: possible and safer later. The user can ask to change the value.
