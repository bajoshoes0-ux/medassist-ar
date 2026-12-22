/**
 * Typed access to frontend environment configuration.
 *
 * Only VITE_* variables reach the browser, and they are public by design.
 * Never place API keys, tokens or other secrets here.
 */
export interface AppEnv {
  appName: string;
  apiBaseUrl: string;
}

export const env: AppEnv = {
  appName: import.meta.env.VITE_APP_NAME ?? 'MedAssist AR',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
};
