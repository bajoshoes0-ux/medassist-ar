export { identifyMedicine } from './matchingEngine';
export {
  CatalogMedicineIdentificationService,
  medicineIdentificationService,
  type MedicineIdentificationService,
} from './identificationService';
export { normalizeBarcodeValue, normalizeStrength, normalizeText, tokenize } from './normalize';
export type {
  CandidateMatchDetail,
  FieldDifference,
  FieldDifferenceOutcome,
  MedicineIdentificationInput,
  MedicineMatchResult,
  MedicineMatchStatus,
  NormalizedIdentificationInput,
} from './types';
