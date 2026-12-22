import { Pill } from 'lucide-react';

import { PlaceholderPage } from '../../components/shared/PlaceholderPage';

export function MedicinesPage() {
  return (
    <PlaceholderPage
      title="My Medicines"
      description="Structured, readable information about recognised medicines — sourced from verified data, never invented."
      icon={Pill}
      plannedFeatures={[
        'Medicine detail view: name, active ingredient, form and strength',
        'Search and recently recognised medicines',
        'Clear source attribution for every displayed fact',
        'No diagnosis, prescription or invented dosage — ever',
      ]}
    />
  );
}
