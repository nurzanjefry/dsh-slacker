import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('connector manifest declares the plugin entry, patch, and exports', () => {
  const pkg = JSON.parse(read('slack-connector/package.json'));
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(pkg.exports['.'], './index.js');
  assert.equal(pkg.exports['./icon'], './icon.svg');
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
  assert.ok(fs.existsSync(path.join(root, 'slack-connector', 'index.js')));
  assert.ok(fs.existsSync(path.join(root, 'slack-connector', 'cordis.patch.yml')));
});

test('plugin uses only official Slack APIs and no third-party packages', () => {
  const code = read('slack-connector/index.js');
  const pkg = JSON.parse(read('slack-connector/package.json'));
  assert.match(code, /https:\/\/slack\.com\/api\//);
  assert.match(code, /apps\.connections\.open/);
  assert.match(code, /new WebSocket\(/);
  assert.match(code, /oauth\.v2\.access/);
  assert.match(code, /chat\.startStream/);
  assert.match(code, /chat\.appendStream/);
  assert.match(code, /slackLists\.items\.list/);
  assert.match(code, /files\.getUploadURLExternal/);
  assert.match(code, /files\.info/);
  assert.match(code, /slackLists\.items\.create/);
  assert.match(code, /slackLists\.items\.update/);
  assert.match(code, /next_cursor/);
  assert.match(code, /richTextToText/);
  assert.doesNotMatch(code, /slice\(0, 20000\)/);
  assert.match(code, /xoxe\.xapp-/);
  assert.match(code, /grant_type: 'refresh_token'/);
  const imports = [...code.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
  assert.ok(imports.every((i) => i.startsWith('node:')), 'only node: imports allowed: ' + imports.join(', '));
  assert.equal(pkg.dependencies, undefined);
  assert.doesNotMatch(code, /slack-mcp-server|@slack\/socket-mode|@slack\/web-api/);
});

test('plugin row points at our own plugin and the credential references', () => {
  const patch = read('slack-connector/cordis.patch.yml');
  assert.match(patch, /id: slack-bridge/);
  assert.match(patch, /name: '@local\/dsh-slack-mcp'/);
  assert.match(patch, /botTokenRef: SLACK_MCP_XOXB_TOKEN/);
  assert.match(patch, /appTokenRef: SLACK_MCP_APP_TOKEN/);
  assert.match(patch, /allowPost: true/);
  assert.doesNotMatch(patch, /mcp-server-slack|dsh-mcp-manager\/server|slack-mcp-server@/);
  assert.doesNotMatch(patch, /xox[bpar]-[A-Za-z0-9-]{15,}|xapp-[A-Za-z0-9-]{15,}/);
});

test('locale points to an existing detail document and image', () => {
  const locale = JSON.parse(read('slack-connector/locale/en.json'));
  assert.equal(locale.meta.title, 'Slack (official API)');
  assert.ok(locale.meta.description.length > 20);
  assert.equal(locale.meta.detail, 'docs/DETAIL.md');
  const detail = read('slack-connector/docs/DETAIL.md').trim();
  assert.equal(detail.split(/\r?\n/).length, 1);
  const image = detail.match(/!\[[^\]]+\]\(([^)]+)\)/);
  assert.ok(image);
  assert.ok(fs.existsSync(path.join(root, 'slack-connector', 'docs', image[1])));
});

test('icon is a small self-contained SVG without scripts or text elements', () => {
  const icon = read('slack-connector/icon.svg');
  assert.ok(Buffer.byteLength(icon) < 256 * 1024);
  assert.match(icon, /viewBox="0 0 36 36"/);
  assert.doesNotMatch(icon, /<script|<style|<text|<image/i);
});

test('Slack bot manifest has the required scopes and Socket Mode events', () => {
  const manifest = read('slack-app/manifest.yml');
  for (const scope of ['app_mentions:read', 'channels:history', 'channels:read', 'chat:write', 'files:read', 'files:write', 'lists:read', 'lists:write', 'reactions:write', 'users:read', 'im:history']) {
    assert.ok(manifest.includes('- ' + scope), 'missing scope ' + scope);
  }
  assert.match(manifest, /socket_mode_enabled: true/);
  assert.match(manifest, /app_mention/);
  assert.match(manifest, /message\.im/);
});

test('Slack bot JSON manifest is valid and matches the YAML scopes', () => {
  const manifest = JSON.parse(read('slack-app/manifest.json'));
  assert.equal(manifest.display_information.name, 'DSH Connector');
  assert.equal(manifest.features.bot_user.display_name, 'DSH');
  assert.equal(manifest.features.app_home.messages_tab_enabled, true);
  assert.equal(manifest.settings.socket_mode_enabled, true);
  assert.deepEqual(manifest.settings.event_subscriptions.bot_events, ['app_mention', 'message.im']);
  for (const scope of ['app_mentions:read', 'channels:history', 'channels:read', 'chat:write', 'files:read', 'files:write', 'lists:read', 'lists:write', 'users:read', 'im:history']) {
    assert.ok(manifest.oauth_config.scopes.bot.includes(scope), 'missing scope ' + scope);
  }
});

test('clickable start script checks credentials and starts DSH', () => {
  const cmd = read('Start-Slack-Bot.cmd');
  assert.match(cmd, /node scripts\\check-slack\.mjs/);
  assert.match(cmd, /DeepSeek Harness\.exe/);
  assert.match(cmd, /start "" "%DSH_EXE%"/);
});

test('gitignore covers dependencies, secrets, and scratch files', () => {
  const entries = read('.gitignore').split(/\r?\n/);
  for (const entry of ['node_modules/', 'tmp/', 'downloads/', '.env', '.env.*', '.credentials.yaml', '.slack/', '.ptc-*', '.venv/']) {
    assert.ok(entries.includes(entry), 'missing ignore entry ' + entry);
  }
});

test('license file and package metadata are present', () => {
  const license = read('LICENSE');
  assert.match(license, /^MIT License/);
  assert.match(license, /Permission is hereby granted/);
  for (const file of ['package.json', 'slack-connector/package.json']) {
    const pkg = JSON.parse(read(file));
    assert.equal(pkg.license, 'MIT');
  }
  const connector = JSON.parse(read('slack-connector/package.json'));
  assert.equal(connector.engines.dsh, '^0.4.0-rc.2');
});

test('no Slack token shape in project text files', () => {
  const skip = new Set(['.git', 'node_modules', 'tmp']);
  const offenders = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { walk(full); continue; }
      if (entry.name.endsWith('.svg')) continue;
      const text = fs.readFileSync(full, 'utf8');
      if (/xox[bpar]-[A-Za-z0-9-]{15,}|xapp-[A-Za-z0-9-]{15,}/.test(text)) offenders.push(path.relative(root, full));
    }
  };
  walk(root);
  assert.deepEqual(offenders, []);
});
