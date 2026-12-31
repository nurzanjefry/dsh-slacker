# 0004: Official Slack API plugin replaces the third-party MCP server

- Status: Accepted
- Date: 2026-12-31
- Owners: user, DSH agent

## Context

- ADR 0001 and ADR 0003 used the third-party `slack-mcp-server@1.3.0` through `npx` over stdio.
- The user requires only official Slack APIs and no third-party code or repositories.
- DSH Host plugins run in-process in the DSH Node.js host as ESM modules. A profile plugin resolves only its own dependencies and Node.js built-ins; it does not resolve packages from the DSH installation.
- Node.js 24 provides `fetch` and `WebSocket`. The official Slack Web API and Socket Mode use HTTPS and WebSocket endpoints with bearer tokens.

## Decision

- Remove the `mcp-server-slack` row and the third-party npm server.
- Add our own DSH Host plugin in `slack-connector/index.js` (row `slack-bridge`) with zero npm dependencies.
- Tools: `slack_channels`, `slack_history`, `slack_replies`, `slack_send`, `slack_users`, `slack_health`. Register them with plain tool definitions, not the DSH helper package.
- Two-way chat: use Socket Mode (`apps.connections.open` + `WebSocket`) with the App token, wake the DSH session `slack-bridge` through `ctx.sessionController`, capture the final `assistant/message` from `session/event`, and post it to the Slack thread.
- Read tokens with the DSH credentials service (`ctx.credentials.resolve`) from `SLACK_MCP_XOXB_TOKEN` and `SLACK_MCP_APP_TOKEN`.

## Consequences

- No npm package runs in the DSH host for Slack. The only runtime code is ours plus Node.js built-ins.
- We maintain the Slack API calls, Socket Mode reconnect, and error handling.
- Two-way chat needs the slack app manifest update (Socket Mode, events, `app_mentions:read`) and the App token.
- The Slack app manifest changes; the user must reinstall the app.
- The plugin uses DSH internal services `ctx.tools`, `ctx.credentials`, `ctx.sessionController`, and the `session/event` event. Check these on each DSH upgrade.
- Rotating App-Level tokens (`xoxe.xapp-...`) are supported with `oauth.v2.access`: the plugin saves the new access token and the single-use refresh token to the credential store.

## Alternatives

- **Slack official hosted MCP server with OAuth**: rejected. It needs a client secret, and DSH OAuth MCP accepts a public client ID only.
- **Keep the community MCP server**: rejected. It is third-party code and the user rejects that.
- **Python or Rust sidecar**: rejected. The DSH plugin must be JavaScript; a sidecar adds a process and a bridge. Node.js with the official Slack API endpoints is simpler and has no extra runtime.
- **Official Slack SDK packages (`@slack/web-api`, `@slack/socket-mode`) in the plugin**: not used. They are official, but the raw API needs no dependencies and avoids a package supply chain. The plugin is easy to switch to the SDK later.
