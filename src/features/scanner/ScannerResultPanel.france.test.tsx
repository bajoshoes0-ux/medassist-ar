/**
 * French BDPM barcode flow: a CIP13 (3400…) scan resolves against the
 * French reference index (injected fake — no index fetch), stays
 * unverified / France-labelled, and immersive cards unlock only after
 * the packaging-comparison confirmation.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { DemoMedicineService } from '../../services/medicineService';
import type { MedicineDataProvider, MedicineSearchResult } from '../../services/providers';
import { isFrenchCipCode } from './barcode';
import { ScannerResultPanel } from './ScannerResultPanel';

const doliprane: MedicineSearchResult = {
  id: 'france-bdpm:3400935955838',
  brandName: 'DOLIPRANE 1000 mg, comprimé',
  genericName: '',
  manufacturer: 'OPELLA HEALTHCARE FRANCE',
  activeIngredients: ['PARACÉTAMOL 1000 mg'],
  form: 'comprimé',
  barcode: '3400935955838',
  description: 'plaquette(s) de 8 comprimé(s)',
  warnings: [],
  storageInstructions: [],
  sourceName: 'BDPM (ANSM) — France',
  sourceUrl: 'https://base-donnees-publique.medicaments.gouv.fr/telechargement',
  verificationStatus: 'unverified',
  provider: 'france-bdpm',
  providerName: 'BDPM (ANSM) — France',
  providerId: '3400935955838',
  retrievedAt: '2026-12-22T00:00:00.000Z',
  countryContext: 'France',
};

function fakeFrance(results: MedicineSearchResult[]): MedicineDataProvider {
  return {
    id: 'france-bdpm',
    name: 'BDPM (ANSM) — France',
    countryContext: 'France',
    attribution: 'BDPM, Licence Ouverte',
    available: true,
    searchByName: vi.fn(async () => []),
    searchByIngredient: vi.fn(async () => []),
    searchByBarcode: vi.fn(async () => results),
    getDetails: vi.fn(async () => ({ ...doliprane, providerLabelSections: [] })),
  };
}

describe('French CIP barcode flow', () => {
  it('recognises CIP13/CIP7 shapes only', () => {
    expect(isFrenchCipCode('3400935955838')).toBe(true);
    expect(isFrenchCipCode('3595583')).toBe(true);
    expect(isFrenchCipCode('2001000000012')).toBe(false);
  });

  it('shows the France record gated by confirmation, then immersive cards', async () => {
    render(
      <MemoryRouter>
        <ScannerResultPanel
          code={{ value: '3400935955838', format: 'EAN-13', source: 'camera' }}
          service={new DemoMedicineService({ delayMs: 0 })}
          franceProvider={fakeFrance([doliprane])}
          onScanAgain={vi.fn()}
          onReset={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/DOLIPRANE 1000 mg/)).toBeInTheDocument();
    expect(screen.getByText(/pas un enregistrement au Maroc/)).toBeInTheDocument();
    const immersiveButton = screen.getByRole('button', { name: /cartes immersives/i });
    expect(immersiveButton).toBeDisabled();

    fireEvent.click(screen.getByLabelText(/j’ai comparé le nom/i));
    expect(immersiveButton).toBeEnabled();
    fireEvent.click(immersiveButton);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getAllByText(/DOLIPRANE/).length).toBeGreaterThan(0);
  });

  it('unknown CIP code keeps unknown state with AMMPS manual link', async () => {
    render(
      <MemoryRouter>
        <ScannerResultPanel
          code={{ value: '3400999999999', format: 'EAN-13', source: 'manual' }}
          service={new DemoMedicineService({ delayMs: 0 })}
          franceProvider={fakeFrance([])}
          onScanAgain={vi.fn()}
          onReset={vi.fn()}
        />
      </MemoryRouter>,
    );
    expect(await screen.findByText(/unknown product/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /check ammps/i })).toHaveAttribute(
      'href',
      'https://ammps.gov.ma/recherche-medicaments',
    );
  });
});
