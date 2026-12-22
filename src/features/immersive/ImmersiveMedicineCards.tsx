/* eslint-disable react-refresh/only-export-components -- component + its public types/tilt helper */
/**
 * Immersive medicine cards.
 *
 * A full-screen, grab-and-tilt deck of five cards (overview, composition,
 * form & presentation, source & verification, safety) presenting ONE
 * medicine record supplied entirely via props — e.g. a French BDPM record
 * mapped by the data layer. This component fetches nothing and invents
 * nothing: a missing field renders as "Non disponible / Not available",
 * and the safety card states the uncertainty explicitly (no verified
 * warnings in this record, check the leaflet / a pharmacist, a French
 * reference is not a Moroccan registration, no dosage).
 *
 * Interaction: pointer-drag the card to tilt it in 3D (CSS transforms in
 * a perspective stage, spring back on release), swipe horizontally past
 * a threshold to change card, prev/next buttons, dots, ArrowLeft /
 * ArrowRight, Escape to close, and an accessible list view showing every
 * card at once. `prefers-reduced-motion` disables tilt and animation.
 *
 * Integration: render conditionally from the scanner / detail / AR page,
 * e.g. `{open && <ImmersiveMedicineCards medicine={record} onClose={…} />}`.
 * Pass `backgroundNode` (e.g. the camera <video>) to show it under the
 * teal gradient stage; pass `onReadAloud` to wire the existing voice
 * controls — the button only appears when the callback is provided.
 * Language follows the app LanguageProvider unless `language` overrides it.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  Globe,
  Info,
  Layers,
  List,
  Package,
  ShieldCheck,
  TriangleAlert,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react';

import { useLanguage } from '../../i18n/LanguageContext';
import type { Language } from '../../i18n/translations';
import { cn } from '../../utils/cn';
import { fill, immersiveLabels, type ImmersiveLabels } from './labels';
import { calculateTilt, SWIPE_THRESHOLD_PX, type Tilt } from './tilt';

export { calculateTilt, MAX_TILT_DEGREES, SWIPE_THRESHOLD_PX, type Tilt } from './tilt';

/** One medicine record, exactly as displayed. Nothing is derived. */
export interface ImmersiveMedicine {
  brandName: string;
  genericName?: string;
  manufacturer?: string;
  form?: string;
  strength?: string;
  activeIngredients: string[];
  presentationLabel?: string;
  barcode?: string;
  sourceName: string;
  sourceUrl?: string;
  verificationStatus: string;
  countryContext?: string;
  description?: string;
}

export interface ImmersiveMedicineCardsProps {
  medicine: ImmersiveMedicine;
  onClose: () => void;
  /** When provided, a read-aloud button is shown (voice layer stays outside). */
  onReadAloud?: () => void;
  /** Card shown first, 0–4; clamped into range. Defaults to 0 (overview). */
  initialCard?: number;
  /** Optional backdrop (e.g. camera video) rendered under the gradient. */
  backgroundNode?: ReactNode;
  /** Overrides the app language for this overlay's labels. */
  language?: Language;
}

type CardId = 'overview' | 'composition' | 'presentation' | 'source' | 'safety';

interface CardModel {
  id: CardId;
  title: string;
  icon: LucideIcon;
  content: ReactNode;
}

const CARD_IDS: CardId[] = ['overview', 'composition', 'presentation', 'source', 'safety'];
export const IMMERSIVE_CARD_COUNT = CARD_IDS.length;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

/** A labelled value row; missing values are stated, never filled in. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-border py-3 last:border-b-0 last:pb-0 first:pt-0">
      <dt className="type-overline">{label}</dt>
      <dd className="mt-1 text-body font-medium break-words text-text-primary">{children}</dd>
    </div>
  );
}

function valueOrMissing(value: string | undefined, labels: ImmersiveLabels): string {
  return value && value.trim() !== '' ? value : labels.notAvailable;
}

function buildCards(medicine: ImmersiveMedicine, labels: ImmersiveLabels): CardModel[] {
  const ingredients = medicine.activeIngredients.filter((item) => item.trim() !== '');
  const isFrance = (medicine.countryContext ?? '').trim().toLowerCase().startsWith('fr');

  return [
    {
      id: 'overview',
      title: labels.cards.overview,
      icon: Info,
      content: (
        <dl>
          <Field label={labels.fields.description}>
            {valueOrMissing(medicine.description, labels)}
          </Field>
          <Field label={labels.fields.genericName}>
            {valueOrMissing(medicine.genericName, labels)}
          </Field>
          <Field label={labels.fields.manufacturer}>
            {valueOrMissing(medicine.manufacturer, labels)}
          </Field>
        </dl>
      ),
    },
    {
      id: 'composition',
      title: labels.cards.composition,
      icon: FlaskConical,
      content: (
        <dl>
          <Field label={labels.fields.activeIngredients}>
            {ingredients.length > 0 ? (
              <ul className="space-y-1.5">
                {ingredients.map((ingredient) => (
                  <li key={ingredient} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                    />
                    <span>{ingredient}</span>
                  </li>
                ))}
              </ul>
            ) : (
              labels.notAvailable
            )}
          </Field>
          <Field label={labels.fields.strength}>{valueOrMissing(medicine.strength, labels)}</Field>
        </dl>
      ),
    },
    {
      id: 'presentation',
      title: labels.cards.presentation,
      icon: Package,
      content: (
        <dl>
          <Field label={labels.fields.form}>{valueOrMissing(medicine.form, labels)}</Field>
          <Field label={labels.fields.presentation}>
            {valueOrMissing(medicine.presentationLabel, labels)}
          </Field>
          <Field label={labels.fields.barcode}>
            {medicine.barcode && medicine.barcode.trim() !== '' ? (
              <span className="font-mono tracking-wide">{medicine.barcode}</span>
            ) : (
              labels.notAvailable
            )}
          </Field>
        </dl>
      ),
    },
    {
      id: 'source',
      title: labels.cards.source,
      icon: BadgeCheck,
      content: (
        <dl>
          <Field label={labels.fields.sourceName}>{medicine.sourceName}</Field>
          <Field label={labels.fields.verificationStatus}>{medicine.verificationStatus}</Field>
          <Field label={labels.fields.countryContext}>
            {valueOrMissing(medicine.countryContext, labels)}
          </Field>
          {medicine.sourceUrl && medicine.sourceUrl.trim() !== '' ? (
            <div className="pt-4">
              <a
                href={medicine.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary-dark px-4 py-2 text-label font-semibold text-white transition-colors hover:bg-primary-darker"
              >
                {labels.fields.sourceLink}
                <ExternalLink aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
              </a>
            </div>
          ) : null}
        </dl>
      ),
    },
    {
      id: 'safety',
      title: labels.cards.safety,
      icon: ShieldCheck,
      content: (
        <div className="space-y-3">
          <p className="flex items-start gap-2.5 rounded-lg bg-warning-soft p-3 text-body-sm text-warning-strong">
            <TriangleAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{labels.safety.noVerifiedWarnings}</span>
          </p>
          <p className="text-body-sm text-text-primary">{labels.safety.checkLeaflet}</p>
          {isFrance ? (
            <p className="text-body-sm font-medium text-text-primary">
              {labels.safety.franceNotMorocco}
            </p>
          ) : null}
          <p className="text-body-sm text-text-primary">{labels.safety.noDosage}</p>
        </div>
      ),
    },
  ];
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  width: number;
  height: number;
}

export function ImmersiveMedicineCards({
  medicine,
  onClose,
  onReadAloud,
  initialCard = 0,
  backgroundNode,
  language: languageProp,
}: ImmersiveMedicineCardsProps) {
  const { language: appLanguage, dir: appDir } = useLanguage();
  const language = languageProp ?? appLanguage;
  const dir = languageProp ? (languageProp === 'ar' ? 'rtl' : 'ltr') : appDir;
  const labels = immersiveLabels[language];
  const reducedMotion = usePrefersReducedMotion();

  const cards = useMemo(() => buildCards(medicine, labels), [medicine, labels]);
  const [index, setIndex] = useState(() =>
    Math.min(IMMERSIVE_CARD_COUNT - 1, Math.max(0, Math.trunc(initialCard) || 0)),
  );
  const [listView, setListView] = useState(false);
  const [tilt, setTilt] = useState<Tilt>({ rotateX: 0, rotateY: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const goTo = useCallback((next: number) => {
    setIndex(Math.min(IMMERSIVE_CARD_COUNT - 1, Math.max(0, next)));
    setTilt({ rotateX: 0, rotateY: 0 });
  }, []);
  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);
  const goPrevious = useCallback(() => goTo(index - 1), [goTo, index]);

  // Focus the close button on mount; lock page scroll behind the overlay.
  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (listView || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      // Arrow direction follows reading direction: in RTL the "next"
      // card lies to the left.
      const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const previousKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === nextKey) {
        event.preventDefault();
        goNext();
      } else if (event.key === previousKey) {
        event.preventDefault();
        goPrevious();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dir, goNext, goPrevious, listView, onClose]);

  const endDrag = useCallback(
    (cancelled: boolean) => {
      const drag = dragRef.current;
      dragRef.current = null;
      setDragging(false);
      setTilt({ rotateX: 0, rotateY: 0 });
      if (!drag || cancelled) return;
      // A mostly-horizontal swipe past the threshold changes card;
      // in RTL the swipe direction for "next" is mirrored.
      if (Math.abs(drag.dx) >= SWIPE_THRESHOLD_PX && Math.abs(drag.dx) > Math.abs(drag.dy)) {
        const swipedTowardsNext = dir === 'rtl' ? drag.dx > 0 : drag.dx < 0;
        if (swipedTowardsNext) goNext();
        else goPrevious();
      }
    },
    [dir, goNext, goPrevious],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    // Links/buttons inside the card keep their own behaviour.
    if ((event.target as HTMLElement).closest('a, button')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dx: 0,
      dy: 0,
      // Fallbacks keep tilt maths sane before layout / in tests.
      width: rect.width || 320,
      height: rect.height || 420,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is a progressive enhancement for the drag.
    }
    setDragging(true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.dx = event.clientX - drag.startX;
    drag.dy = event.clientY - drag.startY;
    if (!reducedMotion) {
      setTilt(calculateTilt(drag.dx, drag.dy, drag.width, drag.height));
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current && event.pointerId === dragRef.current.pointerId) endDrag(false);
  };

  const onPointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current && event.pointerId === dragRef.current.pointerId) endDrag(true);
  };

  const activeCard = cards[index];
  const ActiveIcon = activeCard.icon;

  const cardTransform = reducedMotion
    ? 'none'
    : `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale(${dragging ? 1.03 : 1})`;

  const topBarButtonClass =
    'inline-flex min-h-11 items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-label font-semibold text-white backdrop-blur transition-colors hover:bg-white/25';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${labels.dialogLabel} : ${medicine.brandName}`}
      lang={language}
      dir={dir}
      className="fixed inset-0 z-50 overflow-y-auto text-white"
      style={{
        background:
          'radial-gradient(120% 90% at 50% 0%, rgb(168 220 207 / 0.45) 0%, rgb(168 220 207 / 0) 55%), linear-gradient(165deg, #1b655d 0%, #217c73 48%, #2a9d8f 100%)',
      }}
    >
      {backgroundNode ? (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 opacity-40">
          {backgroundNode}
        </div>
      ) : null}

      <div className="relative mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-pressed={listView}
            onClick={() => setListView((value) => !value)}
            className={topBarButtonClass}
          >
            {listView ? (
              <Layers aria-hidden="true" className="h-5 w-5" />
            ) : (
              <List aria-hidden="true" className="h-5 w-5" />
            )}
            {listView ? labels.cardView : labels.listView}
          </button>
          <div className="flex items-center gap-2">
            {onReadAloud ? (
              <button
                type="button"
                onClick={onReadAloud}
                aria-label={labels.readAloud}
                className={topBarButtonClass}
              >
                <Volume2 aria-hidden="true" className="h-5 w-5" />
                <span aria-hidden="true" className="hidden sm:inline">
                  {labels.readAloud}
                </span>
              </button>
            ) : null}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={labels.close}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/25"
            >
              <X aria-hidden="true" className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Hero */}
        <header className="pt-6 pb-5 text-center sm:pt-10">
          <h2 className="text-display font-bold break-words">{medicine.brandName}</h2>
          {medicine.genericName && medicine.genericName.trim() !== '' ? (
            <p className="mt-1 text-body text-white/85">{medicine.genericName}</p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {medicine.countryContext && medicine.countryContext.trim() !== '' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-caption font-semibold backdrop-blur">
                <Globe aria-hidden="true" className="h-3.5 w-3.5" />
                {medicine.countryContext}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-caption font-semibold backdrop-blur">
              <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
              {medicine.verificationStatus}
            </span>
          </div>
        </header>

        {listView ? (
          <ul className="space-y-4 pb-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <li
                  key={card.id}
                  className="rounded-xl bg-surface p-5 text-text-primary shadow-overlay sm:p-6"
                >
                  <h3 className="mb-4 flex items-center gap-2.5 text-h3 font-semibold">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-info-soft text-primary-dark">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    {card.title}
                  </h3>
                  {card.content}
                </li>
              );
            })}
          </ul>
        ) : (
          <>
            {/* Card deck */}
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="w-full max-w-md" style={{ perspective: '1200px' }}>
                <div
                  data-testid="immersive-card"
                  role="group"
                  aria-label={fill(labels.cardPosition, {
                    current: index + 1,
                    total: IMMERSIVE_CARD_COUNT,
                  })}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerCancel}
                  className={cn(
                    'relative min-h-[21rem] touch-none rounded-xl bg-surface p-5 text-text-primary select-none sm:min-h-[23rem] sm:p-6',
                    dragging ? 'cursor-grabbing shadow-overlay' : 'cursor-grab shadow-raised',
                  )}
                  style={{
                    transform: cardTransform,
                    transformStyle: 'preserve-3d',
                    transition:
                      reducedMotion || dragging
                        ? 'none'
                        : 'transform 480ms cubic-bezier(0.22, 1.4, 0.36, 1), box-shadow 240ms ease-out',
                    willChange: reducedMotion ? undefined : 'transform',
                  }}
                >
                  {/* Light glare that follows the tilt (decorative). */}
                  {!reducedMotion ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-xl"
                      style={{
                        background: `radial-gradient(90% 70% at ${50 + tilt.rotateY * 2.2}% ${42 - tilt.rotateX * 2.2}%, rgb(168 220 207 / ${dragging ? 0.28 : 0.12}) 0%, rgb(168 220 207 / 0) 60%)`,
                      }}
                    />
                  ) : null}
                  <div className="relative">
                    <h3 className="mb-4 flex items-center gap-2.5 text-h3 font-semibold">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-info-soft text-primary-dark">
                        <ActiveIcon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      {activeCard.title}
                    </h3>
                    <div aria-live="polite">{activeCard.content}</div>
                  </div>
                </div>
              </div>

              <p className="mt-5 px-2 text-center text-caption text-white/80">
                {reducedMotion ? labels.dragHintReducedMotion : labels.dragHint}
              </p>
            </div>

            {/* Navigation */}
            <nav
              aria-label={labels.dialogLabel}
              className="flex items-center justify-between gap-2 pt-4"
            >
              <button
                type="button"
                onClick={goPrevious}
                disabled={index === 0}
                aria-label={labels.previousCard}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft aria-hidden="true" className="h-6 w-6 rtl:rotate-180" />
              </button>

              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center">
                  {cards.map((card, cardIndex) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => goTo(cardIndex)}
                      aria-label={fill(labels.goToCard, {
                        index: cardIndex + 1,
                        title: card.title,
                      })}
                      aria-current={cardIndex === index ? 'true' : undefined}
                      className="flex h-11 w-8 items-center justify-center"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-2 rounded-full transition-all',
                          cardIndex === index ? 'w-6 bg-white' : 'w-2 bg-white/45',
                        )}
                      />
                    </button>
                  ))}
                </div>
                <p aria-hidden="true" className="text-caption font-medium text-white/85">
                  {index + 1} / {IMMERSIVE_CARD_COUNT}
                </p>
              </div>

              <button
                type="button"
                onClick={goNext}
                disabled={index === IMMERSIVE_CARD_COUNT - 1}
                aria-label={labels.nextCard}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight aria-hidden="true" className="h-6 w-6 rtl:rotate-180" />
              </button>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
