#!/usr/bin/env node
/**
 * QA-03 guard: fail the build when the UI asks for an i18n key that the
 * dictionaries do not define, which is how "posts.contentPlaceholder" reached
 * users as raw text.
 *
 * Usage: node scripts/check-i18n.mjs   (wired into `prebuild`)
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const I18N_FILE = join(ROOT, 'src/lib/i18n.ts');

const source = readFileSync(I18N_FILE, 'utf8');

/** Collect dotted keys from one language block of i18n.ts. */
function collectKeys(block) {
  const keys = new Set();
  const stack = [];
  for (const rawLine of block.split('\n')) {
    const line = rawLine.replace(/\/\/.*$/, '');
    if (!line.trim()) continue;
    const closeMatch = line.match(/^\s*\},?\s*$/);
    if (closeMatch) {
      stack.pop();
      continue;
    }
    const openMatch = line.match(/^\s*([A-Za-z0-9_]+)\s*:\s*\{\s*$/);
    if (openMatch) {
      stack.push(openMatch[1]);
      continue;
    }
    const leafMatch = line.match(/^\s*([A-Za-z0-9_]+)\s*:/);
    if (leafMatch && stack.length > 0) {
      const full = [...stack, leafMatch[1]].join('.');
      // resources are shaped { ar: { translation: {...} } }; t() starts below that
      keys.add(full.replace(/^(ar|en)\.translation\./, ''));
    }
  }
  return keys;
}

const arStart = source.indexOf('ar: {');
const enStart = source.indexOf('en: {');
if (arStart === -1 || enStart === -1) {
  console.error('check-i18n: could not locate the ar/en blocks in src/lib/i18n.ts');
  process.exit(1);
}
const arKeys = collectKeys(source.slice(arStart, enStart));
const enKeys = collectKeys(source.slice(enStart));

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) walk(full);
    else if (['.ts', '.tsx'].includes(extname(entry)) && !full.endsWith('i18n.ts')) files.push(full);
  }
})(join(ROOT, 'src'));

const used = new Map();
const callRe = /\bt\(\s*['"]([A-Za-z0-9_.]+)['"]/g;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  let m;
  while ((m = callRe.exec(text)) !== null) {
    if (!used.has(m[1])) used.set(m[1], file.replace(ROOT + '/', ''));
  }
}

const missing = [...used.entries()].filter(([key]) => !arKeys.has(key) || !enKeys.has(key));

if (missing.length > 0) {
  console.error(`check-i18n: ${missing.length} translation key(s) are used but not defined:`);
  for (const [key, file] of missing.sort()) {
    const where = [!arKeys.has(key) ? 'ar' : null, !enKeys.has(key) ? 'en' : null].filter(Boolean).join('+');
    console.error(`  - ${key}  (missing in ${where})  used in ${file}`);
  }
  process.exit(1);
}

console.log(`check-i18n: ${used.size} keys used, all defined in ar and en.`);
