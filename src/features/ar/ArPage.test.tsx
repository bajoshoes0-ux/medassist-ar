import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { DemoMedicineService } from '../../services/medicineService';
import { ArPage, type ArPageProps } from './ArPage';
import { detectArCapabilities } from './arCapability';

const service = new DemoMedicineService({ delayMs: 0 });

function renderAr(entry = '/ar', props: ArPageProps = {}) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/ar" element={<ArPage service={service} {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

function namedError(name: string): Error {
  const error = new Error(name);
  error.name = name;
  return error;
}

function mockStream() {
  const track = { stop: vi.fn(), kind: 'video' };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  return { stream, track };
}

describe('ArPage selection', () => {
  it('shows a no-selection prompt with browse/scan actions and demo badges', async () => {
    renderAr();
    expect(await screen.findByText('No medicine selected')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse medicines/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
    expect(screen.getByRole('link', { name: /scan a medicine/i })).toHaveAttribute(
      'href',
      '/scanner',
    );
    // Selector lists catalog records with demo badges; no stage yet.
    expect(screen.getByRole('button', { name: /ParaNova/ })).toBeInTheDocument();
    expect(screen.getAllByText('Demo record').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('ar-stage')).not.toBeInTheDocument();
    expect(
      screen.getByText(/camera is not identifying packaging in this view/i),
    ).toBeInTheDocument();
  });

  it('preselects ?medicine=<id> and shows the preview stage with markers', async () => {
    renderAr('/ar?medicine=demo-paracetamol-tablets');
    expect(await screen.findByRole('heading', { name: /ParaNova overlays/i })).toBeInTheDocument();
    expect(screen.getByTestId('ar-stage')).toBeInTheDocument();
    expect(screen.getByText('Camera off — preview mode')).toBeInTheDocument();
    for (const label of [/^Ingredients/, /^Warnings/, /^Storage/, /^Details \/ Source/]) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: /ParaNova/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getAllByText(/fictitious demonstration record/i).length).toBeGreaterThan(0);
  });

  it('handles an unknown ?medicine honestly without inventing overlays', async () => {
    renderAr('/ar?medicine=does-not-exist');
    expect(await screen.findByText('Unknown medicine record')).toBeInTheDocument();
    expect(screen.getByText(/does-not-exist/)).toBeInTheDocument();
    expect(screen.queryByTestId('ar-stage')).not.toBeInTheDocument();
    expect(screen.getByText('No medicine selected')).toBeInTheDocument();
  });

  it('search filters the selector and changing selection updates overlays', async () => {
    renderAr('/ar?medicine=demo-paracetamol-tablets');
    await screen.findByRole('heading', { name: /ParaNova overlays/i });

    fireEvent.change(screen.getByLabelText(/search records by brand/i), {
      target: { value: 'ibuprofen' },
    });
    expect(screen.queryByRole('button', { name: /ParaNova/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /IbuAtlas/ }));

    expect(await screen.findByRole('heading', { name: /IbuAtlas overlays/i })).toBeInTheDocument();
    const stage = screen.getByTestId('ar-stage');
    expect(within(stage).getByText('IbuAtlas')).toBeInTheDocument();
    expect(within(stage).queryByText('ParaNova')).not.toBeInTheDocument();

    // Ingredients card now reflects the newly selected record only.
    fireEvent.click(screen.getByRole('button', { name: /^Ingredients/ }));
    const card = screen.getByRole('region', { name: /active ingredients/i });
    expect(within(card).getByText('Ibuprofen')).toBeInTheDocument();
    expect(within(card).queryByText('Paracetamol')).not.toBeInTheDocument();
  });
});

describe('ArPage marker cards', () => {
  it('opens one record-only card at a time, with focus management and Escape', async () => {
    renderAr('/ar?medicine=demo-paracetamol-tablets');
    await screen.findByRole('heading', { name: /ParaNova overlays/i });

    const ingredientsButton = screen.getByRole('button', { name: /^Ingredients/ });
    fireEvent.click(ingredientsButton);
    expect(ingredientsButton).toHaveAttribute('aria-expanded', 'true');
    expect(ingredientsButton).toHaveAttribute('aria-pressed', 'true');
    const card = screen.getByRole('region', { name: /active ingredients/i });
    expect(within(card).getByText('Paracetamol')).toBeInTheDocument();
    // Focus moved into the card.
    expect(screen.getByRole('button', { name: /close active ingredients/i })).toHaveFocus();

    // Opening another marker replaces the card (one at a time).
    fireEvent.click(screen.getByRole('button', { name: /^Warnings/ }));
    expect(screen.queryByRole('region', { name: /active ingredients/i })).not.toBeInTheDocument();
    const warningsCard = screen.getByRole('region', { name: /verified warnings/i });
    expect(
      within(warningsCard).getByText(/No verified warnings in this record/),
    ).toBeInTheDocument();
    expect(
      within(warningsCard).getByText(/does not mean the medicine has no warnings/),
    ).toBeInTheDocument();
    expect(within(warningsCard).getByText(/packaging leaflet/i)).toBeInTheDocument();

    // Escape closes and returns focus to the marker.
    fireEvent.keyDown(screen.getByTestId('ar-stage'), { key: 'Escape' });
    expect(screen.queryByRole('region', { name: /verified warnings/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Warnings/ })).toHaveFocus();
  });

  it('storage card states demo uncertainty; details card links back to details', async () => {
    renderAr('/ar?medicine=demo-paracetamol-tablets');
    await screen.findByRole('heading', { name: /ParaNova overlays/i });

    fireEvent.click(screen.getByRole('button', { name: /^Storage/ }));
    const storageCard = screen.getByRole('region', { name: /verified storage instructions/i });
    expect(
      within(storageCard).getByText(/No verified storage instructions in this record/),
    ).toBeInTheDocument();
    expect(
      within(storageCard).getByText(/does not mean the medicine has no storage requirements/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Details \/ Source/ }));
    const detailsCard = screen.getByRole('region', { name: /details & source/i });
    expect(within(detailsCard).getByText(/NovaCare Laboratories/)).toBeInTheDocument();
    expect(within(detailsCard).getByText(/2001000000012/)).toBeInTheDocument();
    expect(
      within(detailsCard).getByRole('link', { name: /return to medicine details/i }),
    ).toHaveAttribute('href', '/medicines/demo-paracetamol-tablets');
  });

  it('expandable details panel shows key facts, source and return link', async () => {
    renderAr('/ar?medicine=demo-paracetamol-tablets');
    await screen.findByRole('heading', { name: /ParaNova overlays/i });

    fireEvent.click(screen.getByRole('button', { name: /medicine details & source/i }));
    expect(screen.getByText('Packaging strength')).toBeInTheDocument();
    expect(screen.getByText('500 mg')).toBeInTheDocument();
    expect(
      screen.getAllByText(/MedAssist AR demonstration dataset \(fictitious records\)/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('link', { name: /return to medicine details/i }).length,
    ).toBeGreaterThan(0);
  });

  it('capability panel reports detection and honest 3D unavailability', async () => {
    const capabilities = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: { getUserMedia: () => Promise.reject(new Error('unused')) },
      xr: null,
      userAgent: 'Mozilla/5.0 (Linux; Android 14)',
      modelViewerRegistered: false,
    });
    renderAr('/ar?medicine=demo-paracetamol-tablets', { capabilities });
    await screen.findByRole('heading', { name: /ParaNova overlays/i });

    fireEvent.click(screen.getByRole('button', { name: /device & ar capabilities/i }));
    expect(screen.getByText(/WebXR API not present/i)).toBeInTheDocument();
    expect(screen.getAllByText(/3D model not available for this record/).length).toBeGreaterThan(0);
    expect(screen.getByText(/2D overlay \(current\)/)).toBeInTheDocument();
    expect(screen.getByText(/Three\.js 3D scene/)).toBeInTheDocument();
    expect(screen.getByText(/Android Scene Viewer/)).toBeInTheDocument();
    expect(screen.getByText(/iOS AR Quick Look/)).toBeInTheDocument();
  });
});

describe('ArPage camera', () => {
  it('activates the camera and Close AR stops tracks and returns to selection', async () => {
    const { stream, track } = mockStream();
    const getUserMedia = vi.fn(async () => stream);
    renderAr('/ar?medicine=demo-paracetamol-tablets', {
      cameraOptions: { getUserMedia, checkCameraSupport: () => true },
    });
    await screen.findByRole('heading', { name: /ParaNova overlays/i });
    expect(screen.getByText(/asks your browser for camera permission/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /activate camera/i }));
    expect(await screen.findByText(/Camera on — rear camera preferred/i)).toBeInTheDocument();
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        video: expect.objectContaining({ facingMode: { ideal: 'environment' } }),
      }),
    );
    expect(screen.queryByText('Camera off — preview mode')).not.toBeInTheDocument();
    // Markers stay interactive over the live view.
    fireEvent.click(screen.getByRole('button', { name: /^Ingredients/ }));
    expect(screen.getByRole('region', { name: /active ingredients/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close ar/i }));
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('ar-stage')).not.toBeInTheDocument();
    expect(screen.getByText(/AR is closed and the camera is off/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /choose a medicine record/i })).toHaveFocus();

    // Reopening returns to the interactive preview fallback.
    fireEvent.click(screen.getByRole('button', { name: /reopen ar preview/i }));
    expect(screen.getByTestId('ar-stage')).toBeInTheDocument();
    expect(screen.getByText('Camera off — preview mode')).toBeInTheDocument();
  });

  it.each([
    ['NotAllowedError', /Camera permission denied/i, /permission was denied/i],
    ['NotFoundError', /No camera found/i, /No usable camera/i],
    ['NotReadableError', /Camera busy/i, /camera is busy/i],
  ])('keeps the preview fallback interactive when camera fails (%s)', async (name, title, body) => {
    renderAr('/ar?medicine=demo-paracetamol-tablets', {
      cameraOptions: {
        getUserMedia: async () => {
          throw namedError(name);
        },
        checkCameraSupport: () => true,
      },
    });
    await screen.findByRole('heading', { name: /ParaNova overlays/i });
    fireEvent.click(screen.getByRole('button', { name: /activate camera/i }));

    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.getByText(body)).toBeInTheDocument();
    expect(screen.getByText('Camera off — preview mode')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Warnings/ }));
    expect(screen.getByRole('region', { name: /verified warnings/i })).toBeInTheDocument();
  });

  it('shows the insecure state and keeps preview interactive', async () => {
    const getUserMedia = vi.fn(async () => mockStream().stream);
    renderAr('/ar?medicine=demo-paracetamol-tablets', {
      cameraOptions: { getUserMedia, checkCameraSupport: () => false },
    });
    await screen.findByRole('heading', { name: /ParaNova overlays/i });
    fireEvent.click(screen.getByRole('button', { name: /activate camera/i }));

    expect(await screen.findByText(/Secure connection needed/i)).toBeInTheDocument();
    expect(screen.getAllByText(/HTTPS or localhost/).length).toBeGreaterThan(0);
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(screen.getByText('Camera off — preview mode')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Storage/ }));
    expect(
      screen.getByRole('region', { name: /verified storage instructions/i }),
    ).toBeInTheDocument();
  });
});
