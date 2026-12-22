import { Link } from 'react-router';
import { Compass } from 'lucide-react';

import { Card } from '../ui/Card';

export function NotFoundPage() {
  return (
    <Card className="space-y-4 text-center">
      <Compass aria-hidden="true" className="mx-auto h-10 w-10 text-teal-700" />
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-slate-600">The page you are looking for does not exist in MedAssist AR.</p>
      <Link
        to="/"
        className="inline-flex rounded-full bg-teal-700 px-5 py-2.5 font-semibold text-white transition hover:bg-teal-800"
      >
        Back to dashboard
      </Link>
    </Card>
  );
}
