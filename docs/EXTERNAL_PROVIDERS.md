# External medicine data providers (PROMPT 14 + France BDPM)

Research date: 2026-12-22, from the official documentation linked below.
One live smoke query per provider (`ibuprofen`) was run the same day; all
three US providers answered HTTP 200 (RxNorm drug concepts incl. Advil/
Motrin SBDs; openFDA label results, total 1192 for the generic-name query;
DailyMed SPL list, 1521 total elements). The French BDPM files were
downloaded and indexed the same day (see France section). Tests never use
the live network.

## ⚠️ Country reality first

**France (BDPM) is the first provider**: French-market spécialités with
French terminology (paracétamol, CIP13 barcodes), searched locally from a
bundled index. The three US providers describe the **United States
market** with US terminology (paracetamol = **acetaminophen** in the US).
Neither French nor US results are **Moroccan product information**; all
are always shown as _Unverified_ with their country label. **Moroccan
coverage cannot be automated yet** (see AMMPS below). Nothing here is
dosage advice.

## Providers

| Provider             | Docs                                                                                                                                             | Base / endpoints used                                                                                                                           | Auth                                                                                           | Limits / licence                                                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| France — BDPM (ANSM) | https://base-donnees-publique.medicaments.gouv.fr/telechargement                                                                                 | **No API — official downloadable files**, indexed locally into `public/data/bdpm-fr.json` by `scripts/build-bdpm-index.mjs`; searched on-device | None                                                                                           | Libre et gratuit, **Licence Ouverte**; source + update date attribution required; monthly updates. See France section below                                                                                                                         |
| RxNorm / RxNav (NLM) | https://lhncbc.nlm.nih.gov/RxNav/APIs/ · https://lhncbc.nlm.nih.gov/RxNav/APIs/RxNormAPIs.html                                                   | `https://rxnav.nlm.nih.gov/REST` — `GET /drugs.json?name=`, `/rxcui/{rxcui}/properties.json`, `/rxcui/{rxcui}/related.json?tty=IN`              | None for these functions (proprietary/UMLS functions avoided; optional UMLS key raises limits) | Terms of Service may limit requests/sec; caching recommended; monthly updates                                                                                                                                                                       |
| openFDA (U.S. FDA)   | https://open.fda.gov/apis/drug/label/ · https://open.fda.gov/apis/drug/label/how-to-use-the-endpoint/ · https://open.fda.gov/apis/authentication | `https://api.fda.gov/drug/label.json?search=…&limit=10` on harmonized `openfda.*` fields                                                        | Optional free key (`VITE_OPENFDA_API_KEY`, sent as `api_key` before `search`)                  | No key: 240/min + 1000/day per IP. With key: 240/min + 120000/day. Weekly updates, SPL since 2009. **404 + error body = no matches** (handled as empty)                                                                                             |
| DailyMed (NLM)       | https://dailymed.nlm.nih.gov/dailymed/app-support-web-services.cfm · https://dailymed.nlm.nih.gov/dailymed/webservices-help/v2/spls_api.cfm      | `https://dailymed.nlm.nih.gov/dailymed/services/v2` — `GET /spls.json?drug_name=&name_type=both\|generic&pagesize=10`, `/spls/{SETID}.json`     | None documented                                                                                | No published rate limit found — be polite: small pagesize + cache. Current US SPL labels                                                                                                                                                            |
| Morocco — AMMPS      | https://ammps.gov.ma/recherche-medicaments · https://www.sante.gov.ma/Pages/ADM_Centrale/DMP.aspx                                                | **None — no documented public API or licence found**                                                                                            | —                                                                                              | Official registered-medicines web database (~9,954 medicines, updated 05/12/2026 per search results: dosage, active substance, price, status). ANAM reimbursement lists exist as documents, not an API. **No scraping, no undocumented endpoints.** |

### France — BDPM (bundled local index)

The Base de données publique des médicaments (ANSM / HAS / UNCAM)
publishes its data as downloadable files — _libre et gratuit_ under the
**Licence Ouverte**, updated monthly, with mandatory attribution of the
source and the update date — but no search API. So the app ships a
compact index built from the official files and searches it locally:

- Build/refresh: `node scripts/build-bdpm-index.mjs` downloads the three
  files from
  `https://base-donnees-publique.medicaments.gouv.fr/download/file/<FILE>`
  and reads each file's update date from the official download page
  (`--input-dir DIR` reads local copies instead, with explicit
  `--specialites-date` / `--presentations-date` / `--compositions-date`).
  Re-run monthly (or when BDPM updates) and commit the regenerated
  `public/data/bdpm-fr.json`.
- Files used (tab-separated, no header): `CIS_bdpm.txt` spécialités
  (Windows-1252), `CIS_CIP_bdpm.txt` présentations (UTF-8),
  `CIS_COMPO_bdpm.txt` compositions (Windows-1252). Decoding spécialités/
  compositions as UTF-8 corrupts accents (é → �) — the script decodes
  them as Windows-1252.
- Kept per medicine: CIS, dénomination (already contains strength +
  form), forme, voie(s), titulaire, active substances (nature `SA` only,
  with dosage text), présentations `[cip13, libellé, statut]`. Prices,
  reimbursement and AMM procedure/status are not kept. Tuple/dictionary
  encoding is documented in the script header and in `meta.encoding`.
- Current index (built 2026-12-22): spécialités/compositions dated
  30/11/2026, présentations 22/12/2026; 15,884 spécialités, 20,925
  présentations, 22,144 active-substance rows; 4,060,638 bytes raw,
  ~667 KB gzipped. Example for manual testing: CIP13 `3400935955838`
  (CIP7 `3595583`) = DOLIPRANE 1000 mg, comprimé, plaquette de 8.
- `FrenchBdpmProvider` (`src/services/providers/france.ts`) lazy-fetches
  the index on first use (shared cached promise, 20 s timeout, failures
  not cached), then answers accent-insensitive name/ingredient search and
  exact CIP13/CIP7 barcode lookup (`searchByBarcode`, also exposed via
  the aggregator's `searchExternalByBarcode`) entirely on-device.
  `getDetails` accepts CIS, CIP13 or CIP7. `sourceUrl` is the official
  download page — no per-medicine BDPM URL pattern is invented.
- Normalization: `countryContext: "France"`, provider name
  `BDPM (ANSM) — France`, `verificationStatus: "unverified"`, empty
  warnings/storage, `strength` unset (the dénomination contains it),
  `barcode` set only when a présentation matched, `retrievedAt` = index
  generation date. Details carry composition/présentations/source as
  `providerLabelSections`.
- ⚠️ Planned change: closure of the BDPM site and migration to ANSM Open
  Data on data.gouv.fr (Licence Ouverte) have been announced. When that
  lands, point the build script at the new official source; the index
  format and provider should not need to change. Until then, do not
  scrape the BDPM website beyond the official download files.

### Morocco / AMMPS stub

`MoroccanProvider` is `available: false`; its methods throw a typed
`unavailable` error. The UI shows it as a disabled provider with the
explanation and a link to the AMMPS search for a manual check. If AMMPS
publishes an official API/licence later, implement the same
`MedicineDataProvider` interface — nothing else needs to change.

## Attribution (required)

France / BDPM (Licence Ouverte — source **and** update date mandatory;
the provider builds this string from the index metadata, e.g.):

> Source : Base de données publique des médicaments (BDPM), https://base-donnees-publique.medicaments.gouv.fr/telechargement — données mises à jour le 30/11/2026 (spécialités/compositions) et le 22/12/2026 (présentations), réutilisées sous Licence Ouverte. Référence France uniquement : ce n'est pas une information sur un produit marocain, et cette mention ne confère aucun caractère officiel à la réutilisation.

United States / NLM:

> This product uses publicly available data from the U.S. National Library of Medicine (NLM), National Institutes of Health, Department of Health and Human Services; NLM is not responsible for the product and does not endorse or recommend this or any other product.

No NLM logo/branding is used. openFDA disclaimer shown in the UI: do not
rely on openFDA to make decisions regarding medical care; assume results
are unvalidated; labeling is neither altered nor verified by FDA and may
not be the labeling on currently distributed products. DailyMed is credited
as an NLM source.

## Architecture (`src/services/providers/`)

- `types.ts` — `MedicineDataProvider` (with optional `searchByBarcode`
  for providers whose data carries barcodes — currently BDPM CIP13/CIP7),
  normalized `MedicineSearchResult` / `MedicineDetails` extending the
  internal `Medicine` model with `provider`, `providerId`, `sourceUrl`,
  `retrievedAt`, `countryContext`. `verificationStatus` is **always
  `"unverified"`** for external records.
- `http.ts` — shared `fetchJson`: 8 s `AbortController` timeout, typed
  `ProviderError` (`network`/`timeout`/`http`/`rate_limit` with
  `Retry-After`/`parse`/`unavailable`/`not_found`), max 1 retry on
  transient network/5xx only, **never retry 429**, 10-minute in-memory
  TTL cache keyed `provider+method+query` (failures not cached, clearable
  in tests). Fetch/clock/sleep are injectable.
- `france.ts` — BDPM adapter over the bundled index (lazy shared-promise
  load, 20 s timeout, accent-insensitive local search, exact CIP13/CIP7
  lookup; fetch/index URL injectable for tests).
- `rxnorm.ts`, `openfda.ts`, `dailymed.ts`, `moroccan.ts` — adapters.
  Results capped at 10, deduped by provider+id. openFDA search terms are
  sanitized (quotes/backslashes stripped, phrase-quoted) against Lucene
  injection. DailyMed details extract title/labeler/published date
  defensively; the raw SPL document is never dumped.
- `aggregator.ts` — `defaultProviders()` order: France BDPM, RxNorm,
  openFDA, DailyMed, Morocco stub. Parallel `Promise.allSettled`, results
  **grouped per provider and never merged cross-provider**, per-provider
  status `{provider, ok, count, error?}` so one failure never hides
  another. `searchExternalByBarcode` does the same for barcode-capable
  providers only.

## Safety / normalization rules

- Normalized `warnings` / `storageInstructions` are **always empty** for
  external records. Provider text (openFDA warnings, boxed warning,
  contraindications, adverse reactions, storage & handling; BDPM
  composition/présentations/source) appears only in details as separate
  `providerLabelSections`, labelled with its country context and
  _unverified for your product_.
- `dosage_and_administration` and `directions_for_use` are **excluded
  entirely** — this app never gives dosage advice, and US label directions
  must not be mistaken for instructions for a Moroccan product. BDPM
  composition dosage text (e.g. "PARACÉTAMOL — 1000 mg / un comprimé") is
  composition data, shown as published, never as an instruction.
- Missing fields stay missing; nothing is inferred (no generated
  contraindications, no fake confidence, no strength parsed out of a
  BDPM dénomination).
- Empty state wording: not found in external references ≠ product does not
  exist or is unsafe; Moroccan products may not appear in French/US
  databases; check packaging / ask a pharmacist.

## Privacy & environment

France BDPM search is fully local: the static index is downloaded once
and queries/barcodes never leave the device. For the US providers, only
the search text the user types is sent — no account, scan, or health
data. `VITE_OPENFDA_API_KEY` is optional (placeholder in `.env.example`);
it is a public frontend value, not a secret, and the feature works
without it at lower limits.

## UI

External reference search panel (lazy-loaded) on `/medicines`, separate
from the labelled demo catalog: name/ingredient toggle, provider
checkboxes (France first; Morocco disabled + AMMPS link), loading
skeletons, empty and per-provider error/rate-limit states, result cards
with provider/country/Unverified badges, source link
(`rel="noopener noreferrer"`), retrieved date, expandable details with
country-context warning + attribution, privacy note, EN/FR/AR core
strings. Matching `not_found` links here prefilled via
`/medicines?external=…`. (Panel copy that still says "United States
references" must be generalized now that France is first.)
