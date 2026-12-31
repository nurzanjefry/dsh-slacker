// Pure helpers for Slack List filters and output. No host APIs or dependencies.

export const richTextToText = (node) => {
  if (node === null || node === undefined) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(richTextToText).join('');
  if (typeof node === 'object') {
    if (typeof node.text === 'string') return node.text;
    if (Array.isArray(node.elements)) return node.elements.map(richTextToText).join('');
    return '';
  }
  return String(node);
};

export const clip = (text, max = 120000) => (text.length > max ? text.slice(0, max) + '\n(truncated at ' + max + ' chars; reduce limit or page with cursor)' : text);

export const slackLinkText = (raw) => {
  const v = String(raw || '').trim();
  if (!v) return '';
  if (v.startsWith('[') || v.startsWith('{')) {
    try { const parsed = JSON.parse(v); return richTextToText(parsed).replace(/\s+/g, ' ').trim(); } catch { return v; }
  }
  return v;
};

const labelOf = (f) => (f.key && !/^Col[0-9A-Za-z]+$/.test(f.key)) ? f.key : (f.column_id || f.key || '');

const valueOf = (f, users) => {
  if (typeof f.text === 'string' && f.text.trim()) return f.text.replace(/\s+/g, ' ').trim();
  if (Array.isArray(f.user)) return f.user.map((u) => users.get(u) || u).join(', ');
  if (typeof f.user === 'string' && f.user) return users.get(f.user) || f.user;
  if (typeof f.value === 'boolean') return String(f.value);
  return slackLinkText(f.value).replace(/\s+/g, ' ').trim();
};

// Build rows. Filters (query, only_open, updated_since) inspect all fields;
// the columns option only limits the fields that are shown.
export function buildListRows(items, { users = new Map(), wanted = null, query = '', onlyOpen = false, since = 0 } = {}) {
  const q = String(query || '').toLowerCase();
  const wantedSet = wanted && wanted.length ? wanted.map((x) => String(x).toLowerCase()) : null;
  const rows = [];
  for (const item of items || []) {
    const allFields = (item.fields || []).map((f) => ({ key: f.key || '', column_id: f.column_id || '', label: labelOf(f), value: valueOf(f, users) }));
    if (onlyOpen && allFields.some((f) => /completed/i.test(f.key) && String(f.value).toLowerCase() === 'true')) continue;
    const created = item.date_created ? (Number(item.date_created) < 1e12 ? Number(item.date_created) * 1000 : Number(item.date_created)) : 0;
    const updated = item.updated_timestamp ? (Number.isFinite(Number(item.updated_timestamp)) ? (Number(item.updated_timestamp) < 1e12 ? Number(item.updated_timestamp) * 1000 : Number(item.updated_timestamp)) : Date.parse(item.updated_timestamp)) : 0;
    if (since && Math.max(updated || 0, created || 0) < since) continue;
    if (q && !allFields.some((f) => String(f.value).toLowerCase().includes(q))) continue;
    const fields = wantedSet ? allFields.filter((f) => wantedSet.includes(String(f.key).toLowerCase()) || wantedSet.includes(String(f.column_id).toLowerCase())) : allFields;
    rows.push({ item, fields, created });
  }
  return rows;
}

export function renderListOutput({ listId, rows, scanned, next = '', capped = false, format = 'text', users = new Map() }) {
  if (format === 'csv') {
    const labels = [];
    for (const r of rows) for (const f of r.fields) if (!labels.includes(f.label)) labels.push(f.label);
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    return [['item_id', 'created', 'created_by', ...labels].map(esc).join(','), ...rows.map((r) => {
      const map = new Map(r.fields.map((f) => [f.label, f.value]));
      return [r.item.id, r.created ? new Date(r.created).toISOString() : '', users.get(r.item.created_by) || r.item.created_by || '', ...labels.map((l) => map.get(l) ?? '')].map(esc).join(',');
    })].join('\n');
  }
  if (format === 'json') {
    return JSON.stringify({ list_id: listId, count: rows.length, scanned, next_cursor: next || null, items: rows.map((r) => ({ id: r.item.id, created: r.created || null, created_by: users.get(r.item.created_by) || r.item.created_by || '', fields: r.fields })) });
  }
  const lines = ['List ' + listId + ': ' + rows.length + ' item(s) shown' + (rows.length !== scanned ? ' of ' + scanned + ' scanned' : '')];
  for (const r of rows) {
    lines.push('Item ' + r.item.id + ' | created ' + (r.created ? new Date(r.created).toISOString() : '') + ' | by ' + (users.get(r.item.created_by) || r.item.created_by || ''));
    for (const f of r.fields) lines.push('  ' + (f.key ? 'key=' + f.key + ' ' : '') + (f.column_id ? 'column_id=' + f.column_id + ' ' : '') + '= ' + f.value);
  }
  lines.push(next ? 'next_cursor: ' + next : 'next_cursor: (none)');
  if (capped) lines.push('Stopped at the all=true cap (20 pages or 5000 items). Use cursor to continue.');
  return lines.join('\n');
}
