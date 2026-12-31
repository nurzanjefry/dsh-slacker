// Read secret references from the DSH credential store without a YAML library.
// The store format is simple: a top-level `refs:` map of NAME: value lines.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Return the path of the DSH credential file. */
export function credentialFilePath() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  return path.join(home, '.credentials.yaml');
}

/** Strip one pair of matching quotes from a YAML scalar. */
function unquote(value) {
  const v = value.trim();
  const quoted = v.length >= 2 && ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"')));
  return quoted ? v.slice(1, -1) : v;
}

/** Read the scalar entries of the top-level `refs:` map. Empty values are skipped. */
export function readCredentialRefs(file = credentialFilePath()) {
  const text = fs.readFileSync(file, 'utf8');
  const refs = {};
  let inRefs = false;
  for (const raw of text.split(/\r?\n/)) {
    if (/^refs:\s*$/.test(raw)) {
      inRefs = true;
      continue;
    }
    if (inRefs && /^\S/.test(raw)) inRefs = false;
    if (!inRefs) continue;
    const match = raw.match(/^\s{2}([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (!match) continue;
    const value = unquote(match[2]);
    if (value.length > 0) refs[match[1]] = value;
  }
  return refs;
}

/** Return the stored Slack token and its variable name, or undefined. Bot token wins. */
export function readSlackToken(file = credentialFilePath()) {
  const refs = readCredentialRefs(file);
  if (refs.SLACK_MCP_XOXB_TOKEN) return { kind: 'bot', variable: 'SLACK_MCP_XOXB_TOKEN', token: refs.SLACK_MCP_XOXB_TOKEN };
  if (refs.SLACK_MCP_XOXP_TOKEN) return { kind: 'user', variable: 'SLACK_MCP_XOXP_TOKEN', token: refs.SLACK_MCP_XOXP_TOKEN };
  return undefined;
}

/** Replace Slack token shapes with a redaction marker. */
export function redactSecrets(text) {
  return String(text).replace(/xox[a-z]-[A-Za-z0-9-]+/g, '[redacted]');
}
