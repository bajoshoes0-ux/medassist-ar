import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';

import { LocalUserDataService } from './localUserDataService';
import { SupabaseUserDataService, medicineKeyColumns } from './supabaseUserDataService';
import { validateReminder } from './validation';
import migrationSql from '../../../supabase/migrations/0001_initial_schema.sql?raw';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  };
}

const future = () => new Date(Date.now() + 60 * 60 * 1000).toISOString();

describe('LocalUserDataService (local/demo mode)', () => {
  it('favorites: add is idempotent, list and remove work', async () => {
    const service = new LocalUserDataService({ storage: memoryStorage() });
    await service.addFavorite('demo-paracetamol-tablets', 'ParaNova');
    await service.addFavorite('demo-paracetamol-tablets', 'ParaNova');
    expect(await service.listFavorites()).toHaveLength(1);
    await service.removeFavorite('demo-paracetamol-tablets');
    expect(await service.listFavorites()).toHaveLength(0);
  });

  it('scan history: record, list newest first, delete single and clear all', async () => {
    let tick = 0;
    const service = new LocalUserDataService({
      storage: memoryStorage(),
      now: () => new Date(Date.UTC(2026, 11, 22, 10, tick++)),
      createId: () => `scan-${tick}`,
    });
    await service.recordScan({
      medicineKey: 'demo-paracetamol-tablets',
      medicineLabel: 'ParaNova',
      scanType: 'barcode',
      barcodeValue: '2001000000012',
      matchedStatus: 'matched',
    });
    const second = await service.recordScan({
      scanType: 'ocr',
      matchedStatus: 'not_found',
    });
    const list = await service.listScanHistory();
    expect(list.map((entry) => entry.id)).toEqual([second.id, 'scan-0']);
    // Minimal metadata only: no OCR text field exists on the record.
    expect(Object.keys(list[0])).not.toContain('ocrText');
    await service.deleteScan(second.id);
    expect(await service.listScanHistory()).toHaveLength(1);
    await service.clearScanHistory();
    expect(await service.listScanHistory()).toHaveLength(0);
  });

  it('reminders: create/edit/enable/delete, upcoming-first, stats', async () => {
    const service = new LocalUserDataService({ storage: memoryStorage() });
    const later = await service.createReminder({
      medicineLabel: 'ParaNova',
      title: 'Evening reminder',
      remindAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      repeatRule: 'daily',
    });
    const sooner = await service.createReminder({
      medicineKey: 'demo-omeprazole-capsules',
      medicineLabel: 'OmepraDemo',
      title: 'Morning reminder',
      remindAt: future(),
      repeatRule: 'none',
    });
    expect((await service.listReminders()).map((r) => r.id)).toEqual([sooner.id, later.id]);

    const edited = await service.updateReminder(sooner.id, {
      medicineLabel: 'OmepraDemo',
      title: 'Morning reminder (edited)',
      remindAt: sooner.remindAt,
      repeatRule: 'weekly',
      enabled: true,
    });
    expect(edited.title).toContain('edited');
    expect(edited.repeatRule).toBe('weekly');

    await service.setReminderEnabled(later.id, false);
    expect(await service.getStats()).toEqual({
      totalScans: 0,
      savedMedicines: 0,
      activeReminders: 1,
    });
    // Disabled reminders sort after enabled ones.
    expect((await service.listReminders())[0].id).toBe(sooner.id);

    await service.deleteReminder(sooner.id);
    expect(await service.listReminders()).toHaveLength(1);
  });

  it('corrupted storage degrades to empty lists, not a crash', async () => {
    const service = new LocalUserDataService({
      storage: { getItem: () => '{broken json', setItem: () => undefined },
    });
    expect(await service.listFavorites()).toEqual([]);
    expect(await service.listReminders()).toEqual([]);
  });
});

describe('reminder validation', () => {
  const base = {
    medicineLabel: 'ParaNova',
    title: 'Take with breakfast',
    remindAt: future(),
    repeatRule: 'none' as const,
  };

  it('accepts a valid user-entered reminder and trims text', () => {
    const valid = validateReminder({ ...base, title: '  My reminder  ' });
    expect(valid.title).toBe('My reminder');
    expect(valid.enabled).toBe(true);
    expect(valid).not.toHaveProperty('dosage');
  });

  it('rejects empty title/label, past time, bad date and oversized notes', () => {
    expect(() => validateReminder({ ...base, title: ' ' })).toThrow(/title is required/i);
    expect(() => validateReminder({ ...base, medicineLabel: '' })).toThrow(/required/i);
    expect(() =>
      validateReminder({ ...base, remindAt: new Date(Date.now() - 1000).toISOString() }),
    ).toThrow(/future/i);
    expect(() => validateReminder({ ...base, remindAt: 'not-a-date' })).toThrow(/valid date/i);
    expect(() => validateReminder({ ...base, notes: 'x'.repeat(501) })).toThrow(/500/);
    expect(() => validateReminder({ ...base, repeatRule: 'hourly' as never })).toThrow(/repeat/i);
  });

  it('allows a past time when editing (allowPast)', () => {
    const valid = validateReminder(
      { ...base, remindAt: new Date(Date.now() - 1000).toISOString() },
      { allowPast: true },
    );
    expect(valid.remindAt).toBeTruthy();
  });
});

/** Chainable, thenable Supabase query mock recording every call. */
function mockSupabase(result: { data?: unknown; error?: unknown; count?: number }) {
  const calls: [string, ...unknown[]][] = [];
  const query: Record<string, unknown> = {};
  for (const method of ['select', 'insert', 'update', 'delete', 'upsert', 'eq', 'order', 'limit']) {
    query[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return query;
    };
  }
  query.single = () => {
    calls.push(['single']);
    return Promise.resolve({ data: result.data ?? null, error: result.error ?? null });
  };
  query.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve({
      data: result.data ?? [],
      error: result.error ?? null,
      count: result.count ?? null,
    }).then(resolve);
  const client = {
    from: (table: string) => {
      calls.push(['from', table]);
      return query;
    },
  } as unknown as SupabaseClient;
  return { client, calls };
}

describe('SupabaseUserDataService (mocked client, query shapes)', () => {
  const userId = '11111111-1111-1111-1111-111111111111';

  it('splits demo keys and uuid keys into the right columns', () => {
    expect(medicineKeyColumns('demo-paracetamol-tablets')).toEqual({
      medicine_id: null,
      demo_medicine_key: 'demo-paracetamol-tablets',
    });
    expect(medicineKeyColumns(userId)).toEqual({
      medicine_id: userId,
      demo_medicine_key: null,
    });
    expect(medicineKeyColumns(null)).toEqual({ medicine_id: null, demo_medicine_key: null });
  });

  it('addFavorite upserts scoped to the user with demo key column', async () => {
    const { client, calls } = mockSupabase({
      data: {
        medicine_id: null,
        demo_medicine_key: 'demo-paracetamol-tablets',
        medicine_label: 'ParaNova',
        created_at: '2026-12-22T10:00:00Z',
      },
    });
    const service = new SupabaseUserDataService(client, userId);
    const favorite = await service.addFavorite('demo-paracetamol-tablets', 'ParaNova');
    expect(favorite.medicineKey).toBe('demo-paracetamol-tablets');
    expect(calls).toContainEqual(['from', 'favorite_medicines']);
    expect(calls).toContainEqual([
      'upsert',
      {
        user_id: userId,
        medicine_id: null,
        demo_medicine_key: 'demo-paracetamol-tablets',
        medicine_label: 'ParaNova',
      },
      { onConflict: 'user_id,medicine_key' },
    ]);
  });

  it('recordScan inserts minimal metadata scoped to the user', async () => {
    const { client, calls } = mockSupabase({
      data: {
        id: 'scan-1',
        medicine_id: null,
        demo_medicine_key: 'demo-paracetamol-tablets',
        medicine_label: 'ParaNova',
        scan_type: 'barcode',
        barcode_value: '2001000000012',
        matched_status: 'matched',
        created_at: '2026-12-22T10:00:00Z',
      },
    });
    const service = new SupabaseUserDataService(client, userId);
    await service.recordScan({
      medicineKey: 'demo-paracetamol-tablets',
      medicineLabel: 'ParaNova',
      scanType: 'barcode',
      barcodeValue: '2001000000012',
      matchedStatus: 'matched',
    });
    const insert = calls.find(([method]) => method === 'insert');
    expect(insert?.[1]).toMatchObject({ user_id: userId, scan_type: 'barcode' });
    expect(insert?.[1]).not.toHaveProperty('ocr_text');
  });

  it('listReminders filters by user and orders by remind_at', async () => {
    const { client, calls } = mockSupabase({ data: [] });
    const service = new SupabaseUserDataService(client, userId);
    await service.listReminders();
    expect(calls).toContainEqual(['from', 'reminders']);
    expect(calls).toContainEqual(['eq', 'user_id', userId]);
    expect(calls).toContainEqual(['order', 'remind_at', { ascending: true }]);
  });

  it('deleteReminder scopes by id AND user_id', async () => {
    const { client, calls } = mockSupabase({});
    const service = new SupabaseUserDataService(client, userId);
    await service.deleteReminder('reminder-1');
    expect(calls).toContainEqual(['delete']);
    expect(calls).toContainEqual(['eq', 'id', 'reminder-1']);
    expect(calls).toContainEqual(['eq', 'user_id', userId]);
  });

  it('surfaces a generic error, never raw PostgREST/RLS detail (PROMPT 13)', async () => {
    const { client } = mockSupabase({
      error: { message: 'new row violates row-level security policy for table "reminders"' },
    });
    const service = new SupabaseUserDataService(client, userId);
    await expect(service.listFavorites()).rejects.toThrow(
      'Your saved data could not be updated. Please try again.',
    );
    await expect(service.listFavorites()).rejects.not.toThrow(/row-level security/i);
  });
});

describe('SQL migration static assertions (RLS review)', () => {
  const sql = (migrationSql as string).toLowerCase();

  it('creates all five tables with RLS enabled', () => {
    for (const table of [
      'profiles',
      'medicines',
      'scan_history',
      'reminders',
      'favorite_medicines',
    ]) {
      expect(sql).toContain(`create table public.${table}`);
      expect(sql).toContain(`alter table public.${table} enable row level security`);
    }
  });

  it('private tables use own-row policies with WITH CHECK on writes', () => {
    for (const table of ['scan_history', 'reminders', 'favorite_medicines']) {
      expect(sql).toContain(`on public.${table}`);
    }
    expect(sql.match(/auth\.uid\(\) = user_id/g)?.length).toBeGreaterThanOrEqual(12);
    expect(sql.match(/with check \(auth\.uid\(\) = user_id\)/g)?.length).toBeGreaterThanOrEqual(6);
    expect(sql).toContain('auth.uid() = id');
  });

  it('medicines is public-select only, with no client write policies', () => {
    expect(sql).toContain('medicines_public_select');
    expect(sql).not.toMatch(/on public\.medicines\s+for (insert|update|delete)/);
  });

  it('has handle_new_user + updated_at triggers and key checks/indexes', () => {
    expect(sql).toContain('handle_new_user');
    expect(sql).toContain('after insert on auth.users');
    expect(sql).toContain('set_updated_at');
    expect(sql).toContain("check (scan_type in ('barcode', 'ocr', 'manual'))");
    expect(sql).toContain("check (repeat_rule in ('none', 'daily', 'weekly'))");
    expect(sql).toContain("check (verification_status in ('verified', 'demo', 'unverified'))");
    expect(sql).toContain('barcode text unique');
    expect(sql).toContain('unique (user_id, medicine_key)');
    expect(sql).toContain('scan_history_user_created_idx');
    expect(sql).toContain('reminders_user_remind_at_idx');
  });

  it('contains no dosage column and no raw OCR/prescription storage', () => {
    expect(sql).not.toMatch(/^\s+dosage\s/m);
    expect(sql).not.toContain('ocr_text');
    expect(sql).not.toContain('prescription_document');
    expect(sql).not.toContain('service_role');
  });

  it('constrains source_url to http(s) and model_url to https (PROMPT 13)', () => {
    expect(sql).toContain("source_url ~ '^https?://'");
    expect(sql).toContain("model_url ~ '^https://'");
  });
});
