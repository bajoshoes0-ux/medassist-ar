/**
 * Morocco — AMMPS (Agence Marocaine du Médicament et des Produits de Santé).
 *
 * Research (2026-12-22): AMMPS publishes an official registered-medicines
 * web database (https://ammps.gov.ma/recherche-medicaments) but NO
 * documented public API or licence was found. Scraping or undocumented
 * endpoints are not used. This provider is therefore an honest stub:
 * Moroccan coverage cannot be automated yet, and French (BDPM) / US
 * results are NOT Moroccan product information. Users are linked to the
 * AMMPS search for a manual check.
 */
import {
  ProviderError,
  type MedicineDataProvider,
  type MedicineDetails,
  type MedicineSearchResult,
} from './types';

export const AMMPS_SEARCH_URL = 'https://ammps.gov.ma/recherche-medicaments';

export class MoroccanProvider implements MedicineDataProvider {
  id = 'morocco-ammps' as const;
  name = 'Morocco — AMMPS';
  countryContext = 'Morocco';
  attribution =
    'AMMPS (Agence Marocaine du Médicament et des Produits de Santé) — official registered-medicines database, manual web search only; no public API.';
  available = false;
  unavailableReason =
    'No documented public AMMPS API exists, so Moroccan medicines cannot be searched automatically here yet. Check the official AMMPS database manually — French (BDPM) and US results are not Moroccan product information.';
  manualSearchUrl = AMMPS_SEARCH_URL;

  searchByName(): Promise<MedicineSearchResult[]> {
    return Promise.reject(new ProviderError('unavailable', this.unavailableReason));
  }
  searchByIngredient(): Promise<MedicineSearchResult[]> {
    return Promise.reject(new ProviderError('unavailable', this.unavailableReason));
  }
  getDetails(): Promise<MedicineDetails> {
    return Promise.reject(new ProviderError('unavailable', this.unavailableReason));
  }
}
