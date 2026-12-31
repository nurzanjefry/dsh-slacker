// Check the Slack connection with the official Slack Web API. No third-party packages.
// Reads the bot token from the DSH credential store and never prints it.
// Usage: npm run check:slack
import { credentialFilePath, readCredentialRefs } from '../src/credentials.mjs';

const refs = readCredentialRefs();
const token = refs.SLACK_MCP_XOXB_TOKEN;
if (!token || token === 'xoxb-REPLACE_ME') {
  console.error('No Slack bot token in ' + credentialFilePath() + '. Set SLACK_MCP_XOXB_TOKEN under refs:.');
  process.exit(1);
}
async function api(method, params = {}) {
  const body = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch('https://slack.com/api/' + method, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8' },
    body,
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(method + ' failed: ' + (data.error || 'unknown') + (data.needed ? ' needed=' + data.needed : ''));
  return data;
}
try {
  const auth = await api('auth.test');
  console.log('Slack API OK. Team:', auth.team, '(' + auth.team_id + ')', '| Bot user:', auth.user, '(' + auth.user_id + ')');
  const ch = await api('conversations.list', { types: 'public_channel,private_channel', limit: 200, exclude_archived: 'true' });
  const member = (ch.channels || []).filter((c) => c.is_member).map((c) => '#' + c.name + ' (' + c.id + ')');
  console.log('Channels visible:', (ch.channels || []).length, '| Bot is a member of:', member.join(', ') || '(none)');
  const app = refs.SLACK_MCP_APP_TOKEN;
  const appStored = Boolean(app) && app !== 'xapp-REPLACE_ME';
  console.log('Socket Mode App token:', appStored ? 'stored' : 'missing');
  if (appStored && app.startsWith('xoxe.xapp-')) {
    const need = ['SLACK_MCP_APP_REFRESH_TOKEN', 'SLACK_MCP_CLIENT_ID', 'SLACK_MCP_CLIENT_SECRET'].filter((k) => !refs[k] || /REPLACE_ME/.test(refs[k]));
    console.log('Rotating app-level token: refresh setup is', need.length ? 'INCOMPLETE, missing ' + need.join(', ') : 'configured');
  }
} catch (err) {
  console.error('Slack check failed:', String(err.message || err).replace(/xox[a-z]-[A-Za-z0-9-]+/g, '[redacted]'));
  process.exit(1);
}
