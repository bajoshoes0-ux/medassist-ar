import { ShieldAlert } from 'lucide-react';

export const DISCLAIMER_TEXT =
  'Educational prototype only. MedAssist AR does not diagnose, prescribe medication, or recommend dosage. Always follow your doctor or pharmacist and the official medicine leaflet.';

export function Disclaimer() {
  return (
    <aside
      role="note"
      className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
    >
      <ShieldAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <p>{DISCLAIMER_TEXT}</p>
    </aside>
  );
}
