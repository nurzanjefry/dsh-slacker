import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('connector manifest declares a patch and exports', () => {
  const pkg = JSON.parse(read('slack-connector/package.json'));
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.ok(fs.existsSync(path.join(root, 'slack-connector', 'cordis.patch.yml')));
  assert.equal(pkg.exports['./icon'], './icon.svg');
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
});

test('server row uses stdio, the pinned server, and a credential reference', () => {
  const patch = read('slack-connector/cordis.patch.yml');
  assert.match(patch, /id: mcp-server-slack/);
  assert.match(patch, /serverName: slack/);
  assert.match(patch, /transport: stdio/);
  assert.match(patch, /slack-mcp-server@1\.3\.0/);
  assert.match(patch, /\$\{credential:SLACK_MCP_XOXB_TOKEN\}/);
  assert.match(patch, /SLACK_MCP_ADD_MESSAGE_TOOL: 'true'/);
  assert.doesNotMatch(patch, /xox[bpar]-[A-Za-z0-9-]{15,}/);
});

test('locale points to an existing detail document and image', () => {
  const locale = JSON.parse(read('slack-connector/locale/en.json'));
  assert.equal(locale.meta.title, 'Slack MCP');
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

test('Slack bot manifest has the required scopes', () => {
  const manifest = read('slack-app/manifest.yml');
  for (const scope of ['channels:history', 'channels:read', 'chat:write', 'reactions:write', 'users:read']) {
    assert.ok(manifest.includes('- ' + scope), 'missing scope ' + scope);
  }
});

test('Slack bot JSON manifest is valid and has the bot user', () => {
  const manifest = JSON.parse(read('slack-app/manifest.json'));
  assert.equal(manifest.display_information.name, 'DSH Connector');
  assert.equal(manifest.features.bot_user.display_name, 'DSH');
  for (const scope of ['channels:history', 'channels:read', 'chat:write', 'users:read']) {
    assert.ok(manifest.oauth_config.scopes.bot.includes(scope), 'missing scope ' + scope);
  }
});

test('gitignore covers dependencies, secrets, and scratch files', () => {
  const entries = read('.gitignore').split(/\r?\n/);
  for (const entry of ['node_modules/', 'tmp/', '.env', '.env.*', '.credentials.yaml', '.slack/', '.ptc-*', '.venv/']) {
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
      if (/xox[bpar]-[A-Za-z0-9-]{15,}/.test(text)) offenders.push(path.relative(root, full));
    }
  };
  walk(root);
  assert.deepEqual(offenders, []);
});
