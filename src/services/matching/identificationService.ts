/**
 * Medicine identification service abstraction (PROMPT 08).
 *
 * UI code depends on `MedicineIdentificationService`, never on the
 * engine or a dataset directly, so the catalog implementation can
 * later be replaced by an external identification API without touching
 * the scanner/OCR pages. The catalog implementation runs the pure
 * matching engine over whatever `MedicineService` provides (today the
 * fictitious demo catalog — matching against it is not verification
 * and the demo catalog is not authoritative).
 */
import { medicineService, type MedicineService } from '../medicineService';
import { identifyMedicine } from './matchingEngine';
import type { MedicineIdentificationInput, MedicineMatchResult } from './types';

export interface MedicineIdentificationService {
  identify(input: MedicineIdentificationInput): Promise<MedicineMatchResult>;
}

/** Identification over the medicine catalog via `MedicineService`. */
export class CatalogMedicineIdentificationService implements MedicineIdentificationService {
  private readonly catalog: MedicineService;

  constructor(catalog: MedicineService = medicineService) {
    this.catalog = catalog;
  }

  async identify(input: MedicineIdentificationInput): Promise<MedicineMatchResult> {
    const medicines = await this.catalog.listMedicines();
    return identifyMedicine(medicines, input);
  }
}

/** Shared instance used by the pages (demo catalog for now). */
export const medicineIdentificationService: MedicineIdentificationService =
  new CatalogMedicineIdentificationService();
