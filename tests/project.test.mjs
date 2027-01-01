import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildListRows, clip, renderListOutput, slackLinkText } from '../slack-connector/list-utils.mjs';
import { credentialGuardReason } from '../slack-connector/guard-utils.mjs';
import { resolveCwd } from '../slack-connector/path-utils.mjs';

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
  const utils = read('slack-connector/list-utils.mjs');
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
  assert.match(utils, /richTextToText/);
  assert.match(code, /renderListOutput/);
  assert.ok(fs.existsSync(path.join(root, 'slack-connector', 'list-utils.mjs')));
  assert.match(code, /ctx\.tools\.guard/);
  assert.match(code, /only_open/);
  assert.match(code, /updated_since/);
  assert.match(code, /userMap/);
  assert.doesNotMatch(code, /slice\(0, 20000\)/);
  assert.match(code, /xoxe\.xapp-/);
  assert.match(code, /grant_type: 'refresh_token'/);
  const imports = [...code.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
  assert.ok(imports.every((i) => i.startsWith('node:') || i.startsWith('./')), 'only node: or local imports allowed: ' + imports.join(', '));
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
  assert.match(cmd, /del "tmp\\slack-bridge\.paused"/);
});

test('clickable stop script pauses only the Slack connection', () => {
  const cmd = read('Stop-Slack-Bot.cmd');
  assert.match(cmd, /tmp\\slack-bridge\.paused/);
  assert.doesNotMatch(cmd, /taskkill|DeepSeek Harness\.exe/);
  assert.match(cmd, /DeepSeek Harness stays open/);
  assert.match(cmd, /Start-Slack-Bot\.cmd/);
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

const listUsers = new Map([['U1', 'Alice'], ['U2', 'Bob'], ['U3', 'Cara']]);
const listItems = [
  {
    id: 'Rec1',
    date_created: 1797497463,
    updated_timestamp: 1797497463,
    created_by: 'U1',
    fields: [
      { key: 'name', column_id: 'ColName', text: 'Application Security' },
      { key: 'ColDesc', column_id: 'ColDesc', text: 'Who will do pentest? Post quantum encryption?' },
      { key: 'todo_completed', column_id: 'Col00', value: false },
      { key: 'people', column_id: 'ColPeople', user: 'U2' },
    ],
  },
  {
    id: 'Rec2',
    date_created: 1700000000,
    updated_timestamp: 1700000000,
    created_by: 'U3',
    fields: [
      { key: 'name', column_id: 'ColName', text: 'Done item' },
      { key: 'todo_completed', column_id: 'Col00', value: true },
    ],
  },
];

test('list filters inspect all fields before columns limit the shown fields', () => {
  const byQuery = buildListRows(listItems, { users: listUsers, wanted: ['name'], query: 'QUANTUM' });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].item.id, 'Rec1');
  assert.deepEqual(byQuery[0].fields.map((f) => f.key), ['name']);
  assert.equal(byQuery[0].fields[0].value, 'Application Security');
  const open = buildListRows(listItems, { users: listUsers, wanted: ['name'], onlyOpen: true });
  assert.deepEqual(open.map((r) => r.item.id), ['Rec1']);
  const recent = buildListRows(listItems, { users: listUsers, since: Date.parse('2026-01-01T00:00:00Z') });
  assert.deepEqual(recent.map((r) => r.item.id), ['Rec1']);
  const people = buildListRows(listItems, { users: listUsers, wanted: ['ColPeople'] });
  assert.equal(people[0].fields[0].value, 'Bob');
});

test('list output supports text, csv, and json with paging details', () => {
  const rows = buildListRows(listItems, { users: listUsers, wanted: ['name', 'todo_completed', 'people'], onlyOpen: true });
  const csv = renderListOutput({ listId: 'F1', rows, scanned: 2, next: '', format: 'csv', users: listUsers });
  assert.match(csv, /^"item_id","created","created_by","name","todo_completed","people"\n/);
  assert.ok(csv.includes(new Date(listItems[0].date_created * 1000).toISOString()));
  assert.match(csv, /"Alice","Application Security","false","Bob"/);
  const json = JSON.parse(renderListOutput({ listId: 'F1', rows, scanned: 2, next: 'cursor-2', format: 'json', users: listUsers }));
  assert.equal(json.count, 1);
  assert.equal(json.scanned, 2);
  assert.equal(json.next_cursor, 'cursor-2');
  assert.equal(json.items[0].created_by, 'Alice');
  assert.equal(json.items[0].fields.find((f) => f.key === 'name').value, 'Application Security');
  const text = renderListOutput({ listId: 'F1', rows, scanned: 2, next: 'cursor-2', capped: true, format: 'text', users: listUsers });
  assert.match(text, /^List F1: 1 item\(s\) shown of 2 scanned/);
  assert.match(text, /key=name column_id=ColName = Application Security/);
  assert.match(text, /next_cursor: cursor-2/);
  assert.match(text, /Stopped at the all=true cap/);
  const last = renderListOutput({ listId: 'F1', rows, scanned: 1, next: '', format: 'text', users: listUsers });
  assert.match(last, /next_cursor: \(none\)/);
});

test('list output flattens rich text and escapes CSV quotes', () => {
  const rich = JSON.stringify([{ type: 'rich_text', elements: [{ type: 'rich_text_section', elements: [{ type: 'text', text: 'He said "hi"' }] }] }]);
  assert.equal(slackLinkText(rich), 'He said "hi"');
  const rows = [{
    item: { id: 'Rec3', created_by: 'U2' },
    created: 0,
    fields: [{ key: 'note', column_id: 'ColNote', label: 'note', value: 'He said "hi"' }],
  }];
  const csv = renderListOutput({ listId: 'F2', rows, scanned: 1, next: '', format: 'csv', users: listUsers });
  assert.match(csv, /"He said ""hi"""/);
  assert.equal(clip('abcdef', 3), 'abc\n(truncated at 3 chars; reduce limit or page with cursor)');
  assert.equal(clip('abc', 3), 'abc');
});

test('credential guard blocks the credential store but allows docs that mention it', () => {
  assert.equal(credentialGuardReason({ name: 'run_code', arguments: { code: 'x' } }), undefined);
  assert.match(credentialGuardReason({ name: 'read', arguments: { file_path: 'C:\\Users\\me\\.dsh\\.credentials.yaml' } }) || '', /Blocked/);
  assert.match(credentialGuardReason({ name: 'write', arguments: { file_path: 'C:\\Users\\me\\.dsh\\.credentials.yaml', content: 'x' } }) || '', /Blocked/);
  assert.match(credentialGuardReason({ name: 'pwsh', arguments: { command: 'Get-Content ~/.dsh/.credentials.yaml' } }) || '', /Blocked/);
  assert.equal(credentialGuardReason({ name: 'write', arguments: { file_path: 'README.md', content: 'Store it in ~/.dsh/.credentials.yaml' } }), undefined);
  assert.equal(credentialGuardReason({ name: 'edit', arguments: { file_path: 'docs/SLACK_SETUP.md', old_string: 'a', new_string: 'Store it in ~/.dsh/.credentials.yaml' } }), undefined);
  assert.equal(credentialGuardReason({ name: 'read', arguments: { file_path: 'README.md' } }), undefined);
  assert.equal(credentialGuardReason({ name: 'read', arguments: JSON.stringify({ file_path: 'C:\\Users\\me\\.dsh\\.credentials.yaml' }) }) !== undefined, true);
  assert.match(credentialGuardReason({ name: 'apply_patch', arguments: { input: '*** Begin Patch\n*** Update File: C:\\Users\\me\\.dsh\\.credentials.yaml\n@@\n-x\n+y\n*** End Patch' } }) || '', /Blocked/);
  assert.equal(credentialGuardReason({ name: 'apply_patch', arguments: { input: '*** Begin Patch\n*** Update File: README.md\n@@\n-credential store\n+~/.dsh/.credentials.yaml\n*** End Patch' } }), undefined);
  assert.equal(credentialGuardReason({ name: 'slack_health', arguments: {} }), undefined);
});

test('plugin cwd is relative to the slack-connector folder', () => {
  const patch = read('slack-connector/cordis.patch.yml');
  assert.match(patch, /cwd: '\.\.'/);
  assert.doesNotMatch(patch, /[A-Za-z]:[\\/]/);
  const base = path.join(root, 'slack-connector');
  assert.equal(resolveCwd('..', base), root);
  assert.equal(resolveCwd('.', base), base);
  assert.equal(resolveCwd(undefined, base), undefined);
  assert.equal(resolveCwd('', base), undefined);
});

test('public docs do not contain personal Windows paths', () => {
  const files = [
    'AGENTS.md',
    'README.md',
    'docs/SLACK_SETUP.md',
    'docs/CODING_STANDARD.md',
    'docs/adr/0001-slack-mcp-stdio-bot-token.md',
    'docs/adr/0002-workspace-layout-and-standards.md',
    'docs/credentials.example.yaml',
    'docs/progress/2026-12-31.md',
    'slack-connector/cordis.patch.yml',
  ];
  for (const file of files) {
    assert.doesNotMatch(read(file), /C:[\\/]Users[\\/](?!<you>)[^\\/\\s]+/i, file);
  }
});

test('plugin pauses Socket Mode and Slack tools when the stop marker exists', () => {
  const code = read('slack-connector/index.js');
  assert.match(code, /slack-bridge\.paused/);
  assert.match(code, /isPaused\(\)/);
  assert.match(code, /socketState = 'paused'/);
  assert.match(code, /Slack connection is paused\./);
});
