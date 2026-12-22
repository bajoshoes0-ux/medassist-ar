/**
 * Supabase implementation of UserDataService (PROMPT 12).
 *
 * Every query is scoped to the signed-in user's id AND protected again
 * by Row Level Security (`auth.uid() = user_id`, see
 * supabase/migrations/0001_initial_schema.sql) — the client filter is
 * convenience, RLS is the enforcement. Only the public anon key is used
 * (see src/lib/supabaseClient.ts); the service-role key never appears
 * in frontend code.
 *
 * Catalog keys: a uuid key references the public `medicines` table via
 * `medicine_id`; a fictitious demo key (`demo-…`) is stored in
 * `demo_medicine_key` with `medicine_id` null, so demo favorites/scans
 * can never masquerade as real reference records.
 *
 * Live behaviour is unverifiable until the user provides their own
 * Supabase project; this implementation is covered by mocked-client
 * tests asserting the exact query shapes.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type {
  FavoriteMedicine,
  NewScanHistoryEntry,
  Reminder,
  ReminderInput,
  ScanHistoryEntry,
  UserDataService,
  UserDataStats,
} from './types';
import { sortReminders, validateFavorite, validateReminder, validateScanEntry } from './validation';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/** Split a catalog key into the FK / demo-key column pair. */
export function medicineKeyColumns(medicineKey: string | null): {
  medicine_id: string | null;
  demo_medicine_key: string | null;
} {
  if (!medicineKey) return { medicine_id: null, demo_medicine_key: null };
  return isUuid(medicineKey)
    ? { medicine_id: medicineKey, demo_medicine_key: null }
    : { medicine_id: null, demo_medicine_key: medicineKey };
}

function keyFromColumns(row: {
  medicine_id: string | null;
  demo_medicine_key: string | null;
}): string | null {
  return row.medicine_id ?? row.demo_medicine_key ?? null;
}

interface FavoriteRow {
  medicine_id: string | null;
  demo_medicine_key: string | null;
  medicine_label: string;
  created_at: string;
}

interface ScanRow {
  id: string;
  medicine_id: string | null;
  demo_medicine_key: string | null;
  medicine_label: string | null;
  scan_type: ScanHistoryEntry['scanType'];
  barcode_value: string | null;
  matched_status: ScanHistoryEntry['matchedStatus'];
  created_at: string;
}

interface ReminderRow {
  id: string;
  medicine_id: string | null;
  demo_medicine_key: string | null;
  medicine_label: string;
  title: string;
  notes: string;
  remind_at: string;
  repeat_rule: Reminder['repeatRule'];
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

function toFavorite(row: FavoriteRow): FavoriteMedicine {
  return {
    medicineKey: keyFromColumns(row) ?? '',
    medicineLabel: row.medicine_label,
    createdAt: row.created_at,
  };
}

function toScan(row: ScanRow): ScanHistoryEntry {
  return {
    id: row.id,
    medicineKey: keyFromColumns(row),
    medicineLabel: row.medicine_label,
    scanType: row.scan_type,
    barcodeValue: row.barcode_value,
    matchedStatus: row.matched_status,
    createdAt: row.created_at,
  };
}

function toReminder(row: ReminderRow): Reminder {
  return {
    id: row.id,
    medicineKey: keyFromColumns(row),
    medicineLabel: row.medicine_label,
    title: row.title,
    notes: row.notes ?? '',
    remindAt: row.remind_at,
    repeatRule: row.repeat_rule,
    enabled: row.enabled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function throwIfError(error: { message: string } | null): void {
  // PROMPT 13: never surface raw PostgREST/RLS messages in the UI — they
  // can leak schema/policy details. Validation errors (thrown before
  // this point) keep their specific, user-safe wording.
  if (error) throw new Error('Your saved data could not be updated. Please try again.');
}

export class SupabaseUserDataService implements UserDataService {
  readonly mode = 'supabase' as const;

  constructor(
    private readonly client: SupabaseClient,
    private readonly userId: string,
  ) {}

  async listFavorites(): Promise<FavoriteMedicine[]> {
    const { data, error } = await this.client
      .from('favorite_medicines')
      .select('medicine_id, demo_medicine_key, medicine_label, created_at')
      .eq('user_id', this.userId)
      .order('created_at', { ascending: false });
    throwIfError(error);
    return (data as FavoriteRow[]).map(toFavorite);
  }

  async addFavorite(medicineKey: string, medicineLabel: string): Promise<FavoriteMedicine> {
    const valid = validateFavorite(medicineKey, medicineLabel);
    const { data, error } = await this.client
      .from('favorite_medicines')
      .upsert(
        {
          user_id: this.userId,
          ...medicineKeyColumns(valid.medicineKey),
          medicine_label: valid.medicineLabel,
        },
        { onConflict: 'user_id,medicine_key' },
      )
      .select('medicine_id, demo_medicine_key, medicine_label, created_at')
      .single();
    throwIfError(error);
    return toFavorite(data as FavoriteRow);
  }

  async removeFavorite(medicineKey: string): Promise<void> {
    const columns = medicineKeyColumns(medicineKey);
    let query = this.client.from('favorite_medicines').delete().eq('user_id', this.userId);
    query = columns.medicine_id
      ? query.eq('medicine_id', columns.medicine_id)
      : query.eq('demo_medicine_key', columns.demo_medicine_key as string);
    const { error } = await query;
    throwIfError(error);
  }

  async listScanHistory(limit = 100): Promise<ScanHistoryEntry[]> {
    const { data, error } = await this.client
      .from('scan_history')
      .select(
        'id, medicine_id, demo_medicine_key, medicine_label, scan_type, barcode_value, matched_status, created_at',
      )
      .eq('user_id', this.userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    throwIfError(error);
    return (data as ScanRow[]).map(toScan);
  }

  async recordScan(entry: NewScanHistoryEntry): Promise<ScanHistoryEntry> {
    const valid = validateScanEntry(entry);
    const { data, error } = await this.client
      .from('scan_history')
      .insert({
        user_id: this.userId,
        ...medicineKeyColumns(valid.medicineKey),
        medicine_label: valid.medicineLabel,
        scan_type: valid.scanType,
        barcode_value: valid.barcodeValue,
        matched_status: valid.matchedStatus,
      })
      .select(
        'id, medicine_id, demo_medicine_key, medicine_label, scan_type, barcode_value, matched_status, created_at',
      )
      .single();
    throwIfError(error);
    return toScan(data as ScanRow);
  }

  async deleteScan(id: string): Promise<void> {
    const { error } = await this.client
      .from('scan_history')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);
    throwIfError(error);
  }

  async clearScanHistory(): Promise<void> {
    const { error } = await this.client.from('scan_history').delete().eq('user_id', this.userId);
    throwIfError(error);
  }

  async listReminders(): Promise<Reminder[]> {
    const { data, error } = await this.client
      .from('reminders')
      .select(
        'id, medicine_id, demo_medicine_key, medicine_label, title, notes, remind_at, repeat_rule, enabled, created_at, updated_at',
      )
      .eq('user_id', this.userId)
      .order('remind_at', { ascending: true });
    throwIfError(error);
    return sortReminders((data as ReminderRow[]).map(toReminder)) as Reminder[];
  }

  async createReminder(input: ReminderInput): Promise<Reminder> {
    const valid = validateReminder(input);
    const { data, error } = await this.client
      .from('reminders')
      .insert({
        user_id: this.userId,
        ...medicineKeyColumns(valid.medicineKey),
        medicine_label: valid.medicineLabel,
        title: valid.title,
        notes: valid.notes,
        remind_at: valid.remindAt,
        repeat_rule: valid.repeatRule,
        enabled: valid.enabled,
      })
      .select(
        'id, medicine_id, demo_medicine_key, medicine_label, title, notes, remind_at, repeat_rule, enabled, created_at, updated_at',
      )
      .single();
    throwIfError(error);
    return toReminder(data as ReminderRow);
  }

  async updateReminder(id: string, input: ReminderInput): Promise<Reminder> {
    const valid = validateReminder(input, { allowPast: true });
    const { data, error } = await this.client
      .from('reminders')
      .update({
        ...medicineKeyColumns(valid.medicineKey),
        medicine_label: valid.medicineLabel,
        title: valid.title,
        notes: valid.notes,
        remind_at: valid.remindAt,
        repeat_rule: valid.repeatRule,
        enabled: valid.enabled,
      })
      .eq('id', id)
      .eq('user_id', this.userId)
      .select(
        'id, medicine_id, demo_medicine_key, medicine_label, title, notes, remind_at, repeat_rule, enabled, created_at, updated_at',
      )
      .single();
    throwIfError(error);
    return toReminder(data as ReminderRow);
  }

  async setReminderEnabled(id: string, enabled: boolean): Promise<Reminder> {
    const { data, error } = await this.client
      .from('reminders')
      .update({ enabled })
      .eq('id', id)
      .eq('user_id', this.userId)
      .select(
        'id, medicine_id, demo_medicine_key, medicine_label, title, notes, remind_at, repeat_rule, enabled, created_at, updated_at',
      )
      .single();
    throwIfError(error);
    return toReminder(data as ReminderRow);
  }

  async deleteReminder(id: string): Promise<void> {
    const { error } = await this.client
      .from('reminders')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);
    throwIfError(error);
  }

  async getStats(): Promise<UserDataStats> {
    const [scans, favorites, reminders] = await Promise.all([
      this.client
        .from('scan_history')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', this.userId),
      this.client
        .from('favorite_medicines')
        .select('medicine_key', { count: 'exact', head: true })
        .eq('user_id', this.userId),
      this.client
        .from('reminders')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', this.userId)
        .eq('enabled', true),
    ]);
    throwIfError(scans.error);
    throwIfError(favorites.error);
    throwIfError(reminders.error);
    return {
      totalScans: scans.count ?? 0,
      savedMedicines: favorites.count ?? 0,
      activeReminders: reminders.count ?? 0,
    };
  }
}
