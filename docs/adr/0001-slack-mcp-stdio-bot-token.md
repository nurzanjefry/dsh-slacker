# 0001: Slack MCP server over stdio with a bot token

- Status: Accepted (posting default changed by ADR 0003)
- Date: 2026-12-31
- Owners: user, DSH agent

## Context

- The user wants Slack connected to DeepSeek Harness (DSH) in this folder.
- DSH has no official Slack connector in its catalog. The catalog lists Notion, Feishu, WeCom, DingTalk, Tencent Meeting, Tencent Docs, and Linear only.
- Slack's official MCP server (`https://mcp.slack.com/mcp`) uses OAuth with a Slack app client ID and client secret. It does not support dynamic client registration.
- DSH OAuth MCP support accepts a public client ID and a scope. It does not accept a client secret (checked in `dsh-mcp-client` 0.4.0-rc.2, `src/oauth-options.ts`).
- The user is on the Slack Free plan and asks for a bot token.
- The host has Node.js v24.18.1 and `npx` 12.0.2. The MCP SDK starts stdio commands with `cross-spawn`, so `npx` works on Windows.
- The Slack MCP server `slack-mcp-server@1.3.0` works with a bot token (`xoxb-`) or a user token (`xoxp-`) and speaks MCP over stdio.

## Decision

- Use the open-source Slack MCP server `slack-mcp-server@1.3.0` through `npx` over stdio.
- Add it to the DSH desktop profile with a configuration-only bundle in `slack-connector/`.
- Use the profile row id `mcp-server-slack` and the server name `slack`.
- Read the bot token from the DSH credential store through `${credential:SLACK_MCP_XOXB_TOKEN}`.
- Keep message posting off by default. Enable it later with `SLACK_MCP_ADD_MESSAGE_TOOL`.
- Store the Slack app manifest in `slack-app/manifest.yml`.

## Consequences

- The user must create and install a Slack app, then invite the bot to channels. Workspace policy can block app installation.
- A bot token cannot use `search.messages`. Free workspaces show only 90 days of history.
- The first start downloads the server package with `npx`. Startup can be slow, so the row uses a 60-second startup timeout.
- The server package version is pinned. An upgrade needs a change to `slack-connector/cordis.patch.yml` and a bundle reload.
- A user token can replace the bot token later. The setup guide has the steps.
- The token is a secret. It stays in `C:\Users\nurza\.dsh\.credentials.yaml` and is not committed.

## Alternatives

- **Official Slack MCP server with OAuth**: rejected. DSH cannot send the client secret that Slack requires, and Slack does not support dynamic client registration.
- **Community Slack MCP server over Streamable HTTP with a bearer token**: possible, but it needs a local long-running process and an API key. The stdio server is simpler for one user on this host.
- **A custom Slack MCP server written for this project**: rejected for now. It adds code to maintain. The existing server covers the common tools. Write a custom server only when a needed tool is missing.
- **Browser session tokens (`xoxc` + `xoxd`)**: rejected. They expire with the browser session and are less secure than an app token.
