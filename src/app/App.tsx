import { RouterProvider, type createBrowserRouter } from 'react-router';

import { LanguageProvider } from '../i18n/LanguageContext';
import { router } from './router';

export interface AppProps {
  /** Injectable for tests (memory router); defaults to the browser router. */
  router?: ReturnType<typeof createBrowserRouter>;
}

export function App({ router: providedRouter }: AppProps = {}) {
  return (
    <LanguageProvider>
      <RouterProvider router={providedRouter ?? router} />
    </LanguageProvider>
  );
}
