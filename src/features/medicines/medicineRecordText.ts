/** Shared honest-absence wording for medicine records (PROMPT 09). */
export const NOT_AVAILABLE_IN_RECORD = 'Not available in this record';
export const NO_VERIFICATION_DATE = 'Not verified / no verification date';

/** Format an ISO date for display, e.g. "1 Dec 2026"; null when invalid. */
export function formatVerificationDate(value: string): string | null {
  const date = new Date(value.includes('T') ? value : `${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
