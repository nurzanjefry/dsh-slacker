# Slack app manifests

These files create or update the Slack app **DSH Connector**. The manifest defines the scopes, Socket Mode, the events (`app_mention`, `message.im`), the Messages tab, and app-level token rotation.

| File | Use with |
| --- | --- |
| `manifest.yml` | **YAML** tab |
| `manifest.json` | **JSON** tab |

## How to use

1. Open <https://api.slack.com/apps>.
2. Open the app **DSH Connector**, or select **Create New App** > **From a manifest**.
3. Select your workspace.
4. Paste the full content of `manifest.yml` (YAML tab) or `manifest.json` (JSON tab).
5. Select **Create** or **Save**.
6. For a new app, select **Install App** > **Install to Workspace**. For an existing app after a scope change, select **Reinstall to Workspace**.

Paste the **content**, not a URL. Slack does not read a URL in the manifest box.

The manifest enables app-level token rotation. If you create a new app from it, also copy the App-Level refresh token and the app Client ID and Client Secret. See the rotation section in `../docs/SLACK_SETUP.md`.

## Reference URLs

- Repository: <https://github.com/nurzanjefry/dsh-slacker>
- Manifest YAML: <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/slack-app/manifest.yml>
- Manifest JSON: <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/slack-app/manifest.json>
- Setup guide: <https://github.com/nurzanjefry/dsh-slacker/blob/main/docs/SLACK_SETUP.md>
- Start script: <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/Start-Slack-Bot.cmd>
- Stop script: <https://raw.githubusercontent.com/nurzanjefry/dsh-slacker/main/Stop-Slack-Bot.cmd>
