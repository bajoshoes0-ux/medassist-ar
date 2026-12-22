import { Alert } from '../ui/Alert';

export const DISCLAIMER_TEXT =
  'Educational prototype only. MedAssist AR does not diagnose, prescribe medication, or recommend dosage. Always follow your doctor or pharmacist and the official medicine leaflet.';

export function Disclaimer() {
  return (
    <Alert variant="warning" title="Educational prototype">
      <p>{DISCLAIMER_TEXT}</p>
    </Alert>
  );
}
