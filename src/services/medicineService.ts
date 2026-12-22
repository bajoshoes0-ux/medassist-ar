/**
 * Medicine catalog service abstraction (PROMPT 05).
 *
 * UI code depends on the `MedicineService` interface, never on a raw
 * dataset, so the demo implementation can later be replaced by an API or
 * Supabase-backed service without touching the pages.
 */
import { demoMedicines } from '../data/demo/demoMedicines';
import type { Medicine } from '../types/medicine';

export interface MedicineSearchParams {
  /** Free-text query matched against brand, generic and active ingredients. */
  query?: string;
  /** Exact dosage form to filter by; empty/undefined means all forms. */
  form?: string;
}

export interface MedicineService {
  listMedicines(): Promise<Medicine[]>;
  searchMedicines(params: MedicineSearchParams): Promise<Medicine[]>;
  getMedicineById(id: string): Promise<Medicine | null>;
  getMedicineByBarcode(barcode: string): Promise<Medicine | null>;
  /** Distinct dosage forms present in the catalog, sorted alphabetically. */
  listForms(): Promise<string[]>;
}

/**
 * Pure, testable search/filter over a medicine list.
 *
 * Matching is case-insensitive, trimmed and partial, across brand name,
 * generic name and every active ingredient. An empty query matches all
 * records; `form` filters by exact form. Search and form combine (AND).
 */
export function filterMedicines(
  medicines: Medicine[],
  { query = '', form = '' }: MedicineSearchParams,
): Medicine[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedForm = form.trim().toLowerCase();

  return medicines.filter((medicine) => {
    if (normalizedForm && medicine.form.toLowerCase() !== normalizedForm) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystacks = [medicine.brandName, medicine.genericName, ...medicine.activeIngredients];
    return haystacks.some((value) => value.toLowerCase().includes(normalizedQuery));
  });
}

/** Normalize a scanned/typed barcode for lookup (spaces/hyphens ignored). */
export function normalizeBarcode(barcode: string): string {
  return barcode.replace(/[\s-]/g, '').trim();
}

export interface DemoMedicineServiceOptions {
  /** Dataset to serve. Defaults to the fictitious demo catalog. */
  medicines?: Medicine[];
  /**
   * Simulated network delay in milliseconds. Small by default so loading
   * states are visible; pass 0 in tests to stay deterministic.
   */
  delayMs?: number;
}

/**
 * Demo implementation over the fictitious catalog dataset.
 * Replace with an API/Supabase implementation of `MedicineService` later.
 */
export class DemoMedicineService implements MedicineService {
  private readonly medicines: Medicine[];
  private readonly delayMs: number;

  constructor({ medicines = demoMedicines, delayMs = 120 }: DemoMedicineServiceOptions = {}) {
    this.medicines = medicines;
    this.delayMs = delayMs;
  }

  private async simulateDelay(): Promise<void> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }
  }

  async listMedicines(): Promise<Medicine[]> {
    await this.simulateDelay();
    return [...this.medicines];
  }

  async searchMedicines(params: MedicineSearchParams): Promise<Medicine[]> {
    await this.simulateDelay();
    return filterMedicines(this.medicines, params);
  }

  async getMedicineById(id: string): Promise<Medicine | null> {
    await this.simulateDelay();
    return this.medicines.find((medicine) => medicine.id === id) ?? null;
  }

  async getMedicineByBarcode(barcode: string): Promise<Medicine | null> {
    await this.simulateDelay();
    const normalized = normalizeBarcode(barcode);
    if (!normalized) return null;
    return (
      this.medicines.find(
        (medicine) => medicine.barcode && normalizeBarcode(medicine.barcode) === normalized,
      ) ?? null
    );
  }

  async listForms(): Promise<string[]> {
    await this.simulateDelay();
    return [...new Set(this.medicines.map((medicine) => medicine.form))].sort((a, b) =>
      a.localeCompare(b),
    );
  }
}

/** Shared service instance used by the pages (demo data for now). */
export const medicineService: MedicineService = new DemoMedicineService();
