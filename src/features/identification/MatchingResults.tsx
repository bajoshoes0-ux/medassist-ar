/**
 * Matching results (PROMPT 08): honest status banner, candidate cards
 * with plain reasons, field-by-field differences comparison, manual
 * selection, and the packaging-confirmation gate before "View details"
 * (same safety gate as the PROMPT 06 barcode flow).
 *
 * Safety wording: matched ≠ verified, the demo catalog is not
 * authoritative, no confidence/probability is shown (the engine omits
 * it), and "None of these" leads to verify-packaging / browse-catalog /
 * ask-a-pharmacist guidance. Manual selection still requires the
 * packaging confirmation.
 */
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Layers, Pill, SearchX, TriangleAlert } from 'lucide-react';

import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import type { MedicineMatchResult, MedicineMatchStatus } from '../../services/matching';
import { VerificationBadge } from '../medicines/VerificationBadge';
import { ImmersiveMedicineCards } from '../immersive';
import { useUserData } from '../user/UserDataContext';

export interface MatchingResultsProps {
  result: MedicineMatchResult;
  /** Label for the reject-all action (barcode flow: "This doesn't match"). */
  noneLabel?: string;
}

const STATUS_BANNER: Record<
  MedicineMatchStatus,
  { variant: 'success' | 'warning' | 'error' | 'info'; title: string }
> = {
  matched: {
    variant: 'info',
    title: 'One catalog record matches — this is not verification',
  },
  multiple_matches: {
    variant: 'warning',
    title: 'Multiple possible matches — select the one on your packaging',
  },
  uncertain: {
    variant: 'warning',
    title: 'Uncertain match — not enough corroboration',
  },
  not_found: {
    variant: 'warning',
    title: 'No match found in the catalog',
  },
};

const linkButtonClasses =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap transition';

const outcomeLabel = {
  match: 'Matches',
  differs: 'Differs',
  not_provided: 'Not provided',
  not_in_catalog: 'Not in catalog',
} as const;

export function MatchingResults({ result, noneLabel = 'None of these' }: MatchingResultsProps) {
  const baseId = useId();
  // A single candidate is pre-selected for comparison, but the details
  // link still needs the explicit packaging confirmation. With several
  // candidates the user must choose — nothing is picked for them.
  const [selectedId, setSelectedId] = useState<string | null>(
    result.candidates.length === 1 ? result.candidates[0].id : null,
  );
  const [confirmed, setConfirmed] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [immersiveOpen, setImmersiveOpen] = useState(false);
  const { service: userDataService } = useUserData();
  const recordedRef = useRef<string | null>(null);

  const banner = STATUS_BANNER[result.status];
  const selected = result.candidates.find((candidate) => candidate.id === selectedId) ?? null;
  const providedInputs = [
    ['Barcode', result.input.barcode],
    ['Corrected product name', result.input.correctedProductName],
    ['Manufacturer candidate', result.input.manufacturerCandidate],
    ['Active ingredient candidate', result.input.activeIngredientCandidate],
    ['Strength candidate', result.input.strengthCandidate],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]?.trim()));

  if (rejected) {
    return (
      <div className="space-y-3">
        <Alert variant="error" title="Not confirmed as your product">
          <p>
            Because none of the candidates matches your packaging, this result is not treated as an
            identification. Do not rely on a catalog record for your medicine.
          </p>
        </Alert>
        <ul className="type-body-sm list-disc space-y-1 ps-5">
          <li>Verify the name, manufacturer and strength printed on your physical packaging.</li>
          <li>Browse the catalog to see whether the product is listed under another name.</li>
          <li>Ask a pharmacist or healthcare professional if you are unsure what you have.</li>
        </ul>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/medicines"
            className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
          >
            <SearchX aria-hidden="true" className="h-4 w-4" />
            Browse catalog
          </Link>
          <Button variant="ghost" onClick={() => setRejected(false)}>
            Show candidates again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Alert variant={banner.variant} title={banner.title}>
        <ul className="list-disc space-y-1 ps-5">
          {result.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
          <li>
            The demo catalog is fictitious demonstration data, not an authoritative record. Matching
            never diagnoses, prescribes, or tells you a dose.
          </li>
        </ul>
      </Alert>

      {providedInputs.length > 0 ? (
        <div>
          <h3 className="type-label">Details compared</h3>
          <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {providedInputs.map(([label, value]) => (
              <div key={label} className="rounded-lg border border-border bg-surface-secondary p-3">
                <dt className="type-label text-text-secondary-strong">{label}</dt>
                <dd className="type-body-sm mt-0.5 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {result.originalOcrText ? (
        <details className="rounded-lg border border-border bg-surface-secondary p-3">
          <summary className="type-label cursor-pointer">
            Original OCR text (preserved verbatim)
          </summary>
          <pre className="type-body-sm mt-2 break-words whitespace-pre-wrap">
            {result.originalOcrText}
          </pre>
        </details>
      ) : null}

      {result.status === 'not_found' ? (
        <div className="space-y-3">
          <ul className="type-body-sm list-disc space-y-1 ps-5">
            <li>Check the spelling and digits against the packaging and try again.</li>
            <li>Browse the catalog, or verify the packaging with a pharmacist.</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/medicines"
              className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
            >
              <SearchX aria-hidden="true" className="h-4 w-4" />
              Browse catalog
            </Link>
            <Link
              to={`/medicines?external=${encodeURIComponent(
                result.input.correctedProductName ?? result.input.activeIngredientCandidate ?? '',
              )}`}
              className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
            >
              <SearchX aria-hidden="true" className="h-4 w-4" />
              Search France (BDPM) / external references (unverified)
            </Link>
          </div>
        </div>
      ) : (
        <>
          <fieldset className="space-y-3">
            <legend className="type-label">
              {result.candidates.length > 1
                ? 'Select the candidate that matches your packaging'
                : 'Candidate to compare with your packaging'}
            </legend>
            {result.candidateDetails.map((detail) => {
              const medicine = detail.medicine;
              const radioId = `${baseId}-${medicine.id}`;
              return (
                <div
                  key={medicine.id}
                  className="rounded-lg border border-border bg-surface-secondary p-4"
                >
                  <div className="flex items-start gap-3">
                    <input
                      id={radioId}
                      type="radio"
                      name={`${baseId}-candidate`}
                      checked={selectedId === medicine.id}
                      onChange={() => {
                        setSelectedId(medicine.id);
                        setConfirmed(false);
                      }}
                      className="mt-1.5 h-5 w-5 shrink-0 accent-primary-dark"
                    />
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                      <Pill aria-hidden="true" className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <label htmlFor={radioId} className="type-h3 block cursor-pointer break-words">
                        {medicine.brandName}
                      </label>
                      <p className="type-body-sm text-text-secondary-strong">
                        {medicine.genericName} · {medicine.manufacturer} · {medicine.form}
                        {medicine.strength ? ` · ${medicine.strength}` : ''}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {medicine.verificationStatus === 'demo' ? (
                          <Badge variant="warning">Demo</Badge>
                        ) : null}
                        <VerificationBadge status={medicine.verificationStatus} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <h4 className="type-label">Why this candidate is listed</h4>
                    <ul className="type-body-sm mt-1 list-disc space-y-1 ps-5">
                      {detail.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </fieldset>

          <div>
            <h3 className="type-label">Differences compared with the details provided</h3>
            <div className="mt-2 overflow-x-auto rounded-lg border border-border">
              <table
                className={`w-full table-fixed border-collapse text-start ${
                  result.candidateDetails.length > 1 ? 'min-w-[36rem]' : ''
                }`}
              >
                <thead>
                  <tr className="bg-surface-secondary">
                    <th scope="col" className="type-label p-3">
                      Field
                    </th>
                    <th scope="col" className="type-label p-3">
                      You provided
                    </th>
                    {result.candidateDetails.map((detail) => (
                      <th key={detail.medicine.id} scope="col" className="type-label p-3">
                        {detail.medicine.brandName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.candidateDetails[0]?.differences.map((row, rowIndex) => (
                    <tr key={row.field} className="border-t border-border align-top">
                      <th scope="row" className="type-body-sm p-3 font-semibold">
                        {row.label}
                      </th>
                      <td className="type-body-sm p-3 break-words">{row.inputValue ?? '—'}</td>
                      {result.candidateDetails.map((detail) => {
                        const cell = detail.differences[rowIndex];
                        return (
                          <td key={detail.medicine.id} className="type-body-sm p-3 break-words">
                            <span className="font-medium break-all">{cell.catalogValue}</span>{' '}
                            <Badge
                              variant={
                                cell.outcome === 'match'
                                  ? 'success'
                                  : cell.outcome === 'differs'
                                    ? 'error'
                                    : 'neutral'
                              }
                            >
                              {outcomeLabel[cell.outcome]}
                            </Badge>
                            <span className="type-caption mt-1 block">{cell.note}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selected ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <input
                  id={`${baseId}-confirm`}
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => {
                    setConfirmed(event.target.checked);
                    // Record a minimal identification event once per
                    // confirmed candidate (PROMPT 12): type, barcode
                    // value and match status only — never raw OCR text
                    // or images. Failure never blocks the safety gate.
                    if (event.target.checked && recordedRef.current !== selected.id) {
                      recordedRef.current = selected.id;
                      void userDataService
                        .recordScan({
                          medicineKey: selected.id,
                          medicineLabel: selected.brandName,
                          scanType: result.input.barcode
                            ? 'barcode'
                            : result.input.ocrText
                              ? 'ocr'
                              : 'manual',
                          barcodeValue: result.input.barcode ?? null,
                          matchedStatus: result.status,
                        })
                        .catch(() => undefined);
                    }
                  }}
                  aria-describedby={`${baseId}-confirm-hint`}
                  className="mt-1 h-5 w-5 shrink-0 accent-primary-dark"
                />
                <div>
                  <label htmlFor={`${baseId}-confirm`} className="type-body-sm font-medium">
                    I compared the name, manufacturer and packaging details with my box and they
                    match.
                  </label>
                  <p id={`${baseId}-confirm-hint`} className="type-caption mt-1">
                    The details link unlocks only after this confirmation. Selecting a candidate is
                    not verification.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {confirmed ? (
                  <Link
                    to={`/medicines/${selected.id}`}
                    aria-label={`View details for ${selected.brandName}`}
                    className={`${linkButtonClasses} bg-primary-dark text-surface shadow-card hover:bg-primary-darker`}
                  >
                    View details
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                ) : (
                  <Button disabled aria-describedby={`${baseId}-confirm-hint`}>
                    View details
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="secondary"
                  icon={<Layers aria-hidden="true" className="h-4 w-4" />}
                  disabled={!confirmed}
                  onClick={() => setImmersiveOpen(true)}
                >
                  Cartes immersives / Immersive cards
                </Button>
                <Button
                  variant="secondary"
                  icon={<TriangleAlert aria-hidden="true" className="h-4 w-4" />}
                  onClick={() => setRejected(true)}
                >
                  {noneLabel}
                </Button>
              </div>
              {immersiveOpen && selected ? (
                <ImmersiveMedicineCards
                  medicine={{
                    brandName: selected.brandName,
                    genericName: selected.genericName || undefined,
                    manufacturer: selected.manufacturer || undefined,
                    form: selected.form || undefined,
                    strength: selected.strength,
                    activeIngredients: selected.activeIngredients,
                    barcode: selected.barcode,
                    sourceName: selected.sourceName,
                    sourceUrl: selected.sourceUrl,
                    verificationStatus: selected.verificationStatus,
                    description: selected.description,
                  }}
                  onClose={() => setImmersiveOpen(false)}
                />
              ) : null}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <p className="type-body-sm text-text-secondary-strong">
                Select a candidate above to compare it with your packaging.
              </p>
              <Button
                variant="secondary"
                icon={<TriangleAlert aria-hidden="true" className="h-4 w-4" />}
                onClick={() => setRejected(true)}
              >
                {noneLabel}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
