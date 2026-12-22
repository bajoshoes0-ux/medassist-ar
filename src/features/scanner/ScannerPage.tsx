import { ScanLine } from 'lucide-react';

import { PlaceholderPage } from '../../components/shared/PlaceholderPage';

export function ScannerPage() {
  return (
    <PlaceholderPage
      title="Scanner"
      description="Point the smartphone camera at medicine packaging to recognise it with barcode scanning and OCR."
      icon={ScanLine}
      plannedFeatures={[
        'Camera permission flow with a clear privacy explanation',
        'Barcode recognition from the live camera feed',
        'OCR extraction of the product name and key packaging text',
        'Manual entry fallback when recognition fails',
      ]}
    />
  );
}
