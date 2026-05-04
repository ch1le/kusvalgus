/**
 * Jagatud loogika: puude määramine, kasutaja põhjuse lugemine, automaatne „mõttekäik“.
 */

/** @param {string[]} files */
export function inferTreesFromFiles(files) {
  const set = new Set(['full']);
  const blob = files.join(' ').toLowerCase();
  if (files.some((f) => /sun2\.html$/i.test(f) || /sun2/i.test(f))) set.add('sun2');
  if (/casestudy\.html|casestudy-changelog/i.test(blob)) set.add('full');
  return [...set];
}

/**
 * @param {string[]} files
 * @returns {string} pikem eestikeelne oletus (ilma kasutaja põhjenduseta)
 */
export function buildAutoThoughtProcess(files) {
  const f = files.filter(Boolean);
  if (!f.length) return 'Faililoend oli tühi — ei saa järeldusi teha.';

  const parts = [];
  const lower = f.map((x) => x.toLowerCase());

  if (lower.some((p) => p.includes('sun2.html'))) {
    parts.push(
      'Avalehe (sun2) faili muudatus mõjutab tavaliselt esmamuljet, hero copy’t, taustagraafikat või diagrammi tsüklit; eesmärk on hoida maandumisleht analüüsivaatega visuaalselt ja semantiliselt kooskõlas.'
    );
  }
  if (lower.some((p) => p.includes('sun.html'))) {
    parts.push('sun.html muudatused puudutavad analüüsi voo struktuuri või paneelide kuvamist.');
  }
  if (lower.some((p) => p.includes('sun.js'))) {
    parts.push(
      'sun.js keskendub arvutustele, graafikute renderdusele ja kaardikihile — muudatus viitab tavaliselt täpsusele, uuele võrdlusele (nt naabrid vs ilma) või vizuaalsele tagasisidele.'
    );
  }
  if (lower.some((p) => p.includes('server.js') || p.includes('netlify/functions'))) {
    parts.push('Serveri või Netlify funktsiooni muudatus toetab andmete pärimist, salvestamist või API ühilduvust kliendiga.');
  }
  if (lower.some((p) => p.includes('buildingsnearby') || p.includes('building'))) {
    parts.push('Hoone-/naabrite API või WFS-iga seotud failid mõjutavad varjutuse või kõrguse arvutust ja kaardi usaldusväärsust.');
  }
  if (lower.some((p) => p.includes('casestudy') || p.includes('changelog'))) {
    parts.push('Case study või changelog muudatus dokumenteerib toote otsuste ajajoont ja ei muuda otseselt lõppkasutaja analüüsi mootorit.');
  }
  if (lower.some((p) => p.endsWith('.css') || p.includes('.html'))) {
    parts.push('HTML/CSS muudatused on enamasti loetavuse, responsiivsuse või visuaalse järjepidevuse suunatud kohandus.');
  }

  if (!parts.length) {
    parts.push(
      'Muudetud failid kuuluvad projekti konteksti; täpne „miks“ sõltub funktsionaalsest eesmärgist — vaata diffi või küsi tiimilt, kui oletus jääb ebamääraseks.'
    );
  }

  parts.push(
    'See tekst genereeriti automaatselt muudetud failiteede põhjal (git-ingest); kui see on vale, märgi commitis või keskkonnamuutujas oma põhjus.'
  );

  return parts.join(' ');
}

/**
 * @param {string | undefined} envReason CASSTUDY_REASON
 * @param {string} commitMessage git log -1 body
 */
export function extractUserReason(envReason, commitMessage) {
  const fromEnv = envReason && String(envReason).trim();
  if (fromEnv) return { text: fromEnv, source: 'env' };

  const msg = commitMessage || '';
  const patterns = [
    /^Case study:\s*(.+)$/im,
    /^Põhjus:\s*(.+)$/im,
    /^Why:\s*(.+)$/im,
    /^Reason:\s*(.+)$/im,
  ];
  for (const re of patterns) {
    const m = msg.match(re);
    if (m && m[1].trim()) return { text: m[1].trim(), source: 'commit' };
  }
  return null;
}

/** @param {object} entry */
export function heuristicGuess(entry) {
  const blob = `${entry.title} ${entry.what} ${(entry.files || []).join(' ')}`.toLowerCase();
  if (/sun2|hero|avaleht|landing|pealkiri/.test(blob)) {
    return 'Tõenäoliselt avalehe kasutajakogemuse, copy või brändijärjepidevuse häälestus (sun2).';
  }
  if (/graph|graafik|diagramm|svg|joonis|ring|profiil/.test(blob)) {
    return 'Tõenäoliselt andmete lugemise, võrdluse või vizuaalse selguse parandus.';
  }
  if (/neighbor|naab|wfs|height|kõrgus|korgus|building/.test(blob)) {
    return 'Tõenäoliselt andmete täpsus, varjutus või kaardi usaldusväärsus.';
  }
  if (/api|netlify|server|function|endpoint/.test(blob)) {
    return 'Tõenäoliselt juurdepääs andmetele või deploy / serveripoolne tugi.';
  }
  if (/casestudy|changelog|sync|dokument/.test(blob)) {
    return 'Dokumentatsiooni või sünkroonimise töövoo hooldus.';
  }
  return null;
}

/**
 * @param {object} entry
 * @param {(files: string[]) => string} [thoughtFn]
 */
export function resolveReasoningParts(entry, thoughtFn = buildAutoThoughtProcess) {
  if (entry.reasoningUser && String(entry.reasoningUser).trim()) {
    return { type: 'user', text: String(entry.reasoningUser).trim() };
  }
  if (entry.aiReasoning && String(entry.aiReasoning).trim()) {
    return {
      type: entry.source === 'git-auto' ? 'auto' : 'ai',
      text: String(entry.aiReasoning).trim(),
    };
  }
  const files = Array.isArray(entry.files) ? entry.files : [];
  if (files.length) {
    const thought = thoughtFn(files);
    if (thought) return { type: 'auto', text: thought };
  }
  const h = heuristicGuess(entry);
  if (h) return { type: 'auto', text: h };
  return {
    type: 'auto',
    text: 'Põhjendust ei leitud; lisa järgmine kord commiti sõnumisse rida „Case study: …“ või käivita CASSTUDY_REASON=„…“ npm run casestudy.',
  };
}
