import { LoadingSpinner } from '../ui/LoadingSpinner';
import { Skeleton } from '../ui/Skeleton';

/** Suspense fallback for lazy route pages; the shell/nav stay visible. */
export function PageLoading() {
  return (
    <div aria-busy="true" className="space-y-5">
      <p className="flex items-center gap-3 text-body-sm font-medium">
        <LoadingSpinner size="md" label="Loading page" />
        <span aria-hidden="true">Loading page…</span>
      </p>
      <Skeleton variant="text" className="h-9 w-2/3 max-w-sm" />
      <Skeleton variant="text" className="w-full max-w-xl" />
      <Skeleton variant="text" className="w-5/6 max-w-xl" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}
