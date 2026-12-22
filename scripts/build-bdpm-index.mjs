#!/usr/bin/env node
/**
 * Build the compact French BDPM index consumed by
 * `src/services/providers/france.ts` (FrenchBdpmProvider).
 *
 * Source (official, libre et gratuit, Licence Ouverte — attribution of the
 * source and of the update date is required):
 *   https://base-donnees-publique.medicaments.gouv.fr/telechargement
 * Files used (tab-separated, NO header row, updated monthly):
 *   CIS_bdpm.txt       spécialités   (12 cols, Windows-1252)
 *   CIS_CIP_bdpm.txt   présentations (13 cols, UTF-8)
 *   CIS_COMPO_bdpm.txt compositions  ( 8 cols, Windows-1252)
 * Download pattern: https://base-donnees-publique.medicaments.gouv.fr/download/file/<FILE>
 *
 * Usage:
 *   node scripts/build-bdpm-index.mjs
 *       Download the 3 files + read the per-file update dates from the
 *       official download page, then write public/data/bdpm-fr.json.
 *   node scripts/build-bdpm-index.mjs --input-dir /path/to/bdpm-txts
 *       Read CIS_bdpm.txt / CIS_CIP_bdpm.txt / CIS_COMPO_bdpm.txt from a
 *       local directory instead (env: BDPM_INPUT_DIR). Dates then come from
 *       --specialites-date / --presentations-date / --compositions-date
 *       (YYYY-MM-DD or DD/MM/YYYY; env BDPM_SPECIALITES_DATE etc.) because
 *       local files carry no trustworthy date of their own.
 *   --output <path>   (env BDPM_OUTPUT; default public/data/bdpm-fr.json)
 *
 * Output encoding (formatVersion 1, size-conscious tuples — the raw files
 * total ~10 MB, this index is ~4 MB raw / well under 1 MB gzipped):
 *   {
 *     meta: { source, sourceUrl, licence, generatedAt,
 *             dataDates: { specialites, presentations, compositions },
 *             counts: {...}, formatVersion, encoding },
 *     dict: { form: string[], route: string[], lab: string[],
 *             status: string[], substance: string[] },
 *     medicines: MedicineTuple[]
 *   }
 *   MedicineTuple =
 *     [cis, name, formIdx, routeIdx, labIdx, substances, presentations]
 *     substances:    [substanceIdx, dosageText][]   (SA rows only, deduped;
 *                     dosageText = "<dosage> / <référence dosage>")
 *     presentations: [cip13, label, statusIdx][]
 *                     status = "<statut présentation> — <état commercialisation>"
 *   Indexes are positions in the matching `dict` array. CIP7 is not stored:
 *   CIP13 is always "34009" + CIP7 + EAN-13 check digit in BDPM data
 *   (verified on all 20,930 presentations, 2026-12-22), so CIP7 =
 *   cip13.slice(5, 12). The decoder also accepts plain strings in place of
 *   dictionary indexes, which keeps hand-written test fixtures readable.
 *
 * Kept per medicine: CIS, dénomination (already contains strength + form),
 * forme, voie(s), titulaire (lab), active substances (nature "SA" only —
 * "FT" fractions thérapeutiques are dropped) with dosage text, and
 * presentations (CIP13, libellé, statut/état de commercialisation).
 * NOT kept: prices, reimbursement, AMM procedure/status, SMR/ASMR, etc.
 * Text is trimmed and internal whitespace collapsed (source labels contain
 * double spaces); wording is otherwise unaltered, per the licence terms.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const DOWNLOAD_PAGE = 'https://base-donnees-publique.medicaments.gouv.fr/telechargement';
const DOWNLOAD_BASE = 'https://base-donnees-publique.medicaments.gouv.fr/download/file';

const FILES = {
  specialites: { file: 'CIS_bdpm.txt', encoding: 'windows-1252', columns: 12 },
  presentations: { file: 'CIS_CIP_bdpm.txt', encoding: 'utf-8', columns: 13 },
  compositions: { file: 'CIS_COMPO_bdpm.txt', encoding: 'windows-1252', columns: 8 },
};

/** Labels as printed on the official download page, for date extraction. */
const PAGE_LABELS = {
  specialites: 'Fichier des spécialités',
  presentations: 'Fichier des présentations',
  compositions: 'Fichier des compositions',
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg.startsWith('--')) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new Error(`Missing value for ${arg}`);
      }
      args[arg.slice(2)] = value;
      i++;
    } else {
      throw new Error(`Unknown argument: ${arg} (see --help)`);
    }
  }
  return args;
}

/** Accept YYYY-MM-DD or DD/MM/YYYY; return ISO YYYY-MM-DD or null. */
function toIsoDate(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const fr = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (fr) return `${fr[3]}-${fr[2]}-${fr[1]}`;
  throw new Error(`Unrecognized date "${value}" (expected YYYY-MM-DD or DD/MM/YYYY)`);
}

function clean(value) {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

/** Split a tab-separated, header-less BDPM file; skip blank/malformed rows. */
function parseRows(text, expectedColumns, fileName) {
  const rows = [];
  let malformed = 0;
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (!line.trim()) continue;
    const cols = line.split('\t');
    if (cols.length !== expectedColumns) {
      malformed++;
      continue;
    }
    rows.push(cols);
  }
  if (malformed > 0) {
    console.warn(
      `[bdpm] ${fileName}: skipped ${malformed} row(s) without ${expectedColumns} columns`,
    );
  }
  if (rows.length === 0) throw new Error(`${fileName}: no usable rows`);
  return rows;
}

async function downloadBytes(url) {
  const response = await fetch(url, { headers: { Accept: '*/*' } });
  if (!response.ok) throw new Error(`GET ${url} -> HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Per-file update dates from the official download page, e.g.
 * "Fichier des spécialités (Date de mise à jour : 30/11/2026, 3100 Ko)".
 * Returns { specialites, presentations, compositions } as ISO dates/null.
 */
async function fetchPageDates() {
  const dates = { specialites: null, presentations: null, compositions: null };
  try {
    const html = new TextDecoder('utf-8').decode(await downloadBytes(DOWNLOAD_PAGE));
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const [key, label] of Object.entries(PAGE_LABELS)) {
      const match = text.match(
        new RegExp(
          `${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\(Date de mise à jour\\s*:\\s*(\\d{2}/\\d{2}/\\d{4})`,
        ),
      );
      dates[key] = match ? toIsoDate(match[1]) : null;
    }
  } catch (error) {
    console.warn(`[bdpm] could not read update dates from ${DOWNLOAD_PAGE}: ${error.message}`);
  }
  return dates;
}

async function loadInputs(inputDir) {
  const texts = {};
  for (const [key, spec] of Object.entries(FILES)) {
    const bytes = inputDir
      ? await readFile(join(inputDir, spec.file))
      : await downloadBytes(`${DOWNLOAD_BASE}/${spec.file}`);
    texts[key] = new TextDecoder(spec.encoding).decode(bytes);
    console.log(
      `[bdpm] ${spec.file}: ${bytes.byteLength.toLocaleString('en-US')} bytes (${spec.encoding})`,
    );
  }
  return texts;
}

function buildIndex(texts, dataDates) {
  const specialites = parseRows(
    texts.specialites,
    FILES.specialites.columns,
    FILES.specialites.file,
  );
  const presentations = parseRows(
    texts.presentations,
    FILES.presentations.columns,
    FILES.presentations.file,
  );
  const compositions = parseRows(
    texts.compositions,
    FILES.compositions.columns,
    FILES.compositions.file,
  );

  const dict = { form: [], route: [], lab: [], status: [], substance: [] };
  const dictIndex = Object.fromEntries(Object.keys(dict).map((k) => [k, new Map()]));
  const ix = (kind, value) => {
    const map = dictIndex[kind];
    let index = map.get(value);
    if (index === undefined) {
      index = dict[kind].length;
      dict[kind].push(value);
      map.set(value, index);
    }
    return index;
  };

  // CIS_bdpm.txt: 0 CIS, 1 dénomination, 2 forme, 3 voies, 4 statut AMM,
  // 5 procédure, 6 état commercialisation, 7 date AMM, 8/9 (BDM/EMA refs),
  // 10 titulaire, 11 surveillance renforcée.
  const byCis = new Map();
  for (const cols of specialites) {
    const cis = clean(cols[0]);
    if (!cis || byCis.has(cis)) continue;
    byCis.set(cis, {
      cis,
      name: clean(cols[1]),
      form: clean(cols[2]),
      route: clean(cols[3]),
      lab: clean(cols[10]),
      substances: [],
      seenSubstances: new Set(),
      presentations: [],
    });
  }

  // CIS_COMPO_bdpm.txt: 0 CIS, 1 élément pharmaceutique, 2 code substance,
  // 3 dénomination substance, 4 dosage, 5 référence dosage,
  // 6 nature (SA = substance active, FT = fraction thérapeutique), 7 liaison.
  let substanceRowsKept = 0;
  for (const cols of compositions) {
    if (clean(cols[6]) !== 'SA') continue;
    const medicine = byCis.get(clean(cols[0]));
    if (!medicine) continue;
    const substance = clean(cols[3]);
    if (!substance) continue;
    const dosage = clean(cols[4]);
    const reference = clean(cols[5]);
    const dosageText = dosage && reference ? `${dosage} / ${reference}` : dosage || reference;
    // Same substance+dosage can repeat per élément pharmaceutique: dedupe.
    const key = `${substance}\u0000${dosageText}`;
    if (medicine.seenSubstances.has(key)) continue;
    medicine.seenSubstances.add(key);
    medicine.substances.push([ix('substance', substance), dosageText]);
    substanceRowsKept++;
  }

  // CIS_CIP_bdpm.txt: 0 CIS, 1 CIP7, 2 libellé présentation,
  // 3 statut présentation, 4 état commercialisation, 5 date déclaration,
  // 6 CIP13, 7 agrément collectivités, 8 remboursement, 9/10/11 prix, 12 indic.
  let orphanPresentations = 0;
  let presentationsKept = 0;
  for (const cols of presentations) {
    const medicine = byCis.get(clean(cols[0]));
    const cip13 = clean(cols[6]);
    if (!medicine || !/^\d{13}$/.test(cip13)) {
      orphanPresentations++;
      continue;
    }
    const status = [clean(cols[3]), clean(cols[4])].filter(Boolean).join(' — ');
    medicine.presentations.push([cip13, clean(cols[2]), ix('status', status)]);
    presentationsKept++;
  }

  const medicines = [...byCis.values()].map((m) => [
    m.cis,
    m.name,
    ix('form', m.form),
    ix('route', m.route),
    ix('lab', m.lab),
    m.substances,
    m.presentations,
  ]);

  return {
    meta: {
      source:
        'Base de données publique des médicaments (BDPM) — ANSM / HAS / UNCAM, ministère chargé de la santé (France)',
      sourceUrl: DOWNLOAD_PAGE,
      licence: 'Licence Ouverte',
      generatedAt: new Date().toISOString(),
      dataDates,
      counts: {
        specialites: specialites.length,
        presentations: presentations.length,
        compositions: compositions.length,
        medicines: medicines.length,
        presentationsInIndex: presentationsKept,
        activeSubstanceRowsInIndex: substanceRowsKept,
        orphanPresentationsSkipped: orphanPresentations,
      },
      formatVersion: 1,
      encoding:
        'medicines: [cis, name, formIdx, routeIdx, labIdx, substances, presentations][]; ' +
        'substances: [substanceIdx, dosageText][] (SA only); ' +
        'presentations: [cip13, label, statusIdx][]; *Idx indexes into dict; CIP7 = cip13.slice(5, 12)',
    },
    dict,
    medicines,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      'Usage: node scripts/build-bdpm-index.mjs [--input-dir DIR] [--output PATH]\n' +
        '       [--specialites-date DATE] [--presentations-date DATE] [--compositions-date DATE]',
    );
    return;
  }
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const inputDir = args['input-dir'] ?? process.env.BDPM_INPUT_DIR ?? null;
  const output = resolve(
    repoRoot,
    args.output ?? process.env.BDPM_OUTPUT ?? 'public/data/bdpm-fr.json',
  );

  const explicitDates = {
    specialites: toIsoDate(args['specialites-date'] ?? process.env.BDPM_SPECIALITES_DATE),
    presentations: toIsoDate(args['presentations-date'] ?? process.env.BDPM_PRESENTATIONS_DATE),
    compositions: toIsoDate(args['compositions-date'] ?? process.env.BDPM_COMPOSITIONS_DATE),
  };
  // In download mode the official page states each file's update date.
  // In local mode, only explicit dates are trusted (files may be older).
  const pageDates = inputDir
    ? { specialites: null, presentations: null, compositions: null }
    : await fetchPageDates();
  const dataDates = {
    specialites: explicitDates.specialites ?? pageDates.specialites,
    presentations: explicitDates.presentations ?? pageDates.presentations,
    compositions: explicitDates.compositions ?? pageDates.compositions,
  };
  for (const [key, value] of Object.entries(dataDates)) {
    if (!value) {
      console.warn(
        `[bdpm] WARNING: no update date for ${key} — attribution requires it; ` +
          `pass --${key}-date (see ${DOWNLOAD_PAGE})`,
      );
    }
  }

  const texts = await loadInputs(inputDir ? resolve(inputDir) : null);
  const index = buildIndex(texts, dataDates);
  const json = `${JSON.stringify(index)}\n`;
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, json, 'utf8');

  const rawBytes = Buffer.byteLength(json, 'utf8');
  const gzipBytes = gzipSync(json, { level: 9 }).byteLength;
  console.log(`[bdpm] data dates: ${JSON.stringify(dataDates)}`);
  console.log(`[bdpm] counts: ${JSON.stringify(index.meta.counts)}`);
  console.log(
    `[bdpm] wrote ${output}: ${rawBytes.toLocaleString('en-US')} bytes raw, ` +
      `${gzipBytes.toLocaleString('en-US')} bytes gzip (level 9)`,
  );
}

main().catch((error) => {
  console.error(`[bdpm] FAILED: ${error.message}`);
  process.exitCode = 1;
});
