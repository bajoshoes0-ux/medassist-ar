/**
 * Local/demo implementation of UserDataService (PROMPT 12).
 *
 * Used whenever Supabase is not configured (or nobody is signed in):
 * favorites, scan history and reminders live in this browser's
 * localStorage only — clearly labelled in the UI as local/demo data,
 * never synced, never presented as account data. Storage is defensive:
 * corrupted or unavailable storage degrades to empty lists, not crashes.
 */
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

export const LOCAL_USER_DATA_KEY = 'medassist-ar.local-user-data.v1';

interface LocalStore {
  favorites: FavoriteMedicine[];
  scans: ScanHistoryEntry[];
  reminders: Reminder[];
}

const emptyStore = (): LocalStore => ({ favorites: [], scans: [], reminders: [] });

export interface LocalUserDataOptions {
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
  storageKey?: string;
  now?: () => Date;
  createId?: () => string;
}

function defaultId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export class LocalUserDataService implements UserDataService {
  readonly mode = 'local' as const;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  private readonly storageKey: string;
  private readonly now: () => Date;
  private readonly createId: () => string;
  private memoryFallback: LocalStore = emptyStore();

  constructor(options: LocalUserDataOptions = {}) {
    this.storageKey = options.storageKey ?? LOCAL_USER_DATA_KEY;
    this.now = options.now ?? (() => new Date());
    this.createId = options.createId ?? defaultId;
    if (options.storage) {
      this.storage = options.storage;
    } else {
      try {
        this.storage = window.localStorage;
      } catch {
        this.storage = null;
      }
    }
  }

  private read(): LocalStore {
    if (!this.storage) return this.memoryFallback;
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return emptyStore();
      const parsed = JSON.parse(raw) as Partial<LocalStore>;
      return {
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        scans: Array.isArray(parsed.scans) ? parsed.scans : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      };
    } catch {
      return emptyStore();
    }
  }

  private write(store: LocalStore): void {
    this.memoryFallback = store;
    try {
      this.storage?.setItem(this.storageKey, JSON.stringify(store));
    } catch {
      // Storage full/blocked: keep the in-memory copy for this session.
    }
  }

  async listFavorites(): Promise<FavoriteMedicine[]> {
    return [...this.read().favorites].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async addFavorite(medicineKey: string, medicineLabel: string): Promise<FavoriteMedicine> {
    const valid = validateFavorite(medicineKey, medicineLabel);
    const store = this.read();
    const existing = store.favorites.find((favorite) => favorite.medicineKey === valid.medicineKey);
    if (existing) return existing;
    const favorite: FavoriteMedicine = { ...valid, createdAt: this.now().toISOString() };
    store.favorites.push(favorite);
    this.write(store);
    return favorite;
  }

  async removeFavorite(medicineKey: string): Promise<void> {
    const store = this.read();
    store.favorites = store.favorites.filter((favorite) => favorite.medicineKey !== medicineKey);
    this.write(store);
  }

  async listScanHistory(limit = 100): Promise<ScanHistoryEntry[]> {
    return [...this.read().scans]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, Math.max(0, limit));
  }

  async recordScan(entry: NewScanHistoryEntry): Promise<ScanHistoryEntry> {
    const valid = validateScanEntry(entry);
    const store = this.read();
    const record: ScanHistoryEntry = {
      id: this.createId(),
      ...valid,
      createdAt: this.now().toISOString(),
    };
    store.scans.push(record);
    this.write(store);
    return record;
  }

  async deleteScan(id: string): Promise<void> {
    const store = this.read();
    store.scans = store.scans.filter((scan) => scan.id !== id);
    this.write(store);
  }

  async clearScanHistory(): Promise<void> {
    const store = this.read();
    store.scans = [];
    this.write(store);
  }

  async listReminders(): Promise<Reminder[]> {
    return sortReminders(this.read().reminders) as Reminder[];
  }

  async createReminder(input: ReminderInput): Promise<Reminder> {
    const valid = validateReminder(input, { now: this.now() });
    const store = this.read();
    const timestamp = this.now().toISOString();
    const reminder: Reminder = {
      id: this.createId(),
      ...valid,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    store.reminders.push(reminder);
    this.write(store);
    return reminder;
  }

  async updateReminder(id: string, input: ReminderInput): Promise<Reminder> {
    const valid = validateReminder(input, { allowPast: true, now: this.now() });
    const store = this.read();
    const index = store.reminders.findIndex((reminder) => reminder.id === id);
    if (index === -1) throw new Error('Reminder not found.');
    const updated: Reminder = {
      ...store.reminders[index],
      ...valid,
      updatedAt: this.now().toISOString(),
    };
    store.reminders[index] = updated;
    this.write(store);
    return updated;
  }

  async setReminderEnabled(id: string, enabled: boolean): Promise<Reminder> {
    const store = this.read();
    const index = store.reminders.findIndex((reminder) => reminder.id === id);
    if (index === -1) throw new Error('Reminder not found.');
    const updated: Reminder = {
      ...store.reminders[index],
      enabled,
      updatedAt: this.now().toISOString(),
    };
    store.reminders[index] = updated;
    this.write(store);
    return updated;
  }

  async deleteReminder(id: string): Promise<void> {
    const store = this.read();
    store.reminders = store.reminders.filter((reminder) => reminder.id !== id);
    this.write(store);
  }

  async getStats(): Promise<UserDataStats> {
    const store = this.read();
    return {
      totalScans: store.scans.length,
      savedMedicines: store.favorites.length,
      activeReminders: store.reminders.filter((reminder) => reminder.enabled).length,
    };
  }
}

/** Shared local instance for local/demo mode. */
export const localUserDataService = new LocalUserDataService();
