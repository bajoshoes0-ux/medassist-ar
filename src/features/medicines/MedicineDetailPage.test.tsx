import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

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

function fixture(overrides: Partial<Medicine> = {}): Medicine {
  return {
    id: 'fixture-medicine',
    brandName: 'FixtureBrand',
    genericName: 'Fixturegeneric',
    manufacturer: 'Fixture Manufacturer',
    activeIngredients: ['Fixturegeneric'],
    form: 'Tablet',
    strength: '10 mg',
    barcode: '2001000000999',
    warnings: [],
    storageInstructions: [],
    sourceName: 'Fixture source',
    verificationStatus: 'unverified',
    ...overrides,
  };
}

function serviceWith(medicine: Medicine): MedicineService {
  return new DemoMedicineService({ medicines: [medicine], delayMs: 0 });
}

describe('MedicineDetailPage', () => {
  it('shows demo record fields with demo labelling and source attribution', async () => {
    renderDetail('demo-paracetamol-tablets');

    expect(await screen.findByRole('heading', { level: 1, name: 'ParaNova' })).toBeInTheDocument();
    expect(screen.getAllByText(/demonstration data/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Demo record').length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /fictitious record for demonstration — not a real product, not medical information/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Paracetamol/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/NovaCare Laboratories/).length).toBeGreaterThan(0);
    expect(screen.getByText('Tablet')).toBeInTheDocument();
    expect(screen.getByText('Packaging strength')).toBeInTheDocument();
    expect(screen.getByText('500 mg')).toBeInTheDocument();
    expect(
      screen.getByText(/strength printed on the packaging — not an instruction/i),
    ).toBeInTheDocument();
    expect(screen.getByText(EXAMPLE_DEMO_BARCODE)).toBeInTheDocument();
    expect(
      screen.getAllByText(/MedAssist AR demonstration dataset \(fictitious records\)/).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Not verified / no verification date')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to my medicines/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
    expect(screen.getByRole('link', { name: /back to catalog/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
    expect(screen.getByRole('link', { name: /scan another medicine/i })).toHaveAttribute(
      'href',
      '/scanner',
    );
    expect(screen.getByRole('link', { name: /view in ar/i })).toHaveAttribute(
      'href',
      '/ar?medicine=demo-paracetamol-tablets',
    );
    // Safety guidance is visible without expanding anything.
    expect(screen.getByRole('heading', { name: /safety guidance/i })).toBeInTheDocument();
    expect(
      screen.getByText(/cannot say whether a medicine is safe or right for you/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/does not advise starting or stopping/i)).toBeInTheDocument();
  });

  it('demo warnings and storage show explicit uncertainty, never invented text', async () => {
    renderDetail('demo-paracetamol-tablets');
    await screen.findByRole('heading', { level: 1, name: 'ParaNova' });

    expect(
      screen.getByText(
        /no verified warnings in this record\. this does not mean the medicine has no warnings\. check the packaging leaflet and ask a pharmacist or healthcare professional\./i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /no verified storage instructions in this record\. this does not mean the medicine has no storage requirements\./i,
      ),
    ).toBeInTheDocument();
  });

  it('missing strength shows "Not available in this record" instead of being inferred', async () => {
    renderDetail('demo-vitamin-d-tablets');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'VitaNova D' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Not available in this record').length).toBeGreaterThan(0);
  });

  it('missing ingredients, barcode, source link and date are honest empty states', async () => {
    const medicine = fixture({
      activeIngredients: [],
      strength: undefined,
      barcode: undefined,
      sourceUrl: undefined,
      lastVerifiedAt: undefined,
    });
    renderDetail(medicine.id, serviceWith(medicine));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'FixtureBrand' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no active ingredients are listed in this record/i),
    ).toBeInTheDocument();
    // Strength, barcode, ingredients and source link all report absence.
    expect(screen.getAllByText(/not available in this record/i).length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByRole('link', { name: /view source/i })).not.toBeInTheDocument();
    expect(screen.getByText('Not verified / no verification date')).toBeInTheDocument();
  });

  it('unverified records hide any warnings/storage text and explain the uncertainty', async () => {
    const medicine = fixture({
      warnings: ['Unverified warning text that must not be shown.'],
      storageInstructions: ['Unverified storage text that must not be shown.'],
    });
    renderDetail(medicine.id, serviceWith(medicine));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'FixtureBrand' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Unverified').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/has not been checked against a verified source/i).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText('Unverified warning text that must not be shown.'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Unverified storage text that must not be shown.'),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/no verified warnings in this record/i)).toBeInTheDocument();
    expect(
      screen.getByText(/no verified storage instructions in this record/i),
    ).toBeInTheDocument();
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

  it('shows a loading state while the record is being fetched', () => {
    const pendingService: MedicineService = {
      listMedicines: vi.fn(async () => []),
      searchMedicines: vi.fn(async () => []),
      getMedicineById: vi.fn(() => new Promise<Medicine | null>(() => {})),
      getMedicineByBarcode: vi.fn(async () => null),
      listForms: vi.fn(async () => []),
    };
    renderDetail('fixture-medicine', pendingService);

    expect(screen.getByRole('status')).toHaveTextContent(/loading medicine/i);
    expect(screen.getByRole('heading', { level: 1, name: 'Medicine details' })).toBeInTheDocument();
  });

  it('verified records show sourced warnings, storage, source link and date, attributed', async () => {
    const verified = fixture({
      id: 'verified-example',
      brandName: 'VerifiedBrand',
      warnings: ['Example verified warning from the source.'],
      storageInstructions: ['Example verified storage instruction from the source.'],
      sourceName: 'Example official source',
      sourceUrl: 'https://example.com/source',
      lastVerifiedAt: '2026-12-01',
      verificationStatus: 'verified',
    });
    renderDetail('verified-example', serviceWith(verified));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'VerifiedBrand' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Verified').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/checked against the source named on this page/i).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/does not mean the medicine is safe or right for you/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Example verified warning from the source.')).toBeInTheDocument();
    expect(
      screen.getByText('Example verified storage instruction from the source.'),
    ).toBeInTheDocument();
    // Attribution under both verified lists, plus the source section.
    expect(screen.getAllByText(/from source: example official source/i)).toHaveLength(2);
    expect(screen.getAllByText(/last verified 1 Dec 2026/i).length).toBeGreaterThan(0);
    expect(screen.getByText('1 Dec 2026')).toBeInTheDocument();
    const sourceLink = screen.getByRole('link', { name: /view source/i });
    expect(sourceLink).toHaveAttribute('href', 'https://example.com/source');
    expect(sourceLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByText(/no verified warnings in this record/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/fictitious record for demonstration/i)).not.toBeInTheDocument();
  });

  it('verified records with empty lists say none are listed, not that none exist', async () => {
    const verified = fixture({
      verificationStatus: 'verified',
      sourceName: 'Example official source',
      lastVerifiedAt: '2026-12-01',
    });
    renderDetail(verified.id, serviceWith(verified));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'FixtureBrand' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /no warnings are listed in the verified source for this record\. this does not mean the medicine has no warnings/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /no storage instructions are listed in the verified source for this record\. this does not mean the medicine has no storage requirements/i,
      ),
    ).toBeInTheDocument();
  });

  it('never renders a non-http(s) sourceUrl as a link (PROMPT 13 security)', async () => {
    const medicine = fixture({ sourceUrl: 'javascript:alert(1)' });
    renderDetail(medicine.id, serviceWith(medicine));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'FixtureBrand' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /view source/i })).not.toBeInTheDocument();
  });

  it('expandable sections toggle with aria-expanded and keep safety visible', async () => {
    renderDetail('demo-paracetamol-tablets');
    await screen.findByRole('heading', { level: 1, name: 'ParaNova' });

    const metadataToggle = screen.getByRole('button', { name: /record metadata/i });
    expect(metadataToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('demo-paracetamol-tablets')).not.toBeInTheDocument();

    metadataToggle.focus();
    expect(metadataToggle).toHaveFocus();
    fireEvent.click(metadataToggle);
    expect(metadataToggle).toHaveAttribute('aria-expanded', 'true');
    const panelId = metadataToggle.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    const panel = document.getElementById(panelId as string);
    expect(panel).not.toBeNull();
    expect(within(panel as HTMLElement).getByText('demo-paracetamol-tablets')).toBeInTheDocument();

    fireEvent.click(metadataToggle);
    expect(metadataToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('demo-paracetamol-tablets')).not.toBeInTheDocument();

    const howToReadToggle = screen.getByRole('button', { name: /how to read this page/i });
    fireEvent.click(howToReadToggle);
    expect(howToReadToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/trust the packaging/i)).toBeInTheDocument();
  });
});
