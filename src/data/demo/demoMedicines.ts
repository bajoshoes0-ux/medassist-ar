/**
 * DEMO MEDICINE CATALOG — fictitious records only (PROMPT 05).
 *
 * Every record here is invented for demonstration: brand names and
 * manufacturers are fictional, and no record describes a real product.
 * Generic/active-ingredient names are realistic so search can be reviewed,
 * but the records themselves are not clinical information and must never
 * be presented as real products.
 *
 * Safety invariants (enforced by tests):
 * - `verificationStatus` is always `"demo"`.
 * - `warnings` and `storageInstructions` are always empty — demo records
 *   never carry invented warnings or storage advice.
 * - No dosage or usage instructions anywhere. `strength` is only the
 *   packaging-style strength label of the fictitious product.
 * - Barcodes are demo values in the GS1 restricted-circulation range
 *   (prefix 200) with valid EAN-13 check digits, so the later scanner can
 *   look them up. Example for manual testing: 2001000000012 (ParaNova).
 *
 * The first five ids are the PROMPT 04 dashboard demo medicines, kept so
 * dashboard recent-scan links resolve to these catalog records. Their
 * `saved` flags preserve the dashboard statistics (3 saved).
 */
import type { Medicine } from '../../types/medicine';

export const DEMO_SOURCE_NAME = 'MedAssist AR demonstration dataset (fictitious records)';

/** Example demo barcode documented for manual testing (ParaNova). */
export const EXAMPLE_DEMO_BARCODE = '2001000000012';

function demoMedicine(
  record: Omit<Medicine, 'warnings' | 'storageInstructions' | 'sourceName' | 'verificationStatus'>,
): Medicine {
  return {
    ...record,
    warnings: [],
    storageInstructions: [],
    sourceName: DEMO_SOURCE_NAME,
    verificationStatus: 'demo',
  };
}

export const demoMedicines: Medicine[] = [
  demoMedicine({
    id: 'demo-paracetamol-tablets',
    brandName: 'ParaNova',
    genericName: 'Paracetamol',
    manufacturer: 'NovaCare Laboratories',
    activeIngredients: ['Paracetamol'],
    form: 'Tablet',
    strength: '500 mg',
    barcode: '2001000000012',
    description:
      'Demonstration record for a fictitious paracetamol tablet product. Not a real product.',
    saved: true,
  }),
  demoMedicine({
    id: 'demo-ibuprofen-tablets',
    brandName: 'IbuAtlas',
    genericName: 'Ibuprofen',
    manufacturer: 'Atlas Generics',
    activeIngredients: ['Ibuprofen'],
    form: 'Tablet',
    strength: '400 mg',
    barcode: '2001000000029',
    description:
      'Demonstration record for a fictitious ibuprofen tablet product. Not a real product.',
    saved: true,
  }),
  demoMedicine({
    id: 'demo-cetirizine-tablets',
    brandName: 'CetraGen',
    genericName: 'Cetirizine',
    manufacturer: 'MediGen Health',
    activeIngredients: ['Cetirizine hydrochloride'],
    form: 'Tablet',
    strength: '10 mg',
    barcode: '2001000000036',
    description:
      'Demonstration record for a fictitious cetirizine tablet product. Not a real product.',
    saved: false,
  }),
  demoMedicine({
    id: 'demo-omeprazole-capsules',
    brandName: 'OmeCare',
    genericName: 'Omeprazole',
    manufacturer: 'CarePlus Pharma',
    activeIngredients: ['Omeprazole'],
    form: 'Capsule',
    strength: '20 mg',
    barcode: '2001000000043',
    description:
      'Demonstration record for a fictitious omeprazole capsule product. Not a real product.',
    saved: true,
  }),
  demoMedicine({
    id: 'demo-vitamin-d-tablets',
    brandName: 'VitaNova D',
    genericName: 'Colecalciferol',
    manufacturer: 'NovaCare Laboratories',
    activeIngredients: ['Colecalciferol (vitamin D3)'],
    form: 'Tablet',
    // Strength intentionally absent: the UI must show "Not available"
    // instead of inferring one.
    barcode: '2001000000050',
    description:
      'Demonstration record for a fictitious vitamin D tablet product. Not a real product.',
    saved: false,
  }),
  demoMedicine({
    id: 'demo-amoxicillin-syrup',
    brandName: 'AmoxiCare',
    genericName: 'Amoxicillin',
    manufacturer: 'CarePlus Pharma',
    activeIngredients: ['Amoxicillin'],
    form: 'Syrup',
    strength: '125 mg/5 ml',
    barcode: '2001000000067',
    description:
      'Demonstration record for a fictitious amoxicillin syrup product. Not a real product.',
    saved: false,
  }),
  demoMedicine({
    id: 'demo-hydrocortisone-cream',
    brandName: 'DermaCalm',
    genericName: 'Hydrocortisone',
    manufacturer: 'MediGen Health',
    activeIngredients: ['Hydrocortisone acetate'],
    form: 'Cream',
    strength: '1%',
    barcode: '2001000000074',
    description:
      'Demonstration record for a fictitious hydrocortisone cream product. Not a real product.',
    saved: false,
  }),
  demoMedicine({
    id: 'demo-saline-drops',
    brandName: 'NasoClear',
    genericName: 'Sodium chloride',
    manufacturer: 'Atlas Generics',
    activeIngredients: ['Sodium chloride'],
    form: 'Drops',
    strength: '0.9%',
    barcode: '2001000000081',
    description:
      'Demonstration record for a fictitious sodium chloride drops product. Not a real product.',
    saved: false,
  }),
  demoMedicine({
    id: 'demo-loratadine-syrup',
    brandName: 'LoraGen',
    genericName: 'Loratadine',
    manufacturer: 'MediGen Health',
    activeIngredients: ['Loratadine'],
    form: 'Syrup',
    strength: '5 mg/5 ml',
    // Barcode intentionally absent on some records.
    description:
      'Demonstration record for a fictitious loratadine syrup product. Not a real product.',
    saved: false,
  }),
  demoMedicine({
    id: 'demo-diclofenac-gel',
    brandName: 'FlexiCare',
    genericName: 'Diclofenac',
    manufacturer: 'NovaCare Laboratories',
    activeIngredients: ['Diclofenac diethylamine'],
    form: 'Gel',
    strength: '1%',
    description:
      'Demonstration record for a fictitious diclofenac gel product. Not a real product.',
    saved: false,
  }),
];
