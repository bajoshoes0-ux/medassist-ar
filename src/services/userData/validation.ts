/**
 * Input validation for personal data (PROMPT 12). Length caps mirror the
 * CHECK constraints in supabase/migrations/0001_initial_schema.sql so the
 * local and Supabase implementations accept exactly the same data.
 * Validation never invents or "fixes" medical content — it only trims
 * whitespace and rejects empty/oversized/non-enum values.
 */
import type { NewScanHistoryEntry, ReminderInput, RepeatRule, ScanType } from './types';
import type { MedicineMatchStatus } from '../matching/types';

export const LIMITS = {
  medicineKey: 200,
  medicineLabel: 200,
  title: 120,
  notes: 500,
  barcodeValue: 64,
} as const;

export class UserDataValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserDataValidationError';
  }
}

function cleanText(value: string, field: string, max: number, required: boolean): string {
  const cleaned = value.trim().replace(/\s+/g, ' ');
  if (required && !cleaned) throw new UserDataValidationError(`${field} is required.`);
  if (cleaned.length > max) {
    throw new UserDataValidationError(`${field} must be ${max} characters or fewer.`);
  }
  return cleaned;
}

export function validateMedicineKey(value: string): string {
  return cleanText(value, 'Medicine', LIMITS.medicineKey, true);
}

export function validateFavorite(medicineKey: string, medicineLabel: string) {
  return {
    medicineKey: validateMedicineKey(medicineKey),
    medicineLabel: cleanText(medicineLabel, 'Medicine name', LIMITS.medicineLabel, true),
  };
}

const SCAN_TYPES: ScanType[] = ['barcode', 'ocr', 'manual'];
const MATCH_STATUSES: MedicineMatchStatus[] = [
  'matched',
  'multiple_matches',
  'uncertain',
  'not_found',
];

export function validateScanEntry(entry: NewScanHistoryEntry) {
  if (!SCAN_TYPES.includes(entry.scanType)) {
    throw new UserDataValidationError('Unknown scan type.');
  }
  if (!MATCH_STATUSES.includes(entry.matchedStatus)) {
    throw new UserDataValidationError('Unknown match status.');
  }
  return {
    medicineKey: entry.medicineKey ? validateMedicineKey(entry.medicineKey) : null,
    medicineLabel: entry.medicineLabel
      ? cleanText(entry.medicineLabel, 'Medicine name', LIMITS.medicineLabel, false) || null
      : null,
    scanType: entry.scanType,
    barcodeValue: entry.barcodeValue
      ? cleanText(entry.barcodeValue, 'Barcode', LIMITS.barcodeValue, false) || null
      : null,
    matchedStatus: entry.matchedStatus,
  };
}

function validateNotes(value: string | undefined): string {
  const cleaned = (value ?? '').trim();
  if (cleaned.length > LIMITS.notes) {
    throw new UserDataValidationError(`Notes must be ${LIMITS.notes} characters or fewer.`);
  }
  return cleaned;
}

const REPEAT_RULES: RepeatRule[] = ['none', 'daily', 'weekly'];

export interface ValidatedReminder {
  medicineKey: string | null;
  medicineLabel: string;
  title: string;
  notes: string;
  remindAt: string;
  repeatRule: RepeatRule;
  enabled: boolean;
}

/**
 * Validate a user-entered reminder. The moment must be a real date; it
 * may be in the past only when editing an existing reminder is not
 * involved — callers pass `allowPast` for edits so an old reminder can
 * still be renamed/disabled. No dosage is accepted or derived.
 */
export function validateReminder(
  input: ReminderInput,
  options: { allowPast?: boolean; now?: Date } = {},
): ValidatedReminder {
  if (!REPEAT_RULES.includes(input.repeatRule)) {
    throw new UserDataValidationError('Repeat must be none, daily or weekly.');
  }
  const remindAtDate = new Date(input.remindAt);
  if (!input.remindAt || Number.isNaN(remindAtDate.getTime())) {
    throw new UserDataValidationError('Choose a valid date and time for the reminder.');
  }
  const now = options.now ?? new Date();
  if (!options.allowPast && remindAtDate.getTime() <= now.getTime()) {
    throw new UserDataValidationError('Choose a reminder time in the future.');
  }
  return {
    medicineKey: input.medicineKey ? validateMedicineKey(input.medicineKey) : null,
    medicineLabel: cleanText(input.medicineLabel, 'Medicine name', LIMITS.medicineLabel, true),
    title: cleanText(input.title, 'Reminder title', LIMITS.title, true),
    notes: validateNotes(input.notes),
    remindAt: remindAtDate.toISOString(),
    repeatRule: input.repeatRule,
    enabled: input.enabled ?? true,
  };
}

/** Upcoming-first ordering: enabled future reminders first, then the rest by time. */
export function sortReminders(
  reminders: { remindAt: string; enabled: boolean }[],
): typeof reminders {
  return [...reminders].sort((a, b) => {
    if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
    return new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime();
  });
}
