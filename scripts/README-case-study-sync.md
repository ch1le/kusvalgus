# Case study — täielikult automaatne logi

## Üks käsk

```bash
npm run casestudy
```

See käivitab:

1. **`casestudy-ingest-git.mjs`** — vaatab git-muudatusi ja **lisab** uue rea `data/casestudy-changelog.json` faili.
2. **`sync-casestudy.mjs`** — kirjutab `public/casestudy.html` sisse logi ja puude blokid.

**Sa ei pea JSON-i käsitsi redigeerima.**

## Kuidas git valib failid?

Vaikimisi:

1. Kui on **staged** (`git add`) muudatusi → need.
2. Muidu **staging’uta** tööpuu diff (`git diff`).

Lipud:

| Lipud | Mõju |
|--------|------|
| `--staged` | ainult `git diff --cached` |
| `--working` | ainult `git diff` (unstaged) |
| `--last-commit` | viimase commiti faililoend (`git show`) |

Näide:

```bash
node scripts/casestudy-ingest-git.mjs --last-commit
npm run casestudy:sync
```

## Sinu põhjus (kui tahad)

**Variant A — commiti sõnum:**

```
Parandasin hero kontrasti

Case study: Oranž taust ei tohi pesta valget teksti; tõstsin laigu opacity’t.
```

Toetatud read (üks esimestest leitud): `Case study:`, `Põhjus:`, `Why:`, `Reason:`

**Variant B — keskkond:**

```bash
set CASSTUDY_REASON=Parandasin naabrite kõrguse parserit
npm run casestudy
```

(PowerShell: `$env:CASSTUDY_REASON="..."; npm run casestudy`)

Kui põhjus **puudub**, täidab ingest välja **`aiReasoning`** automaatse **mõttekäiguga** (failiteed: sun2, sun.js, server, jne).

## Duplikaadid

Sama diff (sisu räsi + režiim + `HEAD`) ei logita kaks korda (`ingestFingerprint`).

## Muud käsud

- `npm run casestudy:ingest` — ainult JSON-i täiendus
- `npm run casestudy:sync` — ainult HTML (ilma uue git-kirjeta)

## `whyArticle`

Git-kirjed saavad `whyArticle: true` ainult kui keskkonnas on `CASSTUDY_WHY_ARTICLE=1` (harva vaja).

## SVG puud

Suured joonised `casestudy.html`-is on endiselt **käsitsi**; automaatne osa lisab **tekstilised** seosed logist.
