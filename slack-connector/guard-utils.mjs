// Credential-store guard for DSH tool calls.
// It blocks tools that target the DSH credential store, but docs may mention its path.
const CRED_PATH = /\.credentials\.yaml/i;
const SECRET_REF = /SLACK_MCP_XOXB_TOKEN|SLACK_MCP_APP_TOKEN|SLACK_MCP_APP_REFRESH_TOKEN|SLACK_MCP_CLIENT_SECRET/i;
const DENY = 'Blocked: do not read or change the DSH credential store in a tool call. Use the slack_* tools.';
const hasSecret = (text) => CRED_PATH.test(String(text || '')) || SECRET_REF.test(String(text || ''));

export function credentialGuardReason(exec) {
  try {
    const name = String(exec?.name ?? exec?.definition?.name ?? '');
    if (!name || name === 'run_code') return undefined;
    const rawArgs = exec?.arguments ?? exec?.args ?? exec?.input ?? exec?.params ?? {};
    let args = rawArgs;
    if (typeof rawArgs === 'string') {
      try { args = JSON.parse(rawArgs); } catch { args = { raw: rawArgs }; }
    }
    if (!args || typeof args !== 'object') args = {};
    if (name === 'read' || name === 'write' || name === 'edit') {
      const target = String(args.file_path ?? args.path ?? args.raw ?? '');
      return hasSecret(target) ? DENY : undefined;
    }
    if (name === 'apply_patch') {
      const input = String(args.input ?? args.patch ?? args.raw ?? '');
      const targets = input.split(/\r?\n/).filter((line) => /^\*\*\* (Add|Update|Delete|Move) File:/.test(line)).join('\n');
      return hasSecret(targets) ? DENY : undefined;
    }
    if (name === 'glob' || name === 'grep') {
      const text = [args.path, args.pattern, args.include].filter((v) => typeof v === 'string').join(' ');
      return hasSecret(text) ? DENY : undefined;
    }
    const raw = typeof rawArgs === 'string' ? rawArgs : JSON.stringify(rawArgs);
    return hasSecret(raw) ? DENY : undefined;
  } catch {
    return undefined;
  }
}
