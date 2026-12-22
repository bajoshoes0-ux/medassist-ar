import { Settings } from 'lucide-react';

import { PlaceholderPage } from '../../components/shared/PlaceholderPage';

export function SettingsPage() {
  return (
    <PlaceholderPage
      title="Settings"
      description="Language, accessibility and application preferences for a comfortable, inclusive experience."
      icon={Settings}
      plannedFeatures={[
        'Multilingual interface selection',
        'Text size and contrast accessibility options',
        'Camera and notification permission management',
        'About, version and educational disclaimer',
      ]}
    />
  );
}
