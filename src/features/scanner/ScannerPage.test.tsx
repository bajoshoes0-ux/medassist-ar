import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ScannerPage } from './ScannerPage';

describe('ScannerPage placeholder', () => {
  it('is honest that the scanner is not implemented yet', () => {
    render(<ScannerPage />);

    expect(screen.getByRole('heading', { name: 'Scanner' })).toBeInTheDocument();
    expect(screen.getByText(/coming in a later prompt/i)).toBeInTheDocument();
    expect(screen.getByText(/not implemented yet/i)).toBeInTheDocument();
  });
});
