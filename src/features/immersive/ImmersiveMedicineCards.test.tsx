import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ImmersiveMedicineCards,
  type ImmersiveMedicine,
  type ImmersiveMedicineCardsProps,
} from './ImmersiveMedicineCards';
import { calculateTilt, MAX_TILT_DEGREES } from './tilt';

const medicine: ImmersiveMedicine = {
  brandName: 'ParaNova',
  genericName: 'Paracétamol',
  manufacturer: 'Laboratoire Exemple',
  form: 'Comprimé pelliculé',
  strength: '500 mg',
  activeIngredients: ['Paracétamol'],
  presentationLabel: 'Boîte de 16 comprimés',
  barcode: '3400930000000',
  sourceName: 'Base de données publique des médicaments (BDPM)',
  sourceUrl: 'https://base-donnees-publique.medicaments.gouv.fr/',
  verificationStatus: 'Référence officielle — non vérifié localement',
  countryContext: 'France',
  description: 'Antalgique et antipyrétique (description fournie par la source).',
};

function mockReducedMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

function renderCards(overrides: Partial<ImmersiveMedicineCardsProps> = {}) {
  const onClose = vi.fn();
  const utils = render(
    <ImmersiveMedicineCards medicine={medicine} onClose={onClose} language="fr" {...overrides} />,
  );
  return { onClose, ...utils };
}

function dragCard(fromX: number, toX: number, fromY = 200, toY = 200) {
  const card = screen.getByTestId('immersive-card');
  fireEvent.pointerDown(card, {
    pointerId: 1,
    pointerType: 'touch',
    clientX: fromX,
    clientY: fromY,
  });
  fireEvent.pointerMove(card, { pointerId: 1, pointerType: 'touch', clientX: toX, clientY: toY });
  return card;
}

describe('calculateTilt', () => {
  it('is flat with no displacement', () => {
    expect(calculateTilt(0, 0, 320, 420)).toEqual({ rotateX: 0, rotateY: 0 });
  });

  it('tilts towards the drag direction', () => {
    const right = calculateTilt(80, 0, 320, 420);
    expect(right.rotateY).toBeGreaterThan(0);
    expect(right.rotateX).toBe(0);
    const down = calculateTilt(0, 105, 320, 420);
    expect(down.rotateX).toBeLessThan(0);
    expect(down.rotateY).toBe(0);
  });

  it('clamps at the maximum angle however hard the card is pulled', () => {
    expect(calculateTilt(5000, -5000, 320, 420)).toEqual({
      rotateX: MAX_TILT_DEGREES,
      rotateY: MAX_TILT_DEGREES,
    });
    expect(calculateTilt(-5000, 5000, 320, 420)).toEqual({
      rotateX: -MAX_TILT_DEGREES,
      rotateY: -MAX_TILT_DEGREES,
    });
  });

  it('returns a flat tilt for invalid dimensions', () => {
    expect(calculateTilt(100, 100, 0, 420)).toEqual({ rotateX: 0, rotateY: 0 });
    expect(calculateTilt(100, 100, 320, Number.NaN)).toEqual({ rotateX: 0, rotateY: 0 });
  });
});

describe('ImmersiveMedicineCards', () => {
  it('renders a modal dialog with hero, badges and the overview card, focusing close', () => {
    renderCards();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'ParaNova' })).toBeInTheDocument();
    expect(screen.getByText('France')).toBeInTheDocument();
    expect(screen.getByText('Référence officielle — non vérifié localement')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Aperçu' })).toBeInTheDocument();
    expect(screen.getByText(/Antalgique et antipyrétique/)).toBeInTheDocument();
    expect(screen.getByText('Laboratoire Exemple')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Carte précédente' })).toBeDisabled();
  });

  it('navigates with next/previous buttons, dots and arrow keys', () => {
    renderCards();
    fireEvent.click(screen.getByRole('button', { name: 'Carte suivante' }));
    expect(screen.getByRole('heading', { name: 'Composition' })).toBeInTheDocument();
    expect(screen.getByText('500 mg')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Aller à la carte 3 : Forme & présentation' }),
    );
    expect(screen.getByText('Comprimé pelliculé')).toBeInTheDocument();
    expect(screen.getByText('Boîte de 16 comprimés')).toBeInTheDocument();
    expect(screen.getByText('3400930000000')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'Source & vérification' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Consulter la source/ })).toHaveAttribute(
      'href',
      'https://base-donnees-publique.medicaments.gouv.fr/',
    );

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByRole('heading', { name: 'Forme & présentation' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Carte précédente' }));
    expect(screen.getByRole('heading', { name: 'Composition' })).toBeInTheDocument();
  });

  it('clamps initialCard and disables next on the last card', () => {
    renderCards({ initialCard: 99 });
    expect(screen.getByRole('heading', { name: 'Sécurité' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Carte suivante' })).toBeDisabled();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'Sécurité' })).toBeInTheDocument();
  });

  it('safety card states the uncertainty: no verified warnings, leaflet, France ≠ Morocco, no dosage', () => {
    renderCards({ initialCard: 4 });
    expect(screen.getByText(/Aucune mise en garde vérifiée/)).toBeInTheDocument();
    expect(screen.getByText(/notice du produit/)).toBeInTheDocument();
    expect(screen.getByText(/pharmacien/)).toBeInTheDocument();
    expect(
      screen.getByText(/ne signifie pas que ce médicament est enregistré/),
    ).toBeInTheDocument();
    expect(screen.getByText(/au Maroc/)).toBeInTheDocument();
    expect(screen.getByText(/Aucune posologie n’est fournie/)).toBeInTheDocument();
  });

  it('closes on Escape and on the close button', () => {
    const { onClose } = renderCards();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('tilts while dragging, springs back on release, and swipes to the next card', () => {
    renderCards();
    const card = dragCard(200, 280); // dx = +80 on a 320px fallback width
    expect(card.style.transform).toContain('rotateY(7deg)');
    expect(card.style.transform).toContain('scale(1.03)');
    expect(card.className).toContain('cursor-grabbing');
    expect(card.className).toContain('touch-none');

    fireEvent.pointerUp(card, { pointerId: 1, pointerType: 'touch', clientX: 280, clientY: 200 });
    // 80px ≥ swipe threshold, dragged right → previous card (already first: stays),
    // and the tilt springs back to flat.
    expect(screen.getByRole('heading', { name: 'Aperçu' })).toBeInTheDocument();
    expect(card.style.transform).toContain('rotateY(0deg)');

    const swiped = dragCard(280, 180); // dx = -100 → next card
    fireEvent.pointerUp(swiped, {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 180,
      clientY: 200,
    });
    expect(screen.getByRole('heading', { name: 'Composition' })).toBeInTheDocument();
  });

  it('a short drag below the swipe threshold does not change card', () => {
    renderCards();
    const card = dragCard(200, 170);
    fireEvent.pointerUp(card, { pointerId: 1, pointerType: 'touch', clientX: 170, clientY: 200 });
    expect(screen.getByRole('heading', { name: 'Aperçu' })).toBeInTheDocument();
  });

  it('prefers-reduced-motion disables the tilt transform but keeps navigation', () => {
    mockReducedMotion(true);
    renderCards();
    const card = dragCard(200, 320);
    expect(card.style.transform).toBe('none');
    fireEvent.pointerUp(card, { pointerId: 1, pointerType: 'touch', clientX: 320, clientY: 200 });
    fireEvent.click(screen.getByRole('button', { name: 'Carte suivante' }));
    expect(screen.getByRole('heading', { name: 'Composition' })).toBeInTheDocument();
  });

  it('list view shows every card at once and toggles back', () => {
    renderCards();
    fireEvent.click(screen.getByRole('button', { name: 'Vue liste' }));
    for (const title of [
      'Aperçu',
      'Composition',
      'Forme & présentation',
      'Source & vérification',
      'Sécurité',
    ]) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
    expect(screen.queryByTestId('immersive-card')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Vue cartes' }));
    expect(screen.getByTestId('immersive-card')).toBeInTheDocument();
  });

  it('missing fields are honestly "Non disponible", never invented', () => {
    renderCards({
      medicine: {
        brandName: 'Produit Inconnu',
        activeIngredients: [],
        sourceName: 'Source X',
        verificationStatus: 'Non vérifié',
      },
    });
    // Overview: description + generic + manufacturer all missing.
    expect(screen.getAllByText('Non disponible')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Carte suivante' }));
    // Composition: no ingredients + no strength.
    expect(screen.getAllByText('Non disponible')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Aller à la carte 5 : Sécurité' }));
    // No France context → no France/Morocco claim either way.
    expect(screen.queryByText(/enregistré ou autorisé au Maroc/)).not.toBeInTheDocument();
    expect(screen.getByText(/Aucune mise en garde vérifiée/)).toBeInTheDocument();
  });

  it('read-aloud button appears only with a callback and fires it', () => {
    const onReadAloud = vi.fn();
    const { rerender } = renderCards();
    expect(screen.queryByRole('button', { name: 'Lire à voix haute' })).not.toBeInTheDocument();
    rerender(
      <ImmersiveMedicineCards
        medicine={medicine}
        onClose={vi.fn()}
        onReadAloud={onReadAloud}
        language="fr"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lire à voix haute' }));
    expect(onReadAloud).toHaveBeenCalledTimes(1);
  });

  it('renders English labels when language="en"', () => {
    renderCards({ language: 'en' });
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next card' })).toBeInTheDocument();
  });

  it('renders Arabic labels right-to-left when language="ar"', () => {
    renderCards({ language: 'ar' });
    expect(screen.getByRole('dialog')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('heading', { name: 'نظرة عامة' })).toBeInTheDocument();
  });
});
