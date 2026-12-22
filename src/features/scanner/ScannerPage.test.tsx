/**
 * Scanner page tests (PROMPT 06) — ZXing and the camera are mocked;
 * no physical camera is involved. Lookup runs against the real demo
 * catalog service with zero simulated delay.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { BarcodeFormat } from '@zxing/library';

import { barcodeFormatLabel } from './scannerFormats';

vi.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: class {
    static listVideoInputDevices = vi.fn(async () => []);
    decodeFromConstraints = vi.fn(async () => ({ stop: vi.fn() }));
  },
}));

import { DemoMedicineService } from '../../services/medicineService';
import { ScannerPage } from './ScannerPage';
import type { BarcodeReaderLike, DecodeCallback } from './useBarcodeScanner';

function mockReader({ failWith }: { failWith?: Error } = {}) {
  const controlsStop = vi.fn();
  let callback: DecodeCallback | undefined;
  const reader: BarcodeReaderLike = {
    decodeFromConstraints: vi.fn(async (_constraints, _video, cb) => {
      if (failWith) throw failWith;
      callback = cb;
      return { stop: controlsStop };
    }),
    listVideoInputDevices: vi.fn(async () => []),
    formatLabel: (format: number) => barcodeFormatLabel(format),
  };
  return {
    createReader: () => reader,
    controlsStop,
    emit: (value: string) =>
      act(() => {
        callback?.(
          { getText: () => value, getBarcodeFormat: () => BarcodeFormat.EAN_13 },
          undefined,
          { stop: controlsStop },
        );
      }),
  };
}

function renderScanner({
  reader = mockReader(),
  supported = true,
}: {
  reader?: ReturnType<typeof mockReader>;
  supported?: boolean;
} = {}) {
  render(
    <MemoryRouter>
      <ScannerPage
        service={new DemoMedicineService({ delayMs: 0 })}
        createReader={reader.createReader}
        checkCameraSupport={() => supported}
      />
    </MemoryRouter>,
  );
  return reader;
}

function submitManual(value: string) {
  fireEvent.change(screen.getByLabelText('Barcode value'), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Look up barcode' }));
}

describe('ScannerPage', () => {
  it('explains permission before requesting and always offers manual entry', () => {
    renderScanner();
    expect(screen.getByRole('heading', { name: 'Scanner' })).toBeInTheDocument();
    expect(screen.getByText(/before you allow the camera/i)).toBeInTheDocument();
    expect(screen.getByText(/decoding happens locally/i)).toBeInTheDocument();
    expect(screen.getByText(/no camera frames are uploaded/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Camera preview for barcode scanning')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start scanning' })).toBeEnabled();
    expect(screen.getByLabelText('Barcode value')).toBeInTheDocument();
    expect(screen.getByText(/2001000000012/)).toBeInTheDocument();
    expect(
      screen.getByText(/EAN-13, EAN-8, UPC-A, UPC-E, Code 128 and QR Code/),
    ).toBeInTheDocument();
  });

  it('manual entry match is gated by the safety confirmation', async () => {
    renderScanner();
    submitManual('2001 0000-00012');

    expect(await screen.findByText('ParaNova', { selector: 'label' })).toBeInTheDocument();
    expect(screen.getByText('Demo record')).toBeInTheDocument();
    // Barcode alone through the PROMPT 08 engine is uncertain.
    expect(screen.getByText(/uncertain match — not enough corroboration/i)).toBeInTheDocument();
    expect(screen.getAllByText(/barcode matches exactly/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/a barcode match alone does not prove medicine identity/i),
    ).toBeInTheDocument();

    // Detail access is a disabled button — not a link — until confirmed.
    expect(screen.getByRole('button', { name: /view details/i })).toBeDisabled();
    expect(screen.queryByRole('link', { name: /view details/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/i compared the name, manufacturer/i));
    const link = screen.getByRole('link', { name: /view details for paranova/i });
    expect(link).toHaveAttribute('href', '/medicines/demo-paracetamol-tablets');
  });

  it('“This doesn’t match” never presents the record as identified', async () => {
    renderScanner();
    submitManual('2001000000012');
    expect(await screen.findByText('ParaNova', { selector: 'label' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /this doesn’t match/i }));
    expect(screen.getByText(/not confirmed as your product/i)).toBeInTheDocument();
    expect(screen.getByText(/ask a pharmacist/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /view details/i })).not.toBeInTheDocument();
  });

  it('manual entry unknown code shows the unknown-product state', async () => {
    renderScanner();
    submitManual('4006381333931');

    expect(await screen.findByText(/unknown product/i)).toBeInTheDocument();
    expect(screen.getByText(/no identity is guessed/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse catalog/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
    expect(screen.queryByText(/verified/i)).not.toBeInTheDocument();
  });

  it('manual entry rejects invalid input with a helpful error', () => {
    renderScanner();
    submitManual('abc!');
    expect(screen.getByText(/only letters, digits/i)).toBeInTheDocument();
    expect(screen.queryByText(/unknown product/i)).not.toBeInTheDocument();
  });

  it('camera scan result shows value, format and the confirmation gate', async () => {
    const reader = renderScanner();
    fireEvent.click(screen.getByRole('button', { name: 'Start scanning' }));
    expect(await screen.findByRole('button', { name: 'Stop scanning' })).toBeInTheDocument();

    reader.emit('2001000000029');
    expect(await screen.findByText('IbuAtlas', { selector: 'label' })).toBeInTheDocument();
    expect(screen.getByText('EAN-13')).toBeInTheDocument();
    expect(screen.getAllByText('2001000000029').length).toBeGreaterThan(0);
    expect(reader.controlsStop).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /view details/i })).toBeDisabled();
  });

  it('permission denied shows a distinct state with retry and manual fallback', async () => {
    const error = new Error('denied');
    error.name = 'NotAllowedError';
    renderScanner({ reader: mockReader({ failWith: error }) });

    fireEvent.click(screen.getByRole('button', { name: 'Start scanning' }));
    expect(await screen.findByText(/camera permission was denied/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try camera again' })).toBeEnabled();

    submitManual('2001000000012');
    expect(await screen.findByText('ParaNova', { selector: 'label' })).toBeInTheDocument();
  });

  it('insecure context disables the camera but keeps manual entry', async () => {
    renderScanner({ supported: false });
    expect(screen.getByText(/secure connection required/i)).toBeInTheDocument();
    expect(screen.getByText(/HTTPS pages or on localhost/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start scanning' })).toBeDisabled();

    submitManual('2001000000012');
    expect(await screen.findByText('ParaNova', { selector: 'label' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText(/confirm it against your packaging/i)).toBeInTheDocument(),
    );
  });
});
