import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MoroccanProvider } from '../../services/providers/moroccan';
import {
  ProviderError,
  baseResult,
  type MedicineDataProvider,
} from '../../services/providers/types';
import { ExternalSearchPanel } from './ExternalSearchPanel';

const now = () => new Date('2026-12-22T10:00:00Z');
const result = baseResult(
  {
    provider: 'openfda',
    providerName: 'openFDA (U.S. FDA)',
    providerId: 'set-1',
    sourceUrl: 'https://api.fda.gov/drug/label.json?search=x',
    brandName: 'Advil',
    genericName: 'IBUPROFEN',
    manufacturer: 'Example Labs',
    form: 'TABLET',
    activeIngredients: ['IBUPROFEN'],
  },
  now,
);

function fakeProvider(overrides: Partial<MedicineDataProvider> = {}): MedicineDataProvider {
  return {
    id: 'openfda',
    name: 'openFDA (U.S. FDA)',
    countryContext: 'United States',
    attribution: 'openFDA disclaimer text',
    available: true,
    searchByName: vi.fn(async () => [result]),
    searchByIngredient: vi.fn(async () => [result]),
    getDetails: vi.fn(async () => ({
      ...result,
      providerLabelSections: [{ title: 'Warnings', text: 'Label warning text' }],
    })),
    ...overrides,
  };
}

async function search(query = 'ibuprofen') {
  fireEvent.change(screen.getByLabelText('External search'), { target: { value: query } });
  fireEvent.click(screen.getByRole('button', { name: 'Search external references' }));
}

describe('ExternalSearchPanel', () => {
  it('shows France/US unverified safety copy, Morocco disabled with AMMPS link, attribution', () => {
    render(<ExternalSearchPanel providers={[fakeProvider(), new MoroccanProvider()]} />);
    expect(screen.getAllByText(/not Moroccan registration/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/BDPM \(ANSM\) first/i)).toBeInTheDocument();
    expect(screen.getByText(/French BDPM search runs locally/i)).toBeInTheDocument();
    const morocco = screen.getByRole('checkbox', { name: /Morocco — AMMPS/ });
    expect(morocco).toBeDisabled();
    expect(screen.getByRole('link', { name: /Check AMMPS manually/ })).toHaveAttribute(
      'href',
      'https://ammps.gov.ma/recherche-medicaments',
    );
    expect(
      screen.getByText(
        /This product uses publicly available data from the U\.S\. National Library/,
      ),
    ).toBeInTheDocument();
  });

  it('search flow renders grouped card with badges, source rel, details expand', async () => {
    const provider = fakeProvider();
    render(<ExternalSearchPanel providers={[provider]} />);
    await search();
    expect(await screen.findByText('Advil')).toBeInTheDocument();
    expect(screen.getByText('Unverified')).toBeInTheDocument();
    expect(screen.getByText('United States reference')).toBeInTheDocument();
    const source = screen.getByRole('link', { name: /Source/ });
    expect(source).toHaveAttribute('rel', 'noopener noreferrer');
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(await screen.findByText(/Provider reference text/)).toBeInTheDocument();
    expect(screen.getByText('Warnings')).toBeInTheDocument();
    expect(screen.getByText(/United States reference — unverified/)).toBeInTheDocument();
  });

  it('ingredient toggle calls searchByIngredient', async () => {
    const provider = fakeProvider();
    render(<ExternalSearchPanel providers={[provider]} />);
    fireEvent.click(screen.getByRole('button', { name: 'By active ingredient' }));
    await search();
    await screen.findByText('Advil');
    expect(provider.searchByIngredient).toHaveBeenCalledWith('ibuprofen');
    expect(provider.searchByName).not.toHaveBeenCalled();
  });

  it('empty state explains absence honestly', async () => {
    const provider = fakeProvider({ searchByName: vi.fn(async () => []) });
    render(<ExternalSearchPanel providers={[provider]} />);
    await search('unknownproduct');
    expect(await screen.findByText('Not found in external references')).toBeInTheDocument();
    expect(screen.getByText(/does not mean the product does not exist/i)).toBeInTheDocument();
    expect(screen.getByText(/Moroccan products may not appear/i)).toBeInTheDocument();
  });

  it('provider error / rate-limit alert does not hide other results', async () => {
    const failing = fakeProvider({
      id: 'rxnorm',
      name: 'RxNorm (NLM)',
      searchByName: vi.fn(async () => {
        throw new ProviderError('rate_limit', 'slow', { status: 429, retryAfterSeconds: 30 });
      }),
    });
    render(<ExternalSearchPanel providers={[failing, fakeProvider()]} />);
    await search();
    expect(
      await screen.findByText(/Rate limit reached — retry after about 30s/),
    ).toBeInTheDocument();
    expect(screen.getByText('Advil')).toBeInTheDocument();
  });
});
