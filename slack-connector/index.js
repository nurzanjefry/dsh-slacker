// dsh-slacker Slack plugin.
// Uses only the official Slack Web API and Socket Mode. No third-party packages.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildListRows, clip, renderListOutput } from './list-utils.mjs';
import { credentialGuardReason } from './guard-utils.mjs';
import { PLUGIN_DIR, resolveCwd } from './path-utils.mjs';

export const name = 'slack-bridge';
export const inject = ['tools', 'credentials', 'sessionController'];

const API = 'https://slack.com/api/';
const PLACEHOLDER_APP = 'xapp-REPLACE_ME';

export function apply(ctx, config = {}) {
  const cfg = {
    botTokenRef: 'SLACK_MCP_XOXB_TOKEN',
    appTokenRef: 'SLACK_MCP_APP_TOKEN',
    appRefreshTokenRef: 'SLACK_MCP_APP_REFRESH_TOKEN',
    clientIdRef: 'SLACK_MCP_CLIENT_ID',
    clientSecretRef: 'SLACK_MCP_CLIENT_SECRET',
    allowPost: true,
    sessionId: 'slack-bridge',
    cwd: undefined,
    allowedChannels: [],
    ...config,
  };
  cfg.cwd = resolveCwd(config.cwd);
  const PAUSE_FILE = path.resolve(PLUGIN_DIR, '..', 'tmp', 'slack-bridge.paused');
  const PAUSE_MESSAGE = 'Slack connection is paused. Run Start-Slack-Bot.cmd to start it again.';
  const isPaused = () => { try { return fs.existsSync(PAUSE_FILE); } catch { return false; } };
  const allowed = new Set((Array.isArray(cfg.allowedChannels) ? cfg.allowedChannels : String(cfg.allowedChannels || '').split(','))
    .map((s) => String(s).trim()).filter(Boolean));
  let socketState = isPaused() ? 'paused' : 'off';
  let appExpiresAt = 0;
  let refreshInFlight = null;
  const log = (level, ...args) => {
    try { const fn = ctx.logger?.[level] || ctx.logger?.info; if (fn) fn.call(ctx.logger, '[slack]', ...args); } catch { /* ignore */ }
  };
  const readCredential = async (ref) => {
    try { const hit = await ctx.credentials.resolve(ref); return hit?.value || undefined; }
    catch (err) { log('warn', 'credential', ref, 'failed:', err?.message || err); return undefined; }
  };
  const call = async (method, params = {}, ref = cfg.botTokenRef) => {
    if (isPaused()) throw new Error(PAUSE_MESSAGE);
    const token = await readCredential(ref);
    if (!token) throw new Error('Slack credential ' + ref + ' is not configured.');
    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) body.set(k, String(v));
    const res = await fetch(API + method, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8' },
      body,
      signal: AbortSignal.timeout(30000),
    });
    const data = await res.json();
    if (!data.ok) {
      const detail = [data.error || 'unknown', data.needed ? 'needed=' + data.needed : '', data.provided ? 'provided=' + data.provided : '']
        .filter(Boolean).join(' ');
      throw new Error('Slack ' + method + ' failed: ' + detail);
    }
    return data;
  };
  const channelCache = new Map();
  const listChannels = async (types = 'public_channel,private_channel') => {
    const hit = channelCache.get(types);
    if (hit && Date.now() - hit.at < 300000) return hit.list;
    const out = [];
    let cursor;
    for (let page = 0; page < 20; page++) {
      const data = await call('conversations.list', { types, exclude_archived: 'true', limit: 1000, cursor });
      out.push(...(data.channels || []));
      cursor = data.response_metadata?.next_cursor;
      if (!cursor) break;
    }
    channelCache.set(types, { at: Date.now(), list: out });
    return out;
  };
  const resolveChannel = async (input) => {
    const value = String(input || '').trim();
    if (/^[CGD][A-Z0-9]+$/.test(value)) return value;
    const name = value.replace(/^#/, '').toLowerCase();
    if (name) {
      const channels = await listChannels('public_channel,private_channel');
      const hit = channels.find((c) => String(c.name || '').toLowerCase() === name);
      if (hit) return hit.id;
    }
    throw new Error('Slack channel not found: ' + input + '. Use a channel ID or #name.');
  };
  const clamp = (n, def, min, max) => { const v = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : def; return Math.min(max, Math.max(min, v)); };
  const iso = (ts) => new Date(Number(ts) * 1000).toISOString();
  const oneLine = (text) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  const formatMessages = (messages = []) => messages.map((m) => [
    iso(m.ts).replace('T', ' ').replace('.000Z', 'Z'),
    m.user || m.bot_id || 'unknown',
    'ts=' + m.ts,
    m.thread_ts ? 'thread=' + m.thread_ts : '',
    m.reply_count ? 'replies=' + m.reply_count : '',
    oneLine(m.text),
  ].filter(Boolean).join(' | ')).join('\n');
  const chunks = (text, size) => { const parts = []; for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size)); return parts.length ? parts : ['']; };
  const textOf = (message) => Array.isArray(message?.content)
    ? message.content.filter((p) => p && p.type === 'text' && typeof p.text === 'string').map((p) => p.text).join('\n').trim()
    : '';
  let usersCache = { at: 0, map: new Map() };
  const userMap = async () => {
    if (usersCache.map.size && Date.now() - usersCache.at < 300000) return usersCache.map;
    const map = new Map();
    try {
      let cursor;
      for (let page = 0; page < 5; page++) {
        const data = await call('users.list', { limit: 200, cursor });
        for (const u of data.members || []) map.set(u.id, u.real_name || u.name || u.id);
        cursor = data.response_metadata?.next_cursor;
        if (!cursor) break;
      }
    } catch { /* names are optional */ }
    usersCache = { at: Date.now(), map };
    return map;
  };

  const toolOutput = { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] };

  const schema = (properties, required = []) => ({
    type: 'object',
    properties: Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, { type: v.type, description: v.description }])),
    required,
    additionalProperties: false,
  });
  const tool = (name, description, properties, required, execute) => ({
    name,
    description,
    parameters: schema(properties, required),
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) { return execute(args || {}); },
  });

  // Refresh a rotating App-Level token (xoxe.xapp-...). Slack refresh tokens are single-use,
  // so the new access token and refresh token are saved to the credential store.
  const refreshAppToken = () => {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      const refresh = await readCredential(cfg.appRefreshTokenRef);
      const clientId = await readCredential(cfg.clientIdRef);
      const clientSecret = await readCredential(cfg.clientSecretRef);
      const missing = [[cfg.appRefreshTokenRef, refresh], [cfg.clientIdRef, clientId], [cfg.clientSecretRef, clientSecret]]
        .filter(([, v]) => !v || /REPLACE_ME/.test(String(v))).map(([k]) => k);
      if (missing.length) throw new Error('App-Level token rotation needs these credentials: ' + missing.join(', '));
      const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'refresh_token', refresh_token: refresh });
      const res = await fetch(API + 'oauth.v2.access', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8' }, body, signal: AbortSignal.timeout(30000) });
      const data = await res.json();
      if (!data.ok) throw new Error('Slack oauth.v2.access refresh failed: ' + (data.error || 'unknown'));
      if (!data.access_token) throw new Error('Slack token refresh returned no access_token.');
      await ctx.credentials.set(cfg.appTokenRef, data.access_token);
      if (data.refresh_token) await ctx.credentials.set(cfg.appRefreshTokenRef, data.refresh_token);
      appExpiresAt = Date.now() + Number(data.expires_in || 43200) * 1000;
      log('info', 'App-Level token refreshed.');
      return data.access_token;
    })().finally(() => { refreshInFlight = null; });
    return refreshInFlight;
  };

  ctx.tools.guard(credentialGuardReason);

  // Tools: official Slack Web API.
  ctx.tools.register(tool(
    'slack_health',
    'Check the Slack connection. Calls Slack auth.test and reports the workspace, bot user, and whether the Socket Mode App token is stored.',
    {}, [],
    async () => {
      if (isPaused()) return JSON.stringify({ ok: false, paused: true, socketMode: 'paused', message: PAUSE_MESSAGE }, null, 2);
      const auth = await call('auth.test', {});
      const app = await readCredential(cfg.appTokenRef);
      const refresh = await readCredential(cfg.appRefreshTokenRef);
      return JSON.stringify({ ok: true, team: auth.team, team_id: auth.team_id, user: auth.user, user_id: auth.user_id, bot_id: auth.bot_id, appTokenConfigured: Boolean(app) && app !== PLACEHOLDER_APP, appTokenRotating: Boolean(app && app.startsWith('xoxe.xapp-')), appRefreshConfigured: Boolean(refresh) && refresh !== 'xoxe-REPLACE_ME', socketMode: socketState }, null, 2);
    },
  ));
  ctx.tools.register(tool(
    'slack_channels',
    'List Slack channels. Returns id, name, type, membership, member count, and topic.',
    {
      types: { type: 'string', description: 'Comma-separated channel types: public_channel, private_channel, mpim, im. Default public_channel,private_channel.' },
      query: { type: 'string', description: 'Case-insensitive filter on the channel name.' },
      limit: { type: 'number', description: 'Maximum channels to return (1-200). Default 50.' },
    }, [],
    async (args) => {
      const types = String(args.types || 'public_channel,private_channel');
      const q = String(args.query || '').toLowerCase();
      const limit = clamp(args.limit, 50, 1, 200);
      const channels = await listChannels(types);
      const rows = channels.filter((c) => !q || String(c.name || '').toLowerCase().includes(q)).slice(0, limit);
      if (!rows.length) return 'No channels found.';
      return ['id | name | type | member | members | topic', ...rows.map((c) => [c.id, '#' + c.name, c.is_private ? 'private' : 'public', c.is_member ? 'yes' : 'no', c.num_members ?? '', oneLine(c.topic?.value || '')].join(' | '))].join('\n');
    },
  ));
  ctx.tools.register(tool(
    'slack_history',
    'Read recent messages from a Slack channel or DM. Use a channel ID or #name.',
    {
      channel: { type: 'string', required: true, description: 'Channel ID (C.../G.../D...) or #name.' },
      limit: { type: 'number', description: 'Number of messages (1-100). Default 20.' },
      oldest: { type: 'string', description: 'Optional oldest timestamp (Slack ts).' },
      latest: { type: 'string', description: 'Optional latest timestamp (Slack ts).' },
    }, ['channel'],
    async (args) => {
      if (!args.channel) throw new Error('channel is required.');
      const channel = await resolveChannel(args.channel);
      const data = await call('conversations.history', { channel, limit: clamp(args.limit, 20, 1, 100), oldest: args.oldest, latest: args.latest });
      return formatMessages(data.messages || []) || 'No messages.';
    },
  ));
  ctx.tools.register(tool(
    'slack_replies',
    'Read a Slack thread: the parent message and its replies.',
    {
      channel: { type: 'string', required: true, description: 'Channel ID (C.../G.../D...) or #name.' },
      thread_ts: { type: 'string', required: true, description: 'Timestamp of the parent message (1234567890.123456).' },
      limit: { type: 'number', description: 'Number of messages (1-100). Default 50.' },
    }, ['channel', 'thread_ts'],
    async (args) => {
      if (!args.channel || !args.thread_ts) throw new Error('channel and thread_ts are required.');
      const channel = await resolveChannel(args.channel);
      const data = await call('conversations.replies', { channel, ts: args.thread_ts, limit: clamp(args.limit, 50, 1, 100) });
      return formatMessages(data.messages || []) || 'No messages.';
    },
  ));
  ctx.tools.register(tool(
    'slack_send',
    'Send a Slack message to a channel or thread. Posting must be allowed by the plugin config and the channel allow list.',
    {
      channel: { type: 'string', required: true, description: 'Channel ID (C.../G.../D...) or #name.' },
      text: { type: 'string', required: true, description: 'Message text. Slack mrkdwn is supported.' },
      thread_ts: { type: 'string', description: 'Optional parent message timestamp to reply in a thread.' },
    }, ['channel', 'text'],
    async (args) => {
      if (!cfg.allowPost) throw new Error('Slack posting is disabled in the plugin config (allowPost).');
      if (!args.channel || !args.text) throw new Error('channel and text are required.');
      const channel = await resolveChannel(args.channel);
      if (allowed.size && !allowed.has(channel)) throw new Error('Slack channel ' + channel + ' is not in allowedChannels.');
      const text = String(args.text);
      if (!text.trim()) throw new Error('Message text is empty.');
      const data = await call('chat.postMessage', { channel, text: text.slice(0, 38000), thread_ts: args.thread_ts, unfurl_links: 'false', unfurl_media: 'false' });
      return JSON.stringify({ ok: true, channel: data.channel, ts: data.ts, thread_ts: args.thread_ts || null });
    },
  ));
  ctx.tools.register(tool(
    'slack_users',
    'Search Slack users by name, display name, real name, or user ID.',
    {
      query: { type: 'string', required: true, description: 'Name, display name, real name, or user ID.' },
      limit: { type: 'number', description: 'Maximum users (1-50). Default 10.' },
    }, ['query'],
    async (args) => {
      if (!args.query) throw new Error('query is required.');
      const q = String(args.query).toLowerCase();
      const data = await call('users.list', { limit: 200 });
      const rows = (data.members || []).filter((u) => [u.id, u.name, u.real_name, u.profile?.display_name, u.profile?.real_name].some((v) => String(v || '').toLowerCase().includes(q))).slice(0, clamp(args.limit, 10, 1, 50));
      if (!rows.length) return 'No users found.';
      return ['id | name | real_name | display_name | bot', ...rows.map((u) => [u.id, u.name, u.real_name || '', u.profile?.display_name || '', u.is_bot ? 'yes' : 'no'].join(' | '))].join('\n');
    },
  ));

  // Tools: Slack files. Needs files:read / files:write.
  ctx.tools.register(tool(
    'slack_files_list',
    'List Slack files, for example images or documents shared in a channel. Needs the files:read scope.',
    {
      channel: { type: 'string', description: 'Optional channel ID or #name to filter files.' },
      limit: { type: 'number', description: 'Maximum files (1-100). Default 20.' },
    }, [],
    async (args) => {
      const channel = args.channel ? await resolveChannel(args.channel) : undefined;
      const data = await call('files.list', { channel, count: clamp(args.limit, 20, 1, 100) });
      const files = data.files || [];
      if (!files.length) return 'No files found.';
      return ['id | name | title | type | size | created | user | channels', ...files.map((f) => [f.id, f.name || '', f.title || '', f.filetype || '', f.size ?? '', f.created ? new Date(f.created * 1000).toISOString() : '', f.user || '', (f.channels || []).join(',')].join(' | '))].join('\n');
    },
  ));
  ctx.tools.register(tool(
    'slack_file_get',
    'Download a Slack file into the project folder (downloads/). Needs the files:read scope.',
    {
      file_id: { type: 'string', required: true, description: 'Slack file ID (starts with F).' },
      filename: { type: 'string', description: 'Optional saved file name.' },
    }, ['file_id'],
    async (args) => {
      if (!args.file_id) throw new Error('file_id is required.');
      const token = await readCredential(cfg.botTokenRef);
      if (!token) throw new Error('Slack credential ' + cfg.botTokenRef + ' is not configured.');
      const data = await call('files.info', { file: args.file_id });
      const file = data.file || {};
      const url = file.url_private_download || file.url_private;
      if (!url) throw new Error('Slack file has no download URL.');
      const res = await fetch(url, { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error('Slack file download failed: HTTP ' + res.status);
      const dir = path.join(cfg.cwd || process.cwd(), 'downloads');
      fs.mkdirSync(dir, { recursive: true });
      const rawName = String(args.filename || file.name || ('slack-' + args.file_id));
      const safe = rawName.replace(/[\\/:*?"<>|]/g, '_');
      const target = path.join(dir, safe);
      fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()));
      return JSON.stringify({ ok: true, path: target, name: safe, type: file.filetype || file.mimetype || '', size: file.size ?? null, title: file.title || '' });
    },
  ));
  ctx.tools.register(tool(
    'slack_upload',
    'Upload a local file from the project folder to a Slack channel or thread. Needs the files:write scope.',
    {
      file_path: { type: 'string', required: true, description: 'Path of the file to upload. Relative paths use the project folder.' },
      channel: { type: 'string', required: true, description: 'Channel ID (C.../G.../D...) or #name.' },
      thread_ts: { type: 'string', description: 'Optional thread timestamp.' },
      title: { type: 'string', description: 'Optional file title.' },
      initial_comment: { type: 'string', description: 'Optional message text to send with the file.' },
    }, ['file_path', 'channel'],
    async (args) => {
      if (!cfg.allowPost) throw new Error('Slack posting is disabled in the plugin config (allowPost).');
      if (!args.file_path || !args.channel) throw new Error('file_path and channel are required.');
      const channel = await resolveChannel(args.channel);
      if (allowed.size && !allowed.has(channel)) throw new Error('Slack channel ' + channel + ' is not in allowedChannels.');
      const file = path.isAbsolute(args.file_path) ? args.file_path : path.join(cfg.cwd || process.cwd(), args.file_path);
      const stat = fs.statSync(file);
      const filename = path.basename(file);
      const up = await call('files.getUploadURLExternal', { filename, length: stat.size });
      const put = await fetch(up.upload_url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: fs.readFileSync(file), signal: AbortSignal.timeout(120000) });
      if (!put.ok) throw new Error('Slack upload failed: HTTP ' + put.status);
      const done = await call('files.completeUploadExternal', {
        files: JSON.stringify([{ id: up.file_id, title: args.title || filename }]),
        channel_id: channel,
        thread_ts: args.thread_ts,
        initial_comment: args.initial_comment,
      });
      return JSON.stringify({ ok: true, file_id: up.file_id, filename, channel, thread_ts: args.thread_ts || null, result: done.ok });
    },
  ));

  // Tools: Slack Lists (project tracker). Needs the lists:read scope.
  ctx.tools.register(tool(
    'slack_list_items',
    'Read items from a Slack List, for example a project tracker. Returns readable field text and user names. Optional filters: query, columns, only_open, updated_since. Use all=true or cursor to page. Use save=true to write the full result (text, csv, or json) to downloads/ and get the file path.',
    {
      list_id: { type: 'string', required: true, description: 'Slack List ID (starts with F).' },
      limit: { type: 'number', description: 'Items per page (1-5000). Default 100.' },
      cursor: { type: 'string', description: 'Pagination cursor from the previous call.' },
      all: { type: 'boolean', description: 'Fetch all pages (up to 20 pages or 5000 items).' },
      query: { type: 'string', description: 'Case-insensitive text filter over item field values and user names.' },
      columns: { type: 'string', description: 'Comma-separated field keys or column IDs to include.' },
      only_open: { type: 'boolean', description: 'Skip items whose todo_completed field is true.' },
      updated_since: { type: 'string', description: 'ISO date or Unix time. Keep items updated or created after this time.' },
      format: { type: 'string', description: 'Output format: text (default), csv, or json.' },
      save: { type: 'boolean', description: 'Write the result to downloads/ and return the path and a summary.' },
      filename: { type: 'string', description: 'Optional file name for save=true.' },
    }, ['list_id'],
    async (args) => {
      if (!args.list_id) throw new Error('list_id is required.');
      const users = await userMap();
      const format = String(args.format || 'text').toLowerCase();
      if (!['text', 'csv', 'json'].includes(format)) throw new Error('format must be text, csv, or json.');
      const wanted = args.columns ? String(args.columns).split(',').map((x) => x.trim().toLowerCase()).filter(Boolean) : null;
      const query = args.query ? String(args.query).toLowerCase() : '';
      let since = 0;
      if (args.updated_since) {
        const raw = String(args.updated_since).trim();
        const num = Number(raw);
        const parsed = Number.isFinite(num) ? (num < 1e12 ? num * 1000 : num) : Date.parse(raw);
        if (!Number.isFinite(parsed)) throw new Error('updated_since must be an ISO date or Unix time.');
        since = parsed;
      }
      const perPage = clamp(args.limit, 100, 1, 5000);
      const collected = [];
      let scanned = 0;
      let cursor = args.cursor;
      let next = '';
      let pages = 0;
      let capped = false;
      while (true) {
        const data = await call('slackLists.items.list', { list_id: args.list_id, limit: perPage, cursor });
        const pageItems = data.items || [];
        scanned += pageItems.length;
        collected.push(...pageItems);
        next = data.response_metadata?.next_cursor || '';
        pages++;
        if (!args.all || !next || pages >= 20 || collected.length >= 5000) { if (args.all && next && (pages >= 20 || collected.length >= 5000)) capped = true; break; }
        cursor = next;
      }
      const rows = buildListRows(collected, {
        users,
        wanted,
        query,
        onlyOpen: args.only_open === true || args.only_open === 'true',
        since,
      });
      const output = renderListOutput({ listId: args.list_id, rows, scanned, next, capped, format, users });
      if (args.save) {
        const ext = format === 'csv' ? 'csv' : format === 'json' ? 'json' : 'txt';
        const dir = path.join(cfg.cwd || process.cwd(), 'downloads');
        fs.mkdirSync(dir, { recursive: true });
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        const name = String(args.filename || ('slack-list-' + args.list_id + '-' + stamp + '.' + ext)).replace(/[\\/:*?"<>|]/g, '_');
        const target = path.join(dir, name);
        fs.writeFileSync(target, output, 'utf8');
        return JSON.stringify({ ok: true, path: target, items: rows.length, scanned, format, next_cursor: next || null, bytes: Buffer.byteLength(output) });
      }
      return clip(output);
    },
  ));

  // Tools: Slack Lists write. Needs lists:write.
  ctx.tools.register(tool(
    'slack_list_add_item',
    'Add an item (record) to a Slack List. Build initial_fields as JSON, for example [{"column_id":"Col...","rich_text":[...]}]. Needs the lists:write scope. Lists need a paid Slack plan.',
    {
      list_id: { type: 'string', required: true, description: 'Slack List ID (starts with F).' },
      initial_fields: { type: 'string', required: true, description: 'JSON array of field objects with column_id and value.' },
      parent_item_id: { type: 'string', description: 'Optional parent record ID for a subtask.' },
      duplicated_item_id: { type: 'string', description: 'Optional record ID to copy.' },
    }, ['list_id', 'initial_fields'],
    async (args) => {
      const fields = JSON.parse(String(args.initial_fields));
      if (!Array.isArray(fields)) throw new Error('initial_fields must be a JSON array.');
      const data = await call('slackLists.items.create', { list_id: args.list_id, initial_fields: JSON.stringify(fields), parent_item_id: args.parent_item_id, duplicated_item_id: args.duplicated_item_id });
      return clip(JSON.stringify(data));
    },
  ));
  ctx.tools.register(tool(
    'slack_list_update_item',
    'Update cells of a Slack List item. Build cells as JSON, for example [{"row_id":"Rec...","column_id":"Col...","rich_text":[...]}]. Needs the lists:write scope.',
    {
      list_id: { type: 'string', required: true, description: 'Slack List ID (starts with F).' },
      cells: { type: 'string', required: true, description: 'JSON array of cell objects.' },
    }, ['list_id', 'cells'],
    async (args) => {
      const cells = JSON.parse(String(args.cells));
      if (!Array.isArray(cells)) throw new Error('cells must be a JSON array.');
      const data = await call('slackLists.items.update', { list_id: args.list_id, cells: JSON.stringify(cells) });
      return clip(JSON.stringify(data));
    },
  ));
  ctx.tools.register(tool(
    'slack_list_delete_item',
    'Delete an item (record) from a Slack List. Needs the lists:write scope.',
    {
      list_id: { type: 'string', required: true, description: 'Slack List ID (starts with F).' },
      item_id: { type: 'string', required: true, description: 'Item (row) ID to delete, for example Rec....' },
    }, ['list_id', 'item_id'],
    async (args) => {
      const data = await call('slackLists.items.delete', { list_id: args.list_id, id: args.item_id });
      return clip(JSON.stringify(data));
    },
  ));

  // Socket Mode: receive Slack mentions and DMs, wake a DSH session, stream the reply.
  let botUserId;
  let botTeamId;
  let activeStream = null;
  const seen = new Set();
  let queue = Promise.resolve();

  ctx.on('agent/assistant-stream', (payload) => {
    try {
      const frame = payload?.frame;
      const agent = payload?.agent;
      if (!activeStream || !agent?.session || agent.session.id !== activeStream.sessionId) return;
      if (frame?.type === 'chunk' && frame.chunk?.type === 'text-delta' && typeof frame.chunk.text === 'string' && frame.chunk.text) activeStream.onDelta(frame.chunk.text);
    } catch { /* ignore */ }
  });

  const promptSession = async (sessionId, promptText) => {
    const make = () => ({ requestId: randomUUID(), sessionId, mode: 'queue', content: [{ type: 'text', text: promptText }] });
    try {
      return await ctx.sessionController.prompt(make(), new AbortController().signal);
    } catch (err) {
      const msg = String(err?.message || err);
      if (/session.*not found|session\/not-found/i.test(msg)) {
        await ctx.sessionController.create({ sessionId: cfg.sessionId, ...(cfg.cwd ? { cwd: cfg.cwd } : {}) });
        return await ctx.sessionController.prompt(make(), new AbortController().signal);
      }
      throw err;
    }
  };

  const answer = async (event, text, threadTs) => {
    const sessionId = cfg.sessionId;
    const captured = { text: '', started: false, turn: undefined };
    const waitReply = new Promise((resolve, reject) => {
      let dispose = () => {};
      const timer = setTimeout(() => { dispose(); reject(new Error('Timed out waiting for the DSH turn.')); }, 600000);
      dispose = ctx.on('session/event', (session, ev) => {
        if (session?.id !== sessionId) return;
        if (ev.type === 'turn/start') { captured.started = true; captured.turn = ev.data?.turn; captured.text = ''; }
        else if (ev.type === 'assistant/message' && captured.started) { const part = textOf(ev.data?.message); if (part) captured.text = part; }
        else if (ev.type === 'turn/end' && captured.started && ev.data?.turn === captured.turn) {
          clearTimeout(timer); dispose(); resolve({ reason: ev.data?.reason });
        }
      });
    });
    const prompt = [
      'A Slack message arrived. Reply to the sender.',
      'Slack channel ID: ' + event.channel,
      'Reply thread timestamp: ' + threadTs,
      'Sender: <@' + event.user + '> (' + event.user + ')',
      '',
      'Message:',
      text,
      '',
      'Write a concise reply. The Slack bridge posts your final answer to the thread automatically. Do not call slack_send for this reply.',
      'Slack Lists and files can be found with slack_files_list. Do not ask the user for a list ID when the name is known.',
      'Do not read the DSH credential store or call the Slack API directly. Use the slack_* tools (slack_files_list, slack_list_items, slack_history, slack_send, slack_upload).',
    ].join('\n');

    let streamTs;
    let placeholderTs;
    let flushTimer;
    let pending = '';
    let closed = false;
    const flush = async () => {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = undefined; }
      if (!streamTs || !pending) return;
      const piece = pending; pending = '';
      for (const part of chunks(piece, 11000)) {
        try { await call('chat.appendStream', { channel: event.channel, ts: streamTs, markdown_text: part }); }
        catch (err) { log('warn', 'appendStream failed:', err?.message || err); break; }
      }
    };
    const onDelta = (delta) => {
      if (closed) return;
      pending += delta;
      if (!flushTimer) flushTimer = setTimeout(() => { flushTimer = undefined; flush().catch(() => {}); }, 900);
    };
    activeStream = { sessionId, onDelta };
    try {
      try {
        if (!botUserId || !botTeamId) { const auth = await call('auth.test', {}); botUserId = botUserId || auth.user_id; botTeamId = botTeamId || auth.team_id; }
        const started = await call('chat.startStream', {
          channel: event.channel,
          thread_ts: threadTs,
          recipient_user_id: event.user,
          recipient_team_id: botTeamId,
          markdown_text: ':hourglass_flowing_sand: DSH is working...',
        });
        streamTs = started.ts;
      } catch (err) {
        log('warn', 'startStream failed, using a placeholder message:', err?.message || err);
        try {
          const posted = await call('chat.postMessage', { channel: event.channel, thread_ts: threadTs, text: ':hourglass_flowing_sand: DSH is working...', unfurl_links: 'false', unfurl_media: 'false' });
          placeholderTs = posted.ts;
        } catch (err2) { log('warn', 'placeholder post failed:', err2?.message || err2); }
      }
      await promptSession(sessionId, prompt);
      const result = await waitReply;
      closed = true;
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = undefined; }
      await flush();
      let reply = captured.text.trim();
      if (!reply) {
        const kind = result?.reason?.kind;
        reply = kind === 'error' ? 'DSH could not complete the reply. Check the DSH session for details.' : '(No reply text.)';
      }
      const parts = chunks(reply, 3800);
      if (streamTs) { try { await call('chat.stopStream', { channel: event.channel, ts: streamTs }); } catch (err) { log('warn', 'stopStream failed:', err?.message || err); } }
      const targetTs = streamTs || placeholderTs;
      if (targetTs) {
        try { await call('chat.update', { channel: event.channel, ts: targetTs, text: parts[0] }); }
        catch (err) {
          log('warn', 'chat.update failed, posting a new message:', err?.message || err);
          await call('chat.postMessage', { channel: event.channel, thread_ts: threadTs, text: parts[0], unfurl_links: 'false', unfurl_media: 'false' });
        }
        for (const extra of parts.slice(1)) await call('chat.postMessage', { channel: event.channel, thread_ts: threadTs, text: extra, unfurl_links: 'false', unfurl_media: 'false' });
      } else {
        for (const part of parts) await call('chat.postMessage', { channel: event.channel, thread_ts: threadTs, text: part, unfurl_links: 'false', unfurl_media: 'false' });
      }
    } catch (err) {
      closed = true;
      if (flushTimer) clearTimeout(flushTimer);
      log('warn', 'Slack reply failed:', err?.message || err);
      const msg = 'DSH error: ' + (err?.message || 'unknown error');
      if (streamTs) { try { await call('chat.stopStream', { channel: event.channel, ts: streamTs }); } catch { /* ignore */ } }
      try {
        if (streamTs || placeholderTs) await call('chat.update', { channel: event.channel, ts: streamTs || placeholderTs, text: msg });
        else await call('chat.postMessage', { channel: event.channel, thread_ts: threadTs, text: msg });
      } catch { /* ignore */ }
    } finally {
      closed = true;
      if (flushTimer) clearTimeout(flushTimer);
      if (activeStream && activeStream.sessionId === sessionId) activeStream = null;
    }
  };
  const onEvent = (event) => {
    try {
      if (isPaused()) return;
      const isMention = event.type === 'app_mention';
      const isDm = event.type === 'message' && event.channel_type === 'im' && !event.subtype && !event.bot_id;
      if (!isMention && !isDm) return;
      if (event.bot_id || (botUserId && event.user === botUserId)) return;
      if (allowed.size && !allowed.has(event.channel)) return;
      const key = event.channel + ':' + event.ts;
      if (seen.has(key)) return;
      seen.add(key); if (seen.size > 500) seen.delete(seen.values().next().value);
      const text = String(event.text || '').replace(/<@[A-Z0-9]+>/g, '').trim();
      if (!text) return;
      const threadTs = event.thread_ts || event.ts;
      queue = queue.then(() => answer(event, text, threadTs)).catch((err) => log('error', 'Slack message handling failed:', err?.message || err));
    } catch (err) { log('warn', 'Slack event error:', err?.message || err); }
  };
  ctx.effect(() => {
    let alive = true;
    let timer;
    let socket;
    const later = (ms) => { if (alive) { clearTimeout(timer); timer = setTimeout(connect, ms); } };
    async function connect() {
      if (!alive || socket) return;
      if (isPaused()) { socketState = 'paused'; return; }
      try {
        const appToken = await readCredential(cfg.appTokenRef);
        const ready = async (ref) => { const v = await readCredential(ref); return Boolean(v) && !/REPLACE_ME/.test(String(v)); };
        const refreshReady = (await ready(cfg.appRefreshTokenRef)) && (await ready(cfg.clientIdRef)) && (await ready(cfg.clientSecretRef));
        if (!appToken || appToken === PLACEHOLDER_APP) {
          if (refreshReady) {
            try { await refreshAppToken(); } catch (err) { log('warn', 'App-Level token refresh failed:', err?.message || err); }
          }
          const now = await readCredential(cfg.appTokenRef);
          if (!now || now === PLACEHOLDER_APP) { socketState = 'off'; later(20000); return; }
        }
        if (typeof WebSocket === 'undefined') { log('warn', 'WebSocket is not available in this runtime. Socket Mode is off.'); return; }
        if (!botUserId || !botTeamId) { const auth = await call('auth.test', {}); botUserId = botUserId || auth.user_id; botTeamId = botTeamId || auth.team_id; }
        if (appExpiresAt && Date.now() > appExpiresAt - 3600000) { try { await refreshAppToken(); } catch (err) { log('warn', 'App-Level token refresh failed:', err?.message || err); } }
        socketState = 'connecting';
        let open;
        try {
          open = await call('apps.connections.open', {}, cfg.appTokenRef);
        } catch (err) {
          if (/token_expired|invalid_auth|token_revoked|not_authed/i.test(String(err?.message || err))) {
            log('warn', 'App-Level token expired. Refreshing the App-Level token.');
            await refreshAppToken();
            open = await call('apps.connections.open', {}, cfg.appTokenRef);
          } else throw err;
        }
        const ws = new WebSocket(open.url);
        socket = ws;
        ws.addEventListener('open', () => { socketState = 'connected'; log('info', 'Socket Mode connected.'); });
        ws.addEventListener('message', (ev) => {
          let msg; try { msg = JSON.parse(String(ev.data)); } catch { return; }
          if (msg.envelope_id) { try { ws.send(JSON.stringify({ envelope_id: msg.envelope_id })); } catch { /* ignore */ } }
          if (msg.type === 'events_api' && msg.payload?.event) onEvent(msg.payload.event);
          if (msg.type === 'disconnect') { try { ws.close(); } catch { /* ignore */ } }
        });
        ws.addEventListener('close', () => { if (socket === ws) socket = undefined; if (socketState === 'connected') socketState = 'reconnecting'; later(3000); });
        ws.addEventListener('error', () => { /* close follows */ });
      } catch (err) {
        if (isPaused()) { socketState = 'paused'; return; }
        socketState = 'error';
        log('warn', 'Socket Mode connect failed:', err?.message || err);
        later(15000);
      }
    }
    let lastPaused = isPaused();
    const controlTimer = setInterval(() => {
      if (!alive) return;
      const paused = isPaused();
      if (paused) {
        socketState = 'paused';
        if (socket) { const current = socket; socket = undefined; try { current.close(); } catch { /* ignore */ } }
        clearTimeout(timer);
        if (!lastPaused) log('info', 'Slack connection paused. DSH stays open.');
        lastPaused = true;
      } else if (lastPaused) {
        lastPaused = false;
        log('info', 'Slack connection resumed.');
        connect();
      }
    }, 1000);
    connect();
    return () => { alive = false; clearTimeout(timer); clearInterval(controlTimer); if (socket) { try { socket.close(); } catch { /* ignore */ } socket = undefined; } };
  });
}
