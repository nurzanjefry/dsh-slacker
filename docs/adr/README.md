# Architecture decision records

An architecture decision record (ADR) records a decision that affects structure, tools, or process. Write one when you make a choice that is hard to change later, or when a future reader must know why you did not take another path.

## When to write an ADR

- You pick a tool, library, protocol, or service.
- You change the folder structure or the build process.
- You change a standard or a security rule.
- You accept a known limit or risk.

## How to write an ADR

1. Copy `0000-template.md` to `NNNN-short-title.md`. Use the next number, four digits.
2. Set the status: Proposed, Accepted, Deprecated, or Superseded.
3. Fill Context, Decision, Consequences, and Alternatives.
4. Keep it short. Link related files.
5. Do not edit an accepted ADR to change its decision. Write a new ADR and mark the old one Superseded.

## Index

| ADR | Status | Decision |
| --- | --- | --- |
| [0001](0001-slack-mcp-stdio-bot-token.md) | Superseded by ADR 0004 | Slack MCP server over stdio with a bot token |
| [0002](0002-workspace-layout-and-standards.md) | Accepted | Project layout, standards, progress logs, and agent rules |
| [0003](0003-enable-slack-posting.md) | Superseded by ADR 0004 | Enable Slack message posting in the connector bundle |
| [0004](0004-official-slack-api-plugin.md) | Accepted | Official Slack API plugin replaces the third-party MCP server |
