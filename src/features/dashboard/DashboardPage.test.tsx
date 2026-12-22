import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import {
  demoStatusLabel,
  formatDemoScanDate,
  getDemoRecentScans,
  getDemoStats,
} from '../../data/demo/demoData';
import { MedicineDetailPage } from '../medicines/MedicineDetailPage';
import { DashboardPage } from './DashboardPage';

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/scanner" element={<h1>Scanner</h1>} />
        <Route path="/medicines" element={<h1>My Medicines</h1>} />
        <Route path="/medicines/:id" element={<MedicineDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  it('renders the welcome section with both calls to action', () => {
    renderDashboard();

    expect(
      screen.getByRole('heading', { level: 1, name: /welcome to medassist ar/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /scan a medicine/i })).toHaveAttribute(
      'href',
      '/scanner',
    );
    expect(screen.getByRole('link', { name: /explore medicines/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
  });

  it('scanner hero card explains scanning and links to /scanner', () => {
    renderDashboard();

    const hero = screen.getByRole('region', { name: /scan a medicine package/i });
    expect(within(hero).getByText(/point the camera at the box/i)).toBeInTheDocument();
    expect(within(hero).getByRole('link', { name: /scan medicine/i })).toHaveAttribute(
      'href',
      '/scanner',
    );
  });

  it('navigates to the scanner when the main call to action is clicked', () => {
    renderDashboard();

    fireEvent.click(screen.getByRole('link', { name: /scan a medicine/i }));
    expect(screen.getByRole('heading', { name: 'Scanner' })).toBeInTheDocument();
  });

  it('quick actions link to scanner, medicines, AR and reminders', () => {
    renderDashboard();

    const section = screen.getByRole('region', { name: /quick actions/i });
    const expected: Array<[RegExp, string]> = [
      [/scan medicine/i, '/scanner'],
      [/my medicines/i, '/medicines'],
      [/ar guide/i, '/ar'],
      [/reminders/i, '/reminders'],
    ];
    for (const [name, href] of expected) {
      expect(within(section).getByRole('link', { name })).toHaveAttribute('href', href);
    }
  });

  it('recent scans show labelled demo medicines with detail links', () => {
    renderDashboard();

    const section = screen.getByRole('region', { name: /recent scans/i });
    expect(within(section).getByText(/demonstration data/i)).toBeInTheDocument();
    expect(within(section).getByText(/these are not your scans/i)).toBeInTheDocument();

    for (const scan of getDemoRecentScans(4)) {
      expect(
        within(section).getByRole('heading', { name: scan.medicine.brandName }),
      ).toBeInTheDocument();
      expect(within(section).getByText(new RegExp(scan.medicine.manufacturer))).toBeInTheDocument();
      expect(within(section).getByText(formatDemoScanDate(scan.scannedAt))).toBeInTheDocument();
      expect(within(section).getAllByText(demoStatusLabel(scan.status)).length).toBeGreaterThan(0);
      expect(
        within(section).getByRole('link', {
          name: new RegExp(`open details for ${scan.medicine.brandName}`, 'i'),
        }),
      ).toHaveAttribute('href', `/medicines/${scan.medicine.id}`);
    }
  });

  it('opening a recent scan shows its demo detail page', async () => {
    renderDashboard();
    const [first] = getDemoRecentScans(1);

    fireEvent.click(
      screen.getByRole('link', {
        name: new RegExp(`open details for ${first.medicine.brandName}`, 'i'),
      }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: first.medicine.brandName }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/demonstration data/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(new RegExp(first.medicine.manufacturer)).length).toBeGreaterThan(0);
    // Demo scan date is secondary metadata (PROMPT 09): expand to see it.
    fireEvent.click(screen.getByRole('button', { name: /record metadata/i }));
    expect(screen.getByText(formatDemoScanDate(first.scannedAt))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to my medicines/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
  });

  it('statistics match the demo selectors and are labelled as demonstration data', () => {
    renderDashboard();
    const stats = getDemoStats();

    const section = screen.getByRole('region', { name: 'Your activity' });
    expect(within(section).getByText(/demonstration data/i)).toBeInTheDocument();
    expect(within(section).getByText(/separate from your own activity below/i)).toBeInTheDocument();
    // Personal stats are a separate, labelled section (PROMPT 12).
    const personal = screen.getByRole('region', { name: /your personal activity/i });
    expect(within(personal).getByText(/local data — this device only/i)).toBeInTheDocument();
    expect(within(section).getByText(String(stats.totalScans))).toBeInTheDocument();
    expect(within(section).getByText(String(stats.savedMedicines))).toBeInTheDocument();
    expect(within(section).getByText(String(stats.activeReminders))).toBeInTheDocument();
    for (const label of ['Total scans', 'Saved medicines', 'Active reminders']) {
      expect(within(section).getByRole('heading', { name: label })).toBeInTheDocument();
    }
  });

  it('safety section tells users to verify packaging and consult a professional', () => {
    renderDashboard();

    const section = screen.getByRole('region', { name: /stay safe/i });
    expect(within(section).getByText(/always verify the packaging/i)).toBeInTheDocument();
    expect(
      within(section).getByText(/expiry date printed on the physical box/i),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/consult a qualified healthcare professional or pharmacist/i),
    ).toBeInTheDocument();
    expect(within(section).getByText(/does not diagnose/i)).toBeInTheDocument();
  });
});

describe('MedicineDetailPage demo integration', () => {
  it('unknown id keeps the honest no-data state', async () => {
    render(
      <MemoryRouter initialEntries={['/medicines/unknown-xyz']}>
        <Routes>
          <Route path="/medicines/:id" element={<MedicineDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Medicine details' })).toBeInTheDocument();
    expect(await screen.findByText(/unknown medicine/i)).toBeInTheDocument();
    expect(screen.getByText('unknown-xyz')).toBeInTheDocument();
    expect(screen.getByText(/no medicine data exists for this id/i)).toBeInTheDocument();
  });
});
