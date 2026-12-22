/**
 * Manual barcode entry (PROMPT 06) — always available, camera or not.
 * Validation/normalisation live in barcode.ts; this component only
 * collects the value and reports the normalized code upward.
 */
import { useState, type FormEvent } from 'react';
import { Keyboard } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { EXAMPLE_DEMO_BARCODE } from '../../data/demo/demoMedicines';
import { validateManualBarcode } from './barcode';

export function ManualBarcodeEntry({
  onSubmitCode,
}: {
  onSubmitCode: (normalizedValue: string) => void;
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateManualBarcode(value);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setError(undefined);
    onSubmitCode(validation.normalized);
  }

  return (
    <Card aria-labelledby="manual-entry-heading" className="space-y-4">
      <div>
        <h2 id="manual-entry-heading" className="type-h3 flex items-center gap-2">
          <Keyboard aria-hidden="true" className="h-5 w-5 text-primary-dark" />
          Enter barcode manually
        </h2>
        <p className="type-body-sm mt-1 text-text-secondary-strong">
          No camera, poor light, or a damaged label? Type the digits printed under the barcode.
          Spaces and hyphens are ignored.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <Input
          label="Barcode value"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(undefined);
          }}
          error={error}
          helperText={`Demo hint: try the fictitious ParaNova demo barcode ${EXAMPLE_DEMO_BARCODE}.`}
          placeholder="e.g. 2001000000012"
          inputMode="numeric"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <Button type="submit" fullWidth className="sm:w-auto">
          Look up barcode
        </Button>
      </form>
    </Card>
  );
}
