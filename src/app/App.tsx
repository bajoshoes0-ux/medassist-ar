import { RouterProvider, type createBrowserRouter } from 'react-router';

import { router } from './router';

export interface AppProps {
  /** Injectable for tests (memory router); defaults to the browser router. */
  router?: ReturnType<typeof createBrowserRouter>;
}

export function App({ router: providedRouter }: AppProps = {}) {
  return <RouterProvider router={providedRouter ?? router} />;
}
