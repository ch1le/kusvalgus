/**
 * Loeb data/casestudy-changelog.json ja uuendab public/casestudy.html
 * markerite vahelisi blokke.
 *
 * Käivitus: npm run casestudy:sync
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveReasoningParts, buildAutoThoughtProcess } from './casestudy-reasoning.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const CHANGELOG_PATH = path.join(ROOT, 'data', 'casestudy-changelog.json');
const HTML_PATH = path.join(ROOT, 'public', 'casestudy.html');

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveReasoning(entry) {
  const parts = resolveReasoningParts(entry, buildAutoThoughtProcess);
  if (parts.type === 'user') {
    const src =
      entry.reasonSource === 'env'
        ? ' <span class="casestudy-src">(CASSTUDY_REASON)</span>'
        : entry.reasonSource === 'commit'
          ? ' <span class="casestudy-src">(commiti sõnum)</span>'
          : '';
    return {
      type: 'user',
      html: `<dt>Kasutaja põhjendus${src}</dt><dd>${esc(parts.text)}</dd>`,
    };
  }
  if (parts.type === 'auto') {
    const isIngest = entry.source === 'git-auto';
    const label = isIngest ? 'Automaatne mõttekäik (git-ingest)' : 'Automaatne heuristika';
    return {
      type: 'ai',
      html: `<dt><span class="tag ai">AI logi</span> — ${esc(label)}</dt><dd>${esc(parts.text)}</dd>`,
    };
  }
  return {
    type: 'ai',
    html: `<dt><span class="tag ai">AI logi</span> (changelog)</dt><dd>${esc(parts.text)}</dd>`,
  };
}

function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    const da = String(a.date || '');
    const db = String(b.date || '');
    if (da !== db) return db.localeCompare(da);
    return String(b.id || '').localeCompare(String(a.id || ''));
  });
}

function entryInTree(entry, treeId) {
  const trees = Array.isArray(entry.trees) ? entry.trees : [];
  return trees.includes(treeId);
}

function renderChangelog(entries, generatedAt) {
  const sorted = sortEntries(entries);
  const items = sorted
    .map((e) => {
      const files = (e.files || []).map((f) => `<code>${esc(f)}</code>`).join(', ') || '—';
      const trees = (e.trees || []).join(', ') || '—';
      const r = resolveReasoning(e);
      return `
        <article class="casestudy-log-item">
          <h3 class="casestudy-log-item__title">${esc(e.title || e.id)}</h3>
          <p class="casestudy-log-item__meta"><strong>${esc(e.date || '?')}</strong> · id: <code>${esc(e.id)}</code> · puud: <code>${esc(trees)}</code>${e.source === 'git-auto' ? ' · <span class="tag user" style="font-size:0.72rem;">git-auto</span>' : ''}${e.ingestMode ? ` · <code>${esc(e.ingestMode)}</code>` : ''}${e.whyArticle ? ' · <span class="tag ai">whyArticle</span>' : ''}</p>
          <p class="casestudy-log-item__what"><strong>Muudatus:</strong> ${esc(e.what || '—')}</p>
          <p class="casestudy-log-item__files"><strong>Failid:</strong> ${files}</p>
          <dl class="casestudy-log-item__why">${r.html}</dl>
        </article>`;
    })
    .join('\n');

  return `
    <section class="casestudy-changelog-auto" id="casestudy-changelog-auto" aria-labelledby="changelog-auto-h">
      <h2 id="changelog-auto-h">Muudatuste logi <span class="casestudy-sync-badge">automaatne</span></h2>
      <p class="casestudy-sync-meta">Allikas: <code>data/casestudy-changelog.json</code> (git-ingest + sünk) · genereeritud: <time datetime="${esc(generatedAt)}">${esc(generatedAt)}</time> · soovitus: <code>npm run casestudy</code></p>
      <div class="casestudy-log-list">
        ${items || '<p class="muted">Logi on tühi — käivita <code>npm run casestudy</code> (git-ingest lisab kirjed).</p>'}
      </div>
    </section>`;
}

function renderTreeBlock(title, entries, treeId) {
  const sorted = sortEntries(entries.filter((e) => entryInTree(e, treeId)));
  if (!sorted.length) {
    return `<aside class="casestudy-sync-tree" data-tree="${esc(treeId)}">
      <h3 class="casestudy-sync-tree__h">${esc(title)}</h3>
      <p class="casestudy-sync-tree__empty">Changelogis pole veel selle puuga (<code>${esc(treeId)}</code>) seotud kirjeid. Käivita <code>npm run casestudy</code> pärast muudatusi.</p>
    </aside>`;
  }
  const lis = sorted
    .map((e) => {
      const r = resolveReasoning(e);
      const hint = r.type === 'user' ? 'kasutaja põhjendus logis' : 'põhjendus / oletus logis';
      return `        <li><strong>${esc(e.date)}</strong> — ${esc(e.title || e.id)}: ${esc(e.what || '')} <span class="casestudy-sync-tree__hint">(${esc(hint)})</span></li>`;
    })
    .join('\n');
  return `<aside class="casestudy-sync-tree" data-tree="${esc(treeId)}">
      <h3 class="casestudy-sync-tree__h">${esc(title)}</h3>
      <p class="casestudy-sync-tree__lead">Kirjed, kus <code>trees</code> sisaldab <strong>${esc(treeId)}</strong>. Täielik logi: <a href="#casestudy-changelog-auto">muudatuste logi</a>.</p>
      <ul class="casestudy-sync-tree__ul">
${lis}
      </ul>
    </aside>`;
}

function renderWhyArticles(entries) {
  const sorted = sortEntries(entries.filter((e) => e.whyArticle === true));
  if (!sorted.length) {
    return '<p class="casestudy-sync-why-empty muted">Ükski kirje pole märgitud <code>whyArticle: true</code> — käsitsi „Miks-ahelad“ jäävad põhiliseks.</p>';
  }
  return sorted
    .map((e) => {
      const r = resolveReasoning(e);
      const files = (e.files || []).map((f) => `<code>${esc(f)}</code>`).join(', ') || '—';
      const slug = String(e.id || 'entry').replace(/[^a-zA-Z0-9_-]/g, '-');
      return `
      <article class="why-node why-node--synced" id="sync-why-${esc(slug)}">
        <h3><span class="tag ai">Sünk</span> ${esc(e.title || e.id)}</h3>
        <dl>
          <dt>Kuupäev / id</dt>
          <dd><strong>${esc(e.date)}</strong> · <code>${esc(e.id)}</code></dd>
          <dt>Muudatus</dt>
          <dd>${esc(e.what || '—')}</dd>
          <dt>Failid</dt>
          <dd>${files}</dd>
          ${r.html}
        </dl>
      </article>`;
    })
    .join('\n');
}

function replaceRegion(html, name, inner) {
  const start = `<!-- CASSTUDY:SYNC:${name} -->`;
  const end = `<!-- /CASSTUDY:SYNC:${name} -->`;
  const i = html.indexOf(start);
  const j = html.indexOf(end);
  if (i === -1 || j === -1 || j < i) {
    throw new Error(`Puuduvad markerid: ${start} ... ${end}`);
  }
  const before = html.slice(0, i + start.length);
  const after = html.slice(j);
  return `${before}\n${inner}\n    ${end}${after.slice(end.length)}`;
}

async function main() {
  const raw = await fs.readFile(CHANGELOG_PATH, 'utf8');
  const data = JSON.parse(raw);
  const entries = Array.isArray(data.entries) ? data.entries : [];
  const generatedAt = new Date().toISOString();

  let html = await fs.readFile(HTML_PATH, 'utf8');
  html = html.replace(/\r\n/g, '\n');

  html = replaceRegion(html, 'CHANGELOG', renderChangelog(entries, generatedAt));
  html = replaceRegion(
    html,
    'TREE_FULL',
    renderTreeBlock('Seotud muudatused (ülemine — kogu toode)', entries, 'full')
  );
  html = replaceRegion(
    html,
    'TREE_SUN2',
    renderTreeBlock('Seotud muudatused (avalehe puu — sun2)', entries, 'sun2')
  );
  html = replaceRegion(html, 'WHY', renderWhyArticles(entries));

  await fs.writeFile(HTML_PATH, html, 'utf8');
  console.log('OK: public/casestudy.html uuendatud (changelog + puude blokid + why sünk).');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
