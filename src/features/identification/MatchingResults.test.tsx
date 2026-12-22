/**
 * Matching results UI tests (PROMPT 08): candidates, reasons,
 * differences, verification badges, manual selection + packaging gate,
 * "None of these" guidance, preserved original OCR. Results come from
 * the real engine over the demo catalog.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { demoMedicines } from '../../data/demo/demoMedicines';
import { identifyMedicine, type MedicineIdentificationInput } from '../../services/matching';
import { MatchingResults } from './MatchingResults';

function renderResults(input: MedicineIdentificationInput) {
  const result = identifyMedicine(demoMedicines, input);
  render(
    <MemoryRouter>
      <MatchingResults result={result} />
    </MemoryRouter>,
  );
  return result;
}

describe('MatchingResults', () => {
  it('multiple matches: candidates, reasons, differences, badges, manual selection + gate', () => {
    const result = renderResults({ manufacturerCandidate: 'NovaCare Laboratories' });
    expect(result.status).toBe('multiple_matches');
    expect(screen.getByText(/multiple possible matches/i)).toBeInTheDocument();
    expect(screen.getByText(/not an authoritative record/i)).toBeInTheDocument();
    // Candidates with reasons and demo verification badges.
    expect(screen.getByText('ParaNova', { selector: 'label' })).toBeInTheDocument();
    expect(screen.getByText('VitaNova D', { selector: 'label' })).toBeInTheDocument();
    expect(screen.getAllByText(/manufacturer matches exactly/i).length).toBeGreaterThan(1);
    expect(screen.getAllByText('Demo record').length).toBeGreaterThan(1);
    // Differences comparison table.
    expect(screen.getByText(/differences compared/i)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Field' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Verification status' })).toBeInTheDocument();
    expect(screen.getAllByText(/not authoritative, not a real product/i).length).toBeGreaterThan(0);
    // Nothing pre-selected, no confidence shown.
    expect(screen.queryByText(/match confidence|probability/i)).not.toBeInTheDocument();
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
    expect(screen.queryByRole('button', { name: /view details/i })).not.toBeInTheDocument();

    // Manual selection still requires packaging confirmation.
    fireEvent.click(screen.getByRole('radio', { name: /paranova/i }));
    expect(screen.getByRole('button', { name: /view details/i })).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/i compared the name, manufacturer/i));
    expect(screen.getByRole('link', { name: /view details for paranova/i })).toHaveAttribute(
      'href',
      '/medicines/demo-paracetamol-tablets',
    );
  });

  it('uncertain barcode-only result keeps the gate and honest wording', () => {
    renderResults({ barcode: '2001000000012' });
    expect(screen.getByText(/uncertain match/i)).toBeInTheDocument();
    expect(screen.getAllByText(/barcode matches exactly/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/does not prove medicine identity/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /view details/i })).toBeDisabled();
  });

  it('matched result says matched is not verification and shows corrected inputs + original OCR', () => {
    const ocrText = 'ParaNova\nNovaCare Laboratories\n500 mg';
    renderResults({
      ocrText,
      correctedProductName: 'ParaNova',
      manufacturerCandidate: 'NovaCare Laboratories',
      strengthCandidate: '500 mg',
    });
    expect(screen.getByText(/this is not verification/i)).toBeInTheDocument();
    expect(screen.getByText('Details compared')).toBeInTheDocument();
    expect(screen.getByText('Corrected product name')).toBeInTheDocument();
    expect(screen.getByText(/original ocr text \(preserved verbatim\)/i)).toBeInTheDocument();
    expect(screen.getByText(/paranova\s+novacare laboratories\s+500 mg/i)).toBeInTheDocument();
  });

  it('“None of these” gives verify-packaging / browse / pharmacist guidance', () => {
    renderResults({ manufacturerCandidate: 'NovaCare Laboratories' });
    fireEvent.click(screen.getByRole('button', { name: /none of these/i }));
    expect(screen.getByText(/not confirmed as your product/i)).toBeInTheDocument();
    expect(screen.getByText(/physical packaging/i)).toBeInTheDocument();
    expect(screen.getByText(/ask a pharmacist/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse catalog/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
    expect(screen.queryByRole('link', { name: /view details/i })).not.toBeInTheDocument();
  });

  it('not_found shows no candidate and browse guidance', () => {
    renderResults({ correctedProductName: 'ZzzNoSuchMedicine' });
    expect(screen.getByText(/no match found/i)).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse catalog/i })).toBeInTheDocument();
  });
});
