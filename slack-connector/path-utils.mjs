// Resolve the plugin working directory. Relative paths use the slack-connector/ folder as the base.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url));

export function resolveCwd(value, baseDir = PLUGIN_DIR) {
  const raw = value === undefined || value === null ? '' : String(value).trim();
  if (!raw) return undefined;
  return path.resolve(baseDir, raw);
}
