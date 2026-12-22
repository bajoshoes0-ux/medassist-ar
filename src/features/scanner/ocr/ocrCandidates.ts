/**
 * Transparent candidate-field heuristics over OCR text (PROMPT 07).
 *
 * Pure and testable. Rules only propose text that is actually present in
 * the OCR output — a field with no evidence stays empty ("Not detected"
 * in the UI) and is never inferred. Strength is reported as text found
 * on the packaging, never as a dosage instruction.
 */
import { EMPTY_OCR_CANDIDATES, type OcrCandidates } from './ocrTypes';

/** Number + unit, e.g. "500 mg", "10 ml", "2 %", "5 mg/ml", "1000 IU". */
const STRENGTH_PATTERN =
  /\b\d+(?:[.,]\d+)?\s?(?:(?:mg|mcg|µg|ug|g|ml|l|iu|ui)\b|%)(?:\s?\/\s?(?:\d+(?:[.,]\d+)?\s?)?(?:ml|g|l)\b)?/gi;

const MANUFACTURER_LABEL =
  /^(?:manufacturer|manufactured by|fabricant|fabriqué par|laboratoire|الشركة المصنعة)\s*[:\-–]?\s*(.+)$/i;
const MANUFACTURER_HINT =
  /\b(?:laboratories|laboratoires|laboratoire|pharma(?:ceuticals)?|generics|healthcare|health|labs?|inc\.?|ltd\.?|gmbh|s\.a\.r\.l\.?|s\.a\.|industrie|biotech)\b/i;

const INGREDIENT_LABEL =
  /^(?:active ingredients?|active substances?|composition|substances? actives?|principes? actifs?|contains?|contient|المادة الفعالة)\s*[:\-–]?\s*(.*)$/i;

/** Lines that are clearly not a product name (labels, boilerplate). */
const NON_NAME_LINE =
  /^(?:active ingredients?|composition|substances? actives?|principes? actifs?|manufacturer|fabricant|laboratoire|contains?|contient|tablets?|comprimés?|capsules?|gélules?|syrup|sirop|cream|crème|gel|drops|gouttes|keep out|tenir hors|read the|li(?:re|sez)|expiry|exp\.?|lot|batch|barcode|www\.|http)/i;

function cleanLine(line: string): string {
  return line.replace(/\s+/g, ' ').trim();
}

function splitIngredients(value: string): string[] {
  return value
    .split(/[,;•·]/)
    .map((part) => cleanLine(part).replace(/\.$/, ''))
    .filter((part) => part.length >= 2);
}

/** Extract candidate fields from raw or corrected OCR text. */
export function extractOcrCandidates(text: string): OcrCandidates {
  const lines = text
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => line.length > 0);
  if (lines.length === 0) return { ...EMPTY_OCR_CANDIDATES, activeIngredients: [] };

  const used = new Set<number>();

  // Strength: every distinct strength-like token actually present.
  const strengths: string[] = [];
  for (const match of text.matchAll(STRENGTH_PATTERN)) {
    const value = cleanLine(match[0]).replace(/(\d)\s*%/g, '$1 %');
    const key = value.toLowerCase().replace(/\s+/g, '');
    if (!strengths.some((s) => s.toLowerCase().replace(/\s+/g, '') === key)) strengths.push(value);
  }

  // Manufacturer: explicit label first, else a line with a company hint.
  let manufacturer = '';
  lines.forEach((line, index) => {
    if (manufacturer) return;
    const labelled = line.match(MANUFACTURER_LABEL);
    if (labelled?.[1]) {
      manufacturer = cleanLine(labelled[1]);
      used.add(index);
    }
  });
  if (!manufacturer) {
    lines.forEach((line, index) => {
      if (manufacturer || used.has(index)) return;
      if (MANUFACTURER_HINT.test(line) && line.length <= 80) {
        manufacturer = line;
        used.add(index);
      }
    });
  }

  // Active ingredients: only from an explicit label line (value after the
  // label, or the following line when the label stands alone).
  let activeIngredients: string[] = [];
  lines.forEach((line, index) => {
    if (activeIngredients.length > 0) return;
    const labelled = line.match(INGREDIENT_LABEL);
    if (!labelled) return;
    used.add(index);
    const inline = cleanLine(labelled[1] ?? '');
    if (inline) {
      activeIngredients = splitIngredients(inline);
    } else if (lines[index + 1]) {
      activeIngredients = splitIngredients(lines[index + 1]);
      used.add(index + 1);
    }
  });

  // Product name: first plausible line — mostly letters, not a label,
  // not the manufacturer, with any trailing strength stripped. A single
  // word is a valid proposal.
  let productName = '';
  lines.forEach((line, index) => {
    if (productName || used.has(index)) return;
    if (NON_NAME_LINE.test(line)) return;
    const withoutStrength = cleanLine(line.replace(STRENGTH_PATTERN, ' ')).replace(
      /[\s\-–—,;:]+$/,
      '',
    );
    const letters = (withoutStrength.match(/\p{L}/gu) ?? []).length;
    if (letters >= 3 && letters / Math.max(withoutStrength.length, 1) >= 0.5) {
      productName = withoutStrength.slice(0, 80);
      used.add(index);
    }
  });

  const otherText = lines.filter((_, index) => !used.has(index)).join('\n');

  return {
    productName,
    manufacturer,
    activeIngredients,
    strength: strengths.join(', '),
    otherText,
  };
}
