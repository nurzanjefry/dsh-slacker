import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readCredentialRefs, readSlackToken, redactSecrets } from '../src/credentials.mjs';

function sampleFile(lines) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-slacker-test-'));
  const file = path.join(dir, '.credentials.yaml');
  fs.writeFileSync(file, lines.join('\n') + '\n', 'utf8');
  return file;
}

test('reads refs and ignores records', () => {
  const file = sampleFile([
    'version: 1',
    'refs:',
    '  DEEPSEEK_API_KEY: sk-test',
    '  SLACK_MCP_XOXB_TOKEN: "xoxb-abc-123"',
    'records:',
    '  mcp-client/notion:',
    '    kind: grant',
  ]);
  const refs = readCredentialRefs(file);
  assert.equal(refs.DEEPSEEK_API_KEY, 'sk-test');
  assert.equal(refs.SLACK_MCP_XOXB_TOKEN, 'xoxb-abc-123');
  assert.equal(readSlackToken(file).kind, 'bot');
});

test('prefers a bot token and accepts a user token', () => {
  const bot = sampleFile(['version: 1', 'refs:', '  SLACK_MCP_XOXP_TOKEN: xoxp-user', '  SLACK_MCP_XOXB_TOKEN: xoxb-bot']);
  assert.equal(readSlackToken(bot).variable, 'SLACK_MCP_XOXB_TOKEN');
  const user = sampleFile(['version: 1', 'refs:', '  SLACK_MCP_XOXP_TOKEN: xoxp-user']);
  assert.equal(readSlackToken(user).variable, 'SLACK_MCP_XOXP_TOKEN');
});

test('returns undefined when no Slack token exists', () => {
  const file = sampleFile(['version: 1', 'refs:', '  DEEPSEEK_API_KEY: sk-test']);
  assert.equal(readSlackToken(file), undefined);
});

test('redacts Slack token shapes', () => {
  assert.equal(redactSecrets('token xoxb-123-abc here'), 'token [redacted] here');
  assert.equal(redactSecrets('xoxp-secret'), '[redacted]');
});
