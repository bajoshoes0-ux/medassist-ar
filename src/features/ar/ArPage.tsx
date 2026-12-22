import { Box } from 'lucide-react';

import { PlaceholderPage } from '../../components/shared/PlaceholderPage';

export function ArPage() {
  return (
    <PlaceholderPage
      title="AR Experience"
      description="An augmented visual layer over the camera view that highlights packaging information in place."
      icon={Box}
      plannedFeatures={[
        'Camera overlay with highlighted packaging regions',
        'Accessible labels anchored to recognised elements',
        'Visual safety guidance presented in context',
        'Graceful fallback on devices without AR support',
      ]}
    />
  );
}
