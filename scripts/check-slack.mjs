// Live handshake check for the Slack MCP server used by this project.
// The script reads the Slack token from the DSH credential store and never prints it.
// Usage: npm run check:slack
import { spawn, spawnSync } from 'node:child_process';
import { credentialFilePath, readSlackToken, redactSecrets } from '../src/credentials.mjs';

const found = readSlackToken();
if (!found) {
  console.error('No Slack token found in ' + credentialFilePath() + '.');
  console.error('Add SLACK_MCP_XOXB_TOKEN (or SLACK_MCP_XOXP_TOKEN) under refs: in the file.');
  process.exit(1);
}

const childEnv = { ...process.env };
for (const key of Object.keys(childEnv)) {
  if (/^SLACK_MCP_XOX/.test(key) && key !== found.variable) delete childEnv[key];
}
childEnv[found.variable] = found.token;
// Match the connector row: posting is enabled unless the caller overrides it.
childEnv.SLACK_MCP_ADD_MESSAGE_TOOL = process.env.SLACK_MCP_ADD_MESSAGE_TOOL || 'true';

const command = 'npx -y slack-mcp-server@1.3.0 --transport stdio';
const child = spawn(command, { env: childEnv, stdio: ['pipe', 'pipe', 'pipe'], shell: true, windowsHide: true });

let buffer = '';
const pending = new Map();
let stderrText = '';

child.stdout.on('data', (chunk) => {
  buffer += chunk.toString();
  let index;
  while ((index = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (!line) continue;
    try {
      const message = JSON.parse(line);
      const resolve = pending.get(message.id);
      if (resolve) {
        pending.delete(message.id);
        resolve(message);
      }
    } catch {
      // Ignore a non-JSON log line on stdout.
    }
  }
});

child.stderr.on('data', (chunk) => {
  stderrText = (stderrText + chunk.toString()).slice(-4000);
});

function rpc(method, params, id, timeoutMs = 90000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Timeout while waiting for ' + method));
    }, timeoutMs);
    pending.set(id, (message) => {
      clearTimeout(timer);
      if (message.error) reject(new Error(method + ' failed: ' + JSON.stringify(message.error)));
      else resolve(message);
    });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}

function stopChild() {
  if (child.exitCode !== null) return;
  if (process.platform === 'win32' && child.pid) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill();
  }
}

let exitCode = 0;
try {
  const init = await rpc('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'dsh-slacker-check', version: '1.0.0' },
  }, 1);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  console.log('server:', JSON.stringify(init.result?.serverInfo || {}), 'protocol:', init.result?.protocolVersion);
  console.log('token type:', found.kind, '(value is not printed)');
  const list = await rpc('tools/list', {}, 2);
  const names = (list.result?.tools || []).map((tool) => tool.name);
  console.log('tool count:', names.length);
  console.log('tools:', names.join(', '));
} catch (error) {
  exitCode = 1;
  console.error('ERROR:', redactSecrets(error.message));
  if (stderrText) console.error('server stderr:', redactSecrets(stderrText).slice(-1200));
} finally {
  stopChild();
}
process.exit(exitCode);
