/**
 * Lisab changelogi kirje git-muudatuste põhjal. Kasutaja põhjus:
 *   - keskkonnamuutuja CASSTUDY_REASON
 *   - viimase commiti sõnum (read Case study: / Põhjus: / Why: / Reason:)
 * Kui põhjus puudub, täidetakse aiReasoning automaatse mõttekäiguga (failiteed).
 *
 * Käivitus: node scripts/casestudy-ingest-git.mjs [--staged|--working|--last-commit]
 * Vaikimisi: staged, kui tühi siis working tree muudatused (välja arvatud kui --staged forced)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  inferTreesFromFiles,
  buildAutoThoughtProcess,
  extractUserReason,
} from './casestudy-reasoning.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const CHANGELOG_PATH = path.join(ROOT, 'data', 'casestudy-changelog.json');

function sh(cmd, opts = {}) {
  try {
    return execSync(cmd, { encoding: 'utf8', cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'], ...opts }).trim();
  } catch {
    return '';
  }
}

function inGit() {
  return sh('git rev-parse --is-inside-work-tree') === 'true';
}

function listStaged() {
  return sh('git diff --cached --name-only')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function listWorking() {
  return sh('git diff --name-only')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function listLastCommit() {
  return sh('git show --pretty=format: --name-only HEAD')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function diffFingerprint(mode) {
  let diff = '';
  if (mode === 'last-commit') diff = sh('git show --pretty=format: HEAD');
  else if (mode === 'staged') diff = sh('git diff --cached');
  else if (mode === 'working') diff = sh('git diff');
  return crypto.createHash('sha256').update(diff || '(empty)').digest('hex').slice(0, 16);
}

function headSha() {
  return sh('git rev-parse HEAD') || 'no-head';
}

function shortTitle(files) {
  const base = files.map((f) => path.basename(f));
  const uniq = [...new Set(base)];
  if (uniq.length <= 3) return `Muudatused: ${uniq.join(', ')}`;
  return `Muudatused: ${uniq.slice(0, 3).join(', ')} +${uniq.length - 3}`;
}

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function main() {
  const argv = process.argv.slice(2);
  const lastCommit = argv.includes('--last-commit');
  const forceStaged = argv.includes('--staged');
  const forceWorking = argv.includes('--working');

  if (!inGit()) {
    console.warn('[casestudy-ingest] Pole git repo — changelogi ei lisatud.');
    process.exit(0);
  }

  let files = [];
  let mode = '';

  if (lastCommit) {
    files = listLastCommit();
    mode = 'last-commit';
  } else if (forceStaged) {
    files = listStaged();
    mode = 'staged';
  } else if (forceWorking) {
    files = listWorking();
    mode = 'working';
  } else {
    files = listStaged();
    mode = 'staged';
    if (!files.length) {
      files = listWorking();
      mode = 'working';
    }
  }

  files = files.filter((f) => !f.startsWith('node_modules/') && f !== '');
  if (!files.length) {
    console.log('[casestudy-ingest] Pole muudetud faile (proovi --last-commit pärast commitit).');
    process.exit(0);
  }

  const head = headSha();
  const fp = `${head}:${mode}:${diffFingerprint(mode)}`;

  const raw = await fs.readFile(CHANGELOG_PATH, 'utf8');
  const data = JSON.parse(raw);
  const entries = Array.isArray(data.entries) ? data.entries : [];

  if (entries.some((e) => e.ingestFingerprint === fp)) {
    console.log('[casestudy-ingest] Sama diff on juba logitud — vahele jäetud.');
    process.exit(0);
  }

  const commitMsg = sh('git log -1 --format=%B');
  const userReason = extractUserReason(process.env.CASSTUDY_REASON, commitMsg);

  const thought = buildAutoThoughtProcess(files);
  const entry = {
    id: `git-auto-${fp.slice(0, 12)}`,
    date: today(),
    title: shortTitle(files),
    what: `Git (${mode}): ${files.join(', ')}`,
    files,
    trees: inferTreesFromFiles(files),
    whyArticle: process.env.CASSTUDY_WHY_ARTICLE === '1',
    reasoningUser: userReason ? userReason.text : null,
    aiReasoning: userReason ? null : thought,
    source: 'git-auto',
    ingestFingerprint: fp,
    ingestMode: mode,
    reasonSource: userReason ? userReason.source : null,
  };

  entries.push(entry);
  data.entries = entries;

  const out = JSON.stringify(data, null, 2) + '\n';
  await fs.writeFile(CHANGELOG_PATH, out, 'utf8');
  console.log(`[casestudy-ingest] Lisatud kirje ${entry.id} (${files.length} faili, ${mode}).`);
  if (userReason) console.log(`[casestudy-ingest] Põhjus: ${userReason.source}`);
  else console.log('[casestudy-ingest] Põhjus: automaatne mõttekäik (failidest).');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
