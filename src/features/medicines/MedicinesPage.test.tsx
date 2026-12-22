import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { demoMedicines } from '../../data/demo/demoMedicines';
import {
  DemoMedicineService,
  type MedicineSearchParams,
  type MedicineService,
} from '../../services/medicineService';
import type { Medicine } from '../../types/medicine';
import { MedicineDetailPage } from './MedicineDetailPage';
import { MedicinesPage } from './MedicinesPage';

const service = new DemoMedicineService({ delayMs: 0 });

function renderCatalog(catalogService: MedicineService = service) {
  return render(
    <MemoryRouter initialEntries={['/medicines']}>
      <Routes>
        <Route path="/medicines" element={<MedicinesPage service={catalogService} />} />
        <Route path="/medicines/:id" element={<MedicineDetailPage service={catalogService} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('MedicinesPage catalog', () => {
  it('renders the heading, demonstration notice, count and demo-labelled cards', async () => {
    renderCatalog();

    expect(screen.getByRole('heading', { level: 1, name: 'My Medicines' })).toBeInTheDocument();
    expect(screen.getByText(/demonstration data/i)).toBeInTheDocument();
    expect(screen.getByText(/fictitious demonstration records only/i)).toBeInTheDocument();

    expect(await screen.findByText(`${demoMedicines.length} medicines found`)).toBeInTheDocument();
    for (const medicine of demoMedicines) {
      expect(screen.getByRole('heading', { name: medicine.brandName })).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: `View details for ${medicine.brandName}` }),
      ).toHaveAttribute('href', `/medicines/${medicine.id}`);
    }
    expect(screen.getAllByText('Demo').length).toBe(demoMedicines.length);
    expect(screen.getAllByText('Demo record').length).toBe(demoMedicines.length);
  });

  it('typing in search filters by brand, generic and ingredient', async () => {
    renderCatalog();
    await screen.findByText(`${demoMedicines.length} medicines found`);

    const search = screen.getByLabelText(/search medicines/i);
    fireEvent.change(search, { target: { value: 'paran' } });
    expect(await screen.findByText('1 medicine found')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ParaNova' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'IbuAtlas' })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'cetirizine hydrochloride' } });
    expect(await screen.findByRole('heading', { name: 'CetraGen' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'ParaNova' })).not.toBeInTheDocument();
  });

  it('form filter narrows the catalog', async () => {
    renderCatalog();
    await screen.findByText(`${demoMedicines.length} medicines found`);

    fireEvent.click(screen.getByRole('button', { name: /filter by form/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Syrup' }));

    expect(await screen.findByText('2 medicines found')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'AmoxiCare' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'LoraGen' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'ParaNova' })).not.toBeInTheDocument();
  });

  it('empty search shows an empty state and clearing restores the catalog', async () => {
    renderCatalog();
    await screen.findByText(`${demoMedicines.length} medicines found`);

    fireEvent.change(screen.getByLabelText(/search medicines/i), {
      target: { value: 'zzz-no-match' },
    });

    expect(await screen.findByText(/no medicines found/i)).toBeInTheDocument();
    expect(screen.getByText('0 medicines found')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /clear search and filters/i }));
    expect(await screen.findByText(`${demoMedicines.length} medicines found`)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ParaNova' })).toBeInTheDocument();
  });

  it('opening a card shows the medicine detail page', async () => {
    renderCatalog();
    await screen.findByText(`${demoMedicines.length} medicines found`);

    fireEvent.click(screen.getByRole('link', { name: 'View details for ParaNova' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'ParaNova' })).toBeInTheDocument();
    expect(screen.getAllByText(/demonstration data/i).length).toBeGreaterThan(0);
  });

  it('shows an error state with retry when the service fails', async () => {
    let attempts = 0;
    const flakyService: MedicineService = {
      listMedicines: () => service.listMedicines(),
      searchMedicines: (params: MedicineSearchParams): Promise<Medicine[]> => {
        attempts += 1;
        if (attempts === 1) return Promise.reject(new Error('boom'));
        return service.searchMedicines(params);
      },
      getMedicineById: (id) => service.getMedicineById(id),
      getMedicineByBarcode: (barcode) => service.getMedicineByBarcode(barcode),
      listForms: () => service.listForms(),
    };
    renderCatalog(flakyService);

    expect(await screen.findByText(/could not load the catalog/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText(`${demoMedicines.length} medicines found`)).toBeInTheDocument();
    expect(within(document.body).getByRole('heading', { name: 'ParaNova' })).toBeInTheDocument();
  });
});
