/**
 * Personal user-data domain (PROMPT 12): favorites, scan history and
 * reminders, behind one `UserDataService` interface with two
 * implementations — Supabase (private rows protected by RLS) and
 * localStorage (local/demo mode, this device only).
 *
 * Safety / privacy rules encoded here:
 * - Reminders are entered by the user from their own prescription or
 *   leaflet. There is deliberately NO dosage field anywhere: the app
 *   never calculates, recommends or stores a dose.
 * - Scan history is minimal metadata only (type, barcode value, match
 *   status, timestamp). Raw OCR text, packaging photos and prescription
 *   documents are never stored.
 * - Favorites reference a catalog record by key; demo records keep
 *   their fictitious `demo-…` key so they are never confused with real
 *   public reference rows.
 */
import type { MedicineMatchStatus } from '../matching/types';

export type DataMode = 'supabase' | 'local';

export type ScanType = 'barcode' | 'ocr' | 'manual';

export type RepeatRule = 'none' | 'daily' | 'weekly';

export interface FavoriteMedicine {
  /** Catalog key: demo id (e.g. `demo-paracetamol-tablets`) or public medicine uuid. */
  medicineKey: string;
  /** Display label captured when saved, so the list renders offline. */
  medicineLabel: string;
  createdAt: string;
}

export interface ScanHistoryEntry {
  id: string;
  /** Catalog key when a candidate was confirmed, else null. */
  medicineKey: string | null;
  medicineLabel: string | null;
  scanType: ScanType;
  barcodeValue: string | null;
  matchedStatus: MedicineMatchStatus;
  createdAt: string;
}

export interface NewScanHistoryEntry {
  medicineKey?: string | null;
  medicineLabel?: string | null;
  scanType: ScanType;
  barcodeValue?: string | null;
  matchedStatus: MedicineMatchStatus;
}

export interface Reminder {
  id: string;
  /** Catalog key when picked from the catalog, else null (free label). */
  medicineKey: string | null;
  medicineLabel: string;
  title: string;
  notes: string;
  /** ISO timestamp of the (next) reminder moment, entered by the user. */
  remindAt: string;
  repeatRule: RepeatRule;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderInput {
  medicineKey?: string | null;
  medicineLabel: string;
  title: string;
  notes?: string;
  remindAt: string;
  repeatRule: RepeatRule;
  enabled?: boolean;
}

export interface UserDataStats {
  totalScans: number;
  savedMedicines: number;
  activeReminders: number;
}

/**
 * Personal data operations. Implementations must only ever touch the
 * current user's rows (Supabase: enforced again by RLS; local: this
 * device's storage). All inputs are validated before storage.
 */
export interface UserDataService {
  readonly mode: DataMode;
  listFavorites(): Promise<FavoriteMedicine[]>;
  addFavorite(medicineKey: string, medicineLabel: string): Promise<FavoriteMedicine>;
  removeFavorite(medicineKey: string): Promise<void>;
  listScanHistory(limit?: number): Promise<ScanHistoryEntry[]>;
  recordScan(entry: NewScanHistoryEntry): Promise<ScanHistoryEntry>;
  deleteScan(id: string): Promise<void>;
  clearScanHistory(): Promise<void>;
  listReminders(): Promise<Reminder[]>;
  createReminder(input: ReminderInput): Promise<Reminder>;
  updateReminder(id: string, input: ReminderInput): Promise<Reminder>;
  setReminderEnabled(id: string, enabled: boolean): Promise<Reminder>;
  deleteReminder(id: string): Promise<void>;
  getStats(): Promise<UserDataStats>;
}
