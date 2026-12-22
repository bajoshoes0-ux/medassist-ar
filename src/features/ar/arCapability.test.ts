import { describe, expect, it, vi } from 'vitest';

import type { Medicine } from '../../types/medicine';
import { detectArCapabilities, medicineModelUrl, probeWebXrImmersiveAr } from './arCapability';
import { buildOverlayMarkers, rendererAvailabilities } from './overlayRenderer';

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
    verificationStatus: 'demo',
    ...overrides,
  };
}

describe('detectArCapabilities', () => {
  it('reports camera available only with getUserMedia in a secure context', () => {
    const ok = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: { getUserMedia: () => Promise.reject(new Error('unused')) },
      xr: null,
      userAgent: 'Mozilla/5.0',
    });
    expect(ok.camera).toEqual({ supported: true, secureContext: true, reason: 'available' });

    const insecure = detectArCapabilities({
      isSecureContext: false,
      mediaDevices: { getUserMedia: () => Promise.reject(new Error('unused')) },
      xr: null,
      userAgent: 'Mozilla/5.0',
    });
    expect(insecure.camera.supported).toBe(false);
    expect(insecure.camera.reason).toBe('insecure-context');

    const missing = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: null,
      xr: null,
      userAgent: 'Mozilla/5.0',
    });
    expect(missing.camera.supported).toBe(false);
    expect(missing.camera.reason).toBe('no-media-devices');
  });

  it('gives Android Scene Viewer and iOS Quick Look platform hints', () => {
    const android = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: null,
      xr: null,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
    });
    expect(android.platform.isAndroid).toBe(true);
    expect(android.platform.sceneViewerHint).toBe(true);
    expect(android.platform.quickLookHint).toBe(false);

    const ios = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: null,
      xr: null,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
    });
    expect(ios.platform.isIOS).toBe(true);
    expect(ios.platform.quickLookHint).toBe(true);
    expect(ios.platform.sceneViewerHint).toBe(false);
  });

  it('reports WebXR presence without claiming immersive support', () => {
    const withXr = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: null,
      xr: { isSessionSupported: vi.fn(async () => true) },
      userAgent: 'Mozilla/5.0',
    });
    expect(withXr.webXr.present).toBe(true);
    expect(withXr.webXr.immersiveArSupported).toBeNull();

    const withoutXr = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: null,
      xr: null,
      userAgent: 'Mozilla/5.0',
    });
    expect(withoutXr.webXr.present).toBe(false);
  });
});

describe('probeWebXrImmersiveAr', () => {
  it('resolves the isSessionSupported answer for immersive-ar', async () => {
    const isSessionSupported = vi.fn(async () => true);
    await expect(probeWebXrImmersiveAr({ xr: { isSessionSupported } })).resolves.toBe(true);
    expect(isSessionSupported).toHaveBeenCalledWith('immersive-ar');
  });

  it('resolves null when WebXR is absent or throws', async () => {
    await expect(probeWebXrImmersiveAr({ xr: null })).resolves.toBeNull();
    await expect(probeWebXrImmersiveAr({ xr: {} })).resolves.toBeNull();
    await expect(
      probeWebXrImmersiveAr({
        xr: {
          isSessionSupported: async () => {
            throw new Error('nope');
          },
        },
      }),
    ).resolves.toBeNull();
  });
});

describe('medicineModelUrl', () => {
  it('accepts only http(s) model URLs; demo records have none', () => {
    expect(medicineModelUrl(fixture())).toBeNull();
    expect(medicineModelUrl(fixture({ modelUrl: 'https://example.com/model.glb' }))).toBe(
      'https://example.com/model.glb',
    );
    expect(medicineModelUrl(fixture({ modelUrl: 'javascript:alert(1)' }))).toBeNull();
    expect(medicineModelUrl(fixture({ modelUrl: 'not a url' }))).toBeNull();
  });
});

describe('buildOverlayMarkers', () => {
  it('builds record-only markers with demo uncertainty for warnings/storage', () => {
    const markers = buildOverlayMarkers(fixture());
    expect(markers.map((marker) => marker.id)).toEqual([
      'ingredients',
      'warnings',
      'storage',
      'details',
    ]);

    const ingredients = markers[0];
    expect(ingredients.lines).toContain('Fixturegeneric');
    expect(ingredients.uncertain).toBe(false);

    for (const marker of [markers[1], markers[2]]) {
      expect(marker.uncertain).toBe(true);
      expect(marker.lines.join(' ')).toMatch(/No verified/);
      expect(marker.lines.join(' ')).toMatch(/does not mean/);
      expect(marker.lines.join(' ')).toMatch(/packaging leaflet/i);
    }

    const details = markers[3];
    expect(details.lines.join(' ')).toContain('FixtureBrand');
    expect(details.lines.join(' ')).toContain('Fixture source');
    expect(details.lines.join(' ')).toMatch(/fictitious demonstration record/i);
  });

  it('lists warnings/storage only for verified records with sourced items', () => {
    const verified = fixture({
      verificationStatus: 'verified',
      warnings: ['Sourced warning text.'],
      storageInstructions: ['Sourced storage text.'],
      lastVerifiedAt: '2026-12-01',
    });
    const markers = buildOverlayMarkers(verified);
    expect(markers[1].uncertain).toBe(false);
    expect(markers[1].lines).toContain('Sourced warning text.');
    expect(markers[1].lines.join(' ')).toContain('Fixture source');
    expect(markers[2].lines).toContain('Sourced storage text.');

    // Unverified item text in data is never displayed.
    const unverified = fixture({
      verificationStatus: 'unverified',
      warnings: ['Must not be shown.'],
      storageInstructions: ['Must not be shown either.'],
    });
    const unverifiedMarkers = buildOverlayMarkers(unverified);
    expect(unverifiedMarkers[1].lines.join(' ')).not.toContain('Must not be shown');
    expect(unverifiedMarkers[2].lines.join(' ')).not.toContain('Must not be shown');
  });

  it('shows honest absence for missing ingredients/strength/barcode', () => {
    const markers = buildOverlayMarkers(
      fixture({ activeIngredients: [], strength: undefined, barcode: undefined }),
    );
    expect(markers[0].uncertain).toBe(true);
    expect(markers[0].lines.join(' ')).toMatch(/Not available in this record/);
    expect(markers[3].lines.join(' ')).toMatch(/Packaging strength: Not available/);
  });
});

describe('rendererAvailabilities', () => {
  it('offers only the 2D overlay; 3D points need a model URL', () => {
    const capabilities = detectArCapabilities({
      isSecureContext: true,
      mediaDevices: { getUserMedia: () => Promise.reject(new Error('unused')) },
      xr: { isSessionSupported: async () => true },
      userAgent: 'Mozilla/5.0 (Linux; Android 14)',
      modelViewerRegistered: true,
    });
    capabilities.webXr.immersiveArSupported = true;

    const availabilities = rendererAvailabilities(capabilities, fixture());
    expect(availabilities[0].id).toBe('overlay-2d');
    expect(availabilities[0].available).toBe(true);
    for (const renderer of availabilities.slice(1)) {
      expect(renderer.available).toBe(false);
      expect(renderer.reason).toBe('3D model not available for this record.');
    }

    // Even with a model URL, unimplemented renderers stay unavailable and
    // explain what is missing instead of pretending to work.
    const withModel = rendererAvailabilities(
      capabilities,
      fixture({ modelUrl: 'https://example.com/model.glb' }),
    );
    for (const renderer of withModel.slice(1)) {
      expect(renderer.available).toBe(false);
      expect(renderer.reason).not.toBe('3D model not available for this record.');
    }
  });
});
