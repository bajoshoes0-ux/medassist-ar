# External medicine data providers (PROMPT 14)

Research date: 2026-12-22, from the official documentation linked below.
One live smoke query per provider (`ibuprofen`) was run the same day; all
three US providers answered HTTP 200 (RxNorm drug concepts incl. Advil/
Motrin SBDs; openFDA label results, total 1192 for the generic-name query;
DailyMed SPL list, 1521 total elements). Tests never use the live network.

## ⚠️ Country reality first

The three automated providers describe the **United States market** with US
terminology (paracetamol = **acetaminophen** in the US). Their results are
**not Moroccan product information** and are always shown as _Unverified_
with a "United States reference" label. **Moroccan coverage cannot be
automated yet** (see AMMPS below). Nothing here is dosage advice.

## Providers

| Provider             | Docs                                                                                                                                             | Base / endpoints used                                                                                                                       | Auth                                                                                           | Limits / licence                                                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RxNorm / RxNav (NLM) | https://lhncbc.nlm.nih.gov/RxNav/APIs/ · https://lhncbc.nlm.nih.gov/RxNav/APIs/RxNormAPIs.html                                                   | `https://rxnav.nlm.nih.gov/REST` — `GET /drugs.json?name=`, `/rxcui/{rxcui}/properties.json`, `/rxcui/{rxcui}/related.json?tty=IN`          | None for these functions (proprietary/UMLS functions avoided; optional UMLS key raises limits) | Terms of Service may limit requests/sec; caching recommended; monthly updates                                                                                                                                                                       |
| openFDA (U.S. FDA)   | https://open.fda.gov/apis/drug/label/ · https://open.fda.gov/apis/drug/label/how-to-use-the-endpoint/ · https://open.fda.gov/apis/authentication | `https://api.fda.gov/drug/label.json?search=…&limit=10` on harmonized `openfda.*` fields                                                    | Optional free key (`VITE_OPENFDA_API_KEY`, sent as `api_key` before `search`)                  | No key: 240/min + 1000/day per IP. With key: 240/min + 120000/day. Weekly updates, SPL since 2009. **404 + error body = no matches** (handled as empty)                                                                                             |
| DailyMed (NLM)       | https://dailymed.nlm.nih.gov/dailymed/app-support-web-services.cfm · https://dailymed.nlm.nih.gov/dailymed/webservices-help/v2/spls_api.cfm      | `https://dailymed.nlm.nih.gov/dailymed/services/v2` — `GET /spls.json?drug_name=&name_type=both\|generic&pagesize=10`, `/spls/{SETID}.json` | None documented                                                                                | No published rate limit found — be polite: small pagesize + cache. Current US SPL labels                                                                                                                                                            |
| Morocco — AMMPS      | https://ammps.gov.ma/recherche-medicaments · https://www.sante.gov.ma/Pages/ADM_Centrale/DMP.aspx                                                | **None — no documented public API or licence found**                                                                                        | —                                                                                              | Official registered-medicines web database (~9,954 medicines, updated 05/12/2026 per search results: dosage, active substance, price, status). ANAM reimbursement lists exist as documents, not an API. **No scraping, no undocumented endpoints.** |

### Morocco / AMMPS stub

`MoroccanProvider` is `available: false`; its methods throw a typed
`unavailable` error. The UI shows it as a disabled provider with the
explanation and a link to the AMMPS search for a manual check. If AMMPS
publishes an official API/licence later, implement the same
`MedicineDataProvider` interface — nothing else needs to change.

## Attribution (required)

> This product uses publicly available data from the U.S. National Library of Medicine (NLM), National Institutes of Health, Department of Health and Human Services; NLM is not responsible for the product and does not endorse or recommend this or any other product.

No NLM logo/branding is used. openFDA disclaimer shown in the UI: do not
rely on openFDA to make decisions regarding medical care; assume results
are unvalidated; labeling is neither altered nor verified by FDA and may
not be the labeling on currently distributed products. DailyMed is credited
as an NLM source.

## Architecture (`src/services/providers/`)

- `types.ts` — `MedicineDataProvider`, normalized `MedicineSearchResult` /
  `MedicineDetails` extending the internal `Medicine` model with
  `provider`, `providerId`, `sourceUrl`, `retrievedAt`, `countryContext`.
  `verificationStatus` is **always `"unverified"`** for external records.
- `http.ts` — shared `fetchJson`: 8 s `AbortController` timeout, typed
  `ProviderError` (`network`/`timeout`/`http`/`rate_limit` with
  `Retry-After`/`parse`/`unavailable`), max 1 retry on transient
  network/5xx only, **never retry 429**, 10-minute in-memory TTL cache
  keyed `provider+method+query` (failures not cached, clearable in tests).
  Fetch/clock/sleep are injectable.
- `rxnorm.ts`, `openfda.ts`, `dailymed.ts`, `moroccan.ts` — adapters.
  Results capped at 10, deduped by provider+id. openFDA search terms are
  sanitized (quotes/backslashes stripped, phrase-quoted) against Lucene
  injection. DailyMed details extract title/labeler/published date
  defensively; the raw SPL document is never dumped.
- `aggregator.ts` — parallel `Promise.allSettled`, results **grouped per
  provider and never merged cross-provider**, per-provider status
  `{provider, ok, count, error?}` so one failure never hides another.

## Safety / normalization rules

- Normalized `warnings` / `storageInstructions` are **always empty** for
  external records. Provider label text (openFDA warnings, boxed warning,
  contraindications, adverse reactions, storage & handling) appears only
  in details as separate `providerLabelSections`, labelled _"Provider
  label text (United States — unverified for your product)"_.
- `dosage_and_administration` and `directions_for_use` are **excluded
  entirely** — this app never gives dosage advice, and US label directions
  must not be mistaken for instructions for a Moroccan product.
- Missing fields stay missing; nothing is inferred (no generated
  contraindications, no fake confidence).
- Empty state wording: not found in external references ≠ product does not
  exist or is unsafe; Moroccan products may not appear in US databases;
  check packaging / ask a pharmacist.

## Privacy & environment

Only the search text the user types is sent to the selected providers —
no account, scan, or health data. `VITE_OPENFDA_API_KEY` is optional
(placeholder in `.env.example`); it is a public frontend value, not a
secret, and the feature works without it at lower limits.

## UI

External reference search panel (lazy-loaded) on `/medicines`, separate
from the labelled demo catalog: name/ingredient toggle, provider
checkboxes (Morocco disabled + AMMPS link), loading skeletons, empty and
per-provider error/rate-limit states, result cards with provider/US/
Unverified badges, source link (`rel="noopener noreferrer"`), retrieved
date, expandable details with US-context warning + attribution, privacy
note, EN/FR/AR core strings. Matching `not_found` links here prefilled
via `/medicines?external=…`.
