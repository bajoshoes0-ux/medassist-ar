import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { EXAMPLE_DEMO_BARCODE } from '../../data/demo/demoMedicines';
import { DemoMedicineService, type MedicineService } from '../../services/medicineService';
import type { Medicine } from '../../types/medicine';
import { MedicineDetailPage } from './MedicineDetailPage';

const service = new DemoMedicineService({ delayMs: 0 });

function renderDetail(id: string, detailService: MedicineService = service) {
  return render(
    <MemoryRouter initialEntries={[`/medicines/${id}`]}>
      <Routes>
        <Route path="/medicines/:id" element={<MedicineDetailPage service={detailService} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('MedicineDetailPage', () => {
  it('shows demo record fields with demo labelling and source attribution', async () => {
    renderDetail('demo-paracetamol-tablets');

    expect(await screen.findByRole('heading', { level: 1, name: 'ParaNova' })).toBeInTheDocument();
    expect(screen.getAllByText(/demonstration data/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Demo record').length).toBeGreaterThan(0);
    expect(screen.getByText(/fictitious example record/i)).toBeInTheDocument();
    expect(screen.getAllByText('Paracetamol').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/NovaCare Laboratories/).length).toBeGreaterThan(0);
    expect(screen.getByText('Tablet')).toBeInTheDocument();
    expect(screen.getByText('500 mg')).toBeInTheDocument();
    expect(screen.getByText(EXAMPLE_DEMO_BARCODE)).toBeInTheDocument();
    expect(
      screen.getByText(/MedAssist AR demonstration dataset \(fictitious records\)/),
    ).toBeInTheDocument();
    expect(screen.getByText('Not verified')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to my medicines/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
  });

  it('demo warnings and storage show honest not-verified states, never invented text', async () => {
    renderDetail('demo-paracetamol-tablets');
    await screen.findByRole('heading', { level: 1, name: 'ParaNova' });

    expect(
      screen.getByText(
        /warnings not verified for this record — check packaging \/ ask a pharmacist/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /storage instructions not verified for this record — check packaging \/ ask a pharmacist/i,
      ),
    ).toBeInTheDocument();
  });

  it('missing strength shows "Not available" instead of being inferred', async () => {
    renderDetail('demo-vitamin-d-tablets');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'VitaNova D' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Not available')).toBeInTheDocument();
  });

  it('unknown id shows the unknown-product state with catalog and scan actions', async () => {
    renderDetail('unknown-xyz');

    expect(await screen.findByText(/unknown medicine/i)).toBeInTheDocument();
    expect(screen.getByText('unknown-xyz')).toBeInTheDocument();
    expect(screen.getByText(/no medicine data exists for this id/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to catalog/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
    expect(screen.getByRole('link', { name: /scan a medicine/i })).toHaveAttribute(
      'href',
      '/scanner',
    );
  });

  it('verified records show their sourced warnings, storage and source link', async () => {
    const verified: Medicine = {
      id: 'verified-example',
      brandName: 'VerifiedBrand',
      genericName: 'Examplegeneric',
      manufacturer: 'Example Manufacturer',
      activeIngredients: ['Examplegeneric'],
      form: 'Tablet',
      strength: '10 mg',
      warnings: ['Example verified warning from the source.'],
      storageInstructions: ['Example verified storage instruction from the source.'],
      sourceName: 'Example official source',
      sourceUrl: 'https://example.com/source',
      lastVerifiedAt: '2026-12-01',
      verificationStatus: 'verified',
    };
    const verifiedService = new DemoMedicineService({ medicines: [verified], delayMs: 0 });
    renderDetail('verified-example', verifiedService);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'VerifiedBrand' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Verified').length).toBeGreaterThan(0);
    expect(screen.getByText('Example verified warning from the source.')).toBeInTheDocument();
    expect(
      screen.getByText('Example verified storage instruction from the source.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view source/i })).toHaveAttribute(
      'href',
      'https://example.com/source',
    );
    expect(screen.queryByText(/not verified for this record/i)).not.toBeInTheDocument();
  });
});
