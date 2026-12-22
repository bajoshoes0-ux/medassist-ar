import { Link } from 'react-router';
import { Compass } from 'lucide-react';

import { Card } from '../ui/Card';

export function NotFoundPage() {
  return (
    <Card className="space-y-4 text-center">
      <Compass aria-hidden="true" className="mx-auto h-10 w-10 text-primary-dark" />
      <h1 className="type-h1">Page not found</h1>
      <p className="type-body text-text-secondary-strong">
        The page you are looking for does not exist in MedAssist AR.
      </p>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-full bg-primary-dark px-5 font-semibold text-surface shadow-card transition hover:bg-primary-darker"
      >
        Back to dashboard
      </Link>
    </Card>
  );
}
