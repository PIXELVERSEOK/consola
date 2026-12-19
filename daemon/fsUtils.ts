import fs from 'node:fs';
import path from 'node:path';

/**
 * Verifies a resolved path remains strictly inside an allowed base directory
 * (or equals the base directory when allowExact is true).
 */
export function isPathInsideBase(
  candidatePath: string,
  baseDir: string,
  allowExact = false
): boolean {
  const resolvedCandidate = path.resolve(candidatePath);
  const resolvedBase = path.resolve(baseDir);
  if (allowExact && resolvedCandidate === resolvedBase) return true;
  const prefix = resolvedBase.endsWith(path.sep) ? resolvedBase : `${resolvedBase}${path.sep}`;
  return resolvedCandidate.startsWith(prefix);
}

export function safeStatSync(targetPath: string): fs.Stats | null {
  try {
    return fs.statSync(targetPath);
  } catch {
    return null;
  }
}

export function safeExistsSync(targetPath: string): boolean {
  try {
    return fs.existsSync(targetPath);
  } catch {
    return false;
  }
}

export function safeReadTextSync(targetPath: string): string | null {
  try {
    return fs.readFileSync(targetPath, 'utf8');
  } catch {
    return null;
  }
}

export function safeReadJsonSync(targetPath: string): unknown | null {
  const raw = safeReadTextSync(targetPath);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function safeReadDirSync(dirPath: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }
}

export function isExecutableFileSync(filePath: string): boolean {
  const stat = safeStatSync(filePath);
  if (!stat || !stat.isFile()) return false;
  if (process.platform === 'win32') {
    return true;
  }
  try {
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Minimal iterative Valve VDF/ACF parser (immune to regex backtracking).
 * Produces nested objects with lowercase keys for consistent lookup.
 */
export interface VdfObject {
  [key: string]: string | VdfObject;
}

export function parseVdf(content: string): VdfObject {
  const tokens: string[] = [];
  let i = 0;
  const len = content.length;

  while (i < len) {
    const ch = content[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }
    if (ch === '/' && content[i + 1] === '/') {
      while (i < len && content[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '{' || ch === '}') {
      tokens.push(ch);
      i += 1;
      continue;
    }
    if (ch === '"') {
      i += 1;
      let str = '';
      while (i < len && content[i] !== '"') {
        if (content[i] === '\\' && i + 1 < len) {
          const next = content[i + 1];
          if (next === 'n') str += '\n';
          else if (next === 't') str += '\t';
          else str += next;
          i += 2;
        } else {
          str += content[i];
          i += 1;
        }
      }
      if (i < len && content[i] === '"') i += 1;
      tokens.push(str);
      continue;
    }
    // Unquoted token
    let str = '';
    while (
      i < len &&
      content[i] !== ' ' &&
      content[i] !== '\t' &&
      content[i] !== '\r' &&
      content[i] !== '\n' &&
      content[i] !== '{' &&
      content[i] !== '}'
    ) {
      str += content[i];
      i += 1;
    }
    if (str) tokens.push(str);
  }

  const root: VdfObject = {};
  const stack: VdfObject[] = [root];
  let idx = 0;

  while (idx < tokens.length) {
    const tok = tokens[idx];
    idx += 1;
    if (tok === '}') {
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (tok === '{') continue;

    const current = stack[stack.length - 1];
    const next = tokens[idx];
    if (next === '{') {
      idx += 1;
      const child: VdfObject = {};
      current[tok.toLowerCase()] = child;
      stack.push(child);
    } else if (next !== undefined && next !== '}') {
      idx += 1;
      current[tok.toLowerCase()] = next;
    }
  }

  return root;
}

/**
 * Simple indentation-based YAML subset parser for Lutris game configs (`*.yml`).
 */
export function parseSimpleYaml(content: string): Record<string, Record<string, string> | string> {
  const result: Record<string, Record<string, string> | string> = {};
  let currentSection: string | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+#.*$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }

    if (indent === 0) {
      if (val === '') {
        currentSection = key;
        if (!result[key] || typeof result[key] === 'string') {
          result[key] = {};
        }
      } else {
        currentSection = null;
        result[key] = val;
      }
    } else if (currentSection) {
      const section = result[currentSection];
      if (section && typeof section === 'object') {
        section[key] = val;
      }
    }
  }

  return result;
}

/**
 * Parses a FreeDesktop `.desktop` file's `[Desktop Entry]` section safely.
 */
export function parseDesktopEntry(content: string): Record<string, string> {
  const entry: Record<string, string> = {};
  let inDesktopEntry = false;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      inDesktopEntry = line === '[Desktop Entry]';
      continue;
    }
    if (!inDesktopEntry) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    if (!(key in entry)) {
      entry[key] = val;
    }
  }

  return entry;
}

export function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function titleFromFilename(filePath: string): string {
  const base = path.basename(filePath, path.extname(filePath));
  return base
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || path.basename(filePath);
}

export function bytesToGb(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Number((bytes / (1024 * 1024 * 1024)).toFixed(2));
}
