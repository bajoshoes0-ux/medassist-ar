/**
 * OCR panel + scanner mode tests (PROMPT 07) — Tesseract is mocked via
 * injected recognizer/preparation; no network, no canvas decoding.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: class {
    static listVideoInputDevices = vi.fn(async () => []);
    decodeFromConstraints = vi.fn(async () => ({ stop: vi.fn() }));
  },
}));

import { DemoMedicineService } from '../../../services/medicineService';
import { ScannerPage } from '../ScannerPage';
import { OcrPanel } from './OcrPanel';
import type { OcrSubmission } from './ocrTypes';

const OCR_TEXT = 'ParaNova\nActive ingredient: Paracetamol\nNovaCare Laboratories\n500 mg';

function mockPrepare() {
  return vi.fn(async (file: File) => ({
    image: file,
    width: 800,
    height: 600,
    preprocessed: true,
    quality: { brightness: 140, contrast: 60, hints: [] },
  }));
}

beforeEach(() => {
  let counter = 0;
  URL.createObjectURL = vi.fn(() => `blob:preview-${counter++}`);
  URL.revokeObjectURL = vi.fn();
});

function uploadImage(name = 'packaging.png') {
  const file = new File(['fake-image'], name, { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('Upload packaging image'), {
    target: { files: [file] },
  });
  return file;
}

describe('OcrPanel', () => {
  it('upload → preview → run → editable fields → submit to identification engine', async () => {
    const recognize = vi.fn(async (_image, _langs, onProgress) => {
      onProgress({ status: 'recognizing text', progress: 1 });
      return { text: OCR_TEXT, confidence: 88 };
    });
    const submissions: OcrSubmission[] = [];
    render(
      <MemoryRouter>
        <OcrPanel
          service={new DemoMedicineService({ delayMs: 0 })}
          recognize={recognize}
          prepare={mockPrepare()}
          onSubmission={(submission) => submissions.push(submission)}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/does not verify a medicine/i)).toBeInTheDocument();
    expect(screen.getByText(/not uploaded/i)).toBeInTheDocument();
    expect(screen.getByText(/first OCR run the OCR engine/i)).toBeInTheDocument();

    uploadImage();
    expect(screen.getByAltText('Selected medicine packaging')).toBeInTheDocument();
    expect(screen.getByText('packaging.png')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Run OCR' }));
    expect(await screen.findByLabelText(/corrected text/i)).toHaveValue(OCR_TEXT);
    expect(screen.getByText(/raw ocr text \(verbatim\)/i)).toBeInTheDocument();
    // Default languages eng+fra are passed to the recognizer.
    expect(recognize).toHaveBeenCalledWith(expect.anything(), ['eng', 'fra'], expect.any(Function));
    expect(screen.getByLabelText(/product name/i)).toHaveValue('ParaNova');
    expect(screen.getByLabelText(/manufacturer/i)).toHaveValue('NovaCare Laboratories');
    expect(screen.getByLabelText(/active ingredients/i)).toHaveValue('Paracetamol');
    expect(screen.getByLabelText(/strength \(text found\)/i)).toHaveValue('500 mg');
    expect(screen.getAllByText('Unverified').length).toBeGreaterThanOrEqual(5);

    // User correction flows into the typed submission payload.
    fireEvent.change(screen.getByLabelText(/corrected text/i), {
      target: { value: `${OCR_TEXT}\n20 tablets` },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit corrected info/i }));

    // PROMPT 08 engine: brand + manufacturer + ingredient + strength
    // corroborate, so the status is matched — still not verification.
    expect(await screen.findByText(/identification results/i)).toBeInTheDocument();
    expect(
      screen.getByText(/one catalog record matches — this is not verification/i),
    ).toBeInTheDocument();
    expect(screen.getByText('ParaNova', { selector: 'label' })).toBeInTheDocument();
    expect(screen.getByText(/brand matches corrected name/i)).toBeInTheDocument();
    expect(screen.getByText(/manufacturer matches exactly/i)).toBeInTheDocument();
    expect(screen.getByText(/demo catalog is fictitious/i)).toBeInTheDocument();
    expect(screen.getByText(/original ocr text \(preserved verbatim\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/match confidence|probability/i)).not.toBeInTheDocument();
    expect(submissions).toHaveLength(1);
    expect(submissions[0].originalText).toBe(OCR_TEXT);
    expect(submissions[0].correctedText).toContain('20 tablets');
    expect(submissions[0].candidates.productName).toBe('ParaNova');
    expect(submissions[0].candidates.activeIngredients).toEqual(['Paracetamol']);

    // Single candidate is pre-selected for comparison; the detail link
    // still stays gated behind packaging confirmation.
    expect(screen.getByRole('radio', { name: /paranova/i })).toBeChecked();
    expect(screen.getByRole('button', { name: /view details/i })).toBeDisabled();
    expect(screen.queryByRole('link', { name: /view details/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/i compared the name, manufacturer/i));
    expect(screen.getByRole('link', { name: /view details for paranova/i })).toHaveAttribute(
      'href',
      '/medicines/demo-paracetamol-tablets',
    );
  });

  it('language selection passes the chosen languages (Arabic opt-in)', async () => {
    const recognize = vi.fn(async () => ({ text: 'ParaNova', confidence: 70 }));
    render(
      <MemoryRouter>
        <OcrPanel recognize={recognize} prepare={mockPrepare()} />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText(/english \(eng\)/i)).toBeChecked();
    expect(screen.getByLabelText(/french \(fra\)/i)).toBeChecked();
    expect(screen.getByLabelText(/arabic \(ara\)/i)).not.toBeChecked();
    expect(screen.getByText(/arabic ocr is often poor/i)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/arabic \(ara\)/i));
    fireEvent.click(screen.getByLabelText(/english \(eng\)/i));
    uploadImage();
    fireEvent.click(screen.getByRole('button', { name: 'Run OCR' }));
    await waitFor(() => expect(recognize).toHaveBeenCalled());
    expect((recognize.mock.calls[0] as unknown[])[1]).toEqual(['fra', 'ara']);
  });

  it('empty OCR shows tips, manual typing and retry', async () => {
    const recognize = vi
      .fn()
      .mockResolvedValueOnce({ text: '   ', confidence: 0 })
      .mockResolvedValueOnce({ text: OCR_TEXT, confidence: 80 });
    render(
      <MemoryRouter>
        <OcrPanel recognize={recognize} prepare={mockPrepare()} />
      </MemoryRouter>,
    );
    uploadImage();
    fireEvent.click(screen.getByRole('button', { name: 'Run OCR' }));
    expect(await screen.findByText(/no text could be read/i)).toBeInTheDocument();
    expect(screen.getByText(/fill the frame/i)).toBeInTheDocument();
    // Manual typing is still possible.
    expect(screen.getByLabelText(/corrected text/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry OCR' }));
    expect(await screen.findByLabelText(/product name/i)).toHaveValue('ParaNova');
  });

  it('OCR failure shows a distinct retry state and keeps manual entry', async () => {
    const recognize = vi
      .fn()
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce({ text: OCR_TEXT, confidence: 80 });
    render(
      <MemoryRouter>
        <OcrPanel recognize={recognize} prepare={mockPrepare()} />
      </MemoryRouter>,
    );
    uploadImage();
    fireEvent.click(screen.getByRole('button', { name: 'Run OCR' }));
    expect(await screen.findByText(/^OCR failed$/)).toBeInTheDocument();
    expect(screen.getByText(/check your connection/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/corrected text/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry OCR' }));
    expect(await screen.findByLabelText(/product name/i)).toHaveValue('ParaNova');
  });

  it('rejects unsupported and oversize files before OCR', () => {
    render(
      <MemoryRouter>
        <OcrPanel recognize={vi.fn()} prepare={mockPrepare()} />
      </MemoryRouter>,
    );
    const heic = new File(['x'], 'photo.heic', { type: 'image/heic' });
    fireEvent.change(screen.getByLabelText('Upload packaging image'), {
      target: { files: [heic] },
    });
    expect(screen.getByText(/not supported for ocr/i)).toBeInTheDocument();
    expect(screen.queryByAltText('Selected medicine packaging')).not.toBeInTheDocument();

    const big = new File([new Uint8Array(11 * 1024 * 1024)], 'big.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Upload packaging image'), {
      target: { files: [big] },
    });
    expect(screen.getByText(/the limit is 10\.0 MB/i)).toBeInTheDocument();
  });

  it('capture input uses the rear camera and remove revokes the preview', () => {
    render(
      <MemoryRouter>
        <OcrPanel recognize={vi.fn()} prepare={mockPrepare()} />
      </MemoryRouter>,
    );
    const capture = screen.getByLabelText('Capture packaging photo');
    expect(capture).toHaveAttribute('accept', 'image/*');
    expect(capture).toHaveAttribute('capture', 'environment');

    uploadImage();
    expect(screen.getByAltText('Selected medicine packaging')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /remove image/i }));
    expect(screen.queryByAltText('Selected medicine packaging')).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });
});

describe('ScannerPage OCR mode', () => {
  it('deep-links /scanner?mode=ocr and defaults to barcode', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/scanner?mode=ocr']}>
        <ScannerPage
          service={new DemoMedicineService({ delayMs: 0 })}
          checkCameraSupport={() => true}
          ocrRecognize={vi.fn(async () => ({ text: '', confidence: null }))}
          ocrPrepare={mockPrepare()}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('tab', { name: 'OCR text' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('button', { name: /upload an image/i })).toBeInTheDocument();
    expect(screen.queryByLabelText('Barcode value')).not.toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={['/scanner']}>
        <ScannerPage
          service={new DemoMedicineService({ delayMs: 0 })}
          checkCameraSupport={() => true}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('tab', { name: 'Barcode' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('Barcode value')).toBeInTheDocument();
    // Switching tabs opens OCR mode.
    fireEvent.click(screen.getByRole('tab', { name: 'OCR text' }));
    expect(await screen.findByRole('button', { name: /take a photo/i })).toBeInTheDocument();
  });
});
