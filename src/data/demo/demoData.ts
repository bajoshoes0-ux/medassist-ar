/**
 * DEMO DATA ONLY — replace with API/service data.
 *
 * This module is the single, clearly separated source of demonstration
 * data for the dashboard (PROMPT 04). Nothing here is real user data:
 * names, manufacturers, scan dates, statuses, saved flags and reminders
 * are fictional examples so the interface can be reviewed before the
 * scanner, medicines and reminders features are connected.
 *
 * It deliberately contains no dosage or usage instructions. MedAssist AR
 * is an educational prototype and never diagnoses, prescribes medication,
 * or invents dosage recommendations.
 */
import type { Medicine } from '../../types/medicine';

export type DemoIdentificationStatus = 'identified' | 'needs-review';

export interface DemoMedicine extends Medicine {
  /** Always true: marks every record as demonstration data. */
  isDemo: true;
  manufacturer: string;
  form: string;
  saved: boolean;
}

export interface DemoScan {
  id: string;
  medicine: DemoMedicine;
  /** ISO date (yyyy-mm-dd) the demo scan was recorded. */
  scannedAt: string;
  status: DemoIdentificationStatus;
  isDemo: true;
}

export interface DemoReminder {
  id: string;
  medicineId: string;
  active: boolean;
  isDemo: true;
}

const demoMedicines: DemoMedicine[] = [
  {
    id: 'demo-paracetamol-tablets',
    name: 'Paracetamol tablets',
    form: 'Tablets',
    manufacturer: 'NovaCare Laboratories',
    saved: true,
    isDemo: true,
  },
  {
    id: 'demo-ibuprofen-tablets',
    name: 'Ibuprofen tablets',
    form: 'Tablets',
    manufacturer: 'Atlas Generics',
    saved: true,
    isDemo: true,
  },
  {
    id: 'demo-cetirizine-tablets',
    name: 'Cetirizine tablets',
    form: 'Tablets',
    manufacturer: 'MediGen Health',
    saved: false,
    isDemo: true,
  },
  {
    id: 'demo-omeprazole-capsules',
    name: 'Omeprazole capsules',
    form: 'Capsules',
    manufacturer: 'CarePlus Pharma',
    saved: true,
    isDemo: true,
  },
  {
    id: 'demo-vitamin-d-tablets',
    name: 'Vitamin D tablets',
    form: 'Tablets',
    manufacturer: 'NovaCare Laboratories',
    saved: false,
    isDemo: true,
  },
];

function medicineById(id: string): DemoMedicine {
  const medicine = demoMedicines.find((candidate) => candidate.id === id);
  if (!medicine) throw new Error(`Unknown demo medicine: ${id}`);
  return medicine;
}

/** Full demo scan history, newest first. The dashboard shows a slice. */
const demoScans: DemoScan[] = [
  {
    id: 'demo-scan-2026-12-21-paracetamol',
    medicine: medicineById('demo-paracetamol-tablets'),
    scannedAt: '2026-12-21',
    status: 'identified',
    isDemo: true,
  },
  {
    id: 'demo-scan-2026-12-20-cetirizine',
    medicine: medicineById('demo-cetirizine-tablets'),
    scannedAt: '2026-12-20',
    status: 'needs-review',
    isDemo: true,
  },
  {
    id: 'demo-scan-2026-12-18-ibuprofen',
    medicine: medicineById('demo-ibuprofen-tablets'),
    scannedAt: '2026-12-18',
    status: 'identified',
    isDemo: true,
  },
  {
    id: 'demo-scan-2026-12-15-omeprazole',
    medicine: medicineById('demo-omeprazole-capsules'),
    scannedAt: '2026-12-15',
    status: 'identified',
    isDemo: true,
  },
  {
    id: 'demo-scan-2026-12-12-vitamin-d',
    medicine: medicineById('demo-vitamin-d-tablets'),
    scannedAt: '2026-12-12',
    status: 'needs-review',
    isDemo: true,
  },
  {
    id: 'demo-scan-2026-12-10-paracetamol',
    medicine: medicineById('demo-paracetamol-tablets'),
    scannedAt: '2026-12-10',
    status: 'identified',
    isDemo: true,
  },
  {
    id: 'demo-scan-2026-12-08-ibuprofen',
    medicine: medicineById('demo-ibuprofen-tablets'),
    scannedAt: '2026-12-08',
    status: 'identified',
    isDemo: true,
  },
  {
    id: 'demo-scan-2026-12-05-omeprazole',
    medicine: medicineById('demo-omeprazole-capsules'),
    scannedAt: '2026-12-05',
    status: 'identified',
    isDemo: true,
  },
];

/**
 * Demo reminders exist only so the "active reminders" statistic can be
 * derived from data. They carry no schedule or dosage information.
 */
const demoReminders: DemoReminder[] = [
  { id: 'demo-reminder-1', medicineId: 'demo-paracetamol-tablets', active: true, isDemo: true },
  { id: 'demo-reminder-2', medicineId: 'demo-omeprazole-capsules', active: true, isDemo: true },
  { id: 'demo-reminder-3', medicineId: 'demo-cetirizine-tablets', active: false, isDemo: true },
];

/** Most recent demo scans for the dashboard list. */
export function getDemoRecentScans(limit = 4): DemoScan[] {
  return demoScans.slice(0, limit);
}

/** Latest demo scan for a medicine id, or undefined when not demo data. */
export function getDemoScanByMedicineId(medicineId: string): DemoScan | undefined {
  return demoScans.find((scan) => scan.medicine.id === medicineId);
}

export interface DemoStats {
  totalScans: number;
  savedMedicines: number;
  activeReminders: number;
  isDemo: true;
}

/**
 * Dashboard statistics derived from the demo dataset above, so the
 * numbers always agree with the recent-scans list. Demonstration data
 * only — real user data is not connected yet.
 */
export function getDemoStats(): DemoStats {
  return {
    totalScans: demoScans.length,
    savedMedicines: demoMedicines.filter((medicine) => medicine.saved).length,
    activeReminders: demoReminders.filter((reminder) => reminder.active).length,
    isDemo: true,
  };
}

/** Human-readable label for a demo identification status. */
export function demoStatusLabel(status: DemoIdentificationStatus): string {
  return status === 'identified' ? 'Identified' : 'Needs review';
}

/** Format an ISO demo date for display, e.g. "21 Dec 2026". */
export function formatDemoScanDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
