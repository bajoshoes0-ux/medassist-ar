import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from './App';

describe('App shell', () => {
  it('renders the dashboard with navigation and the educational disclaimer', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /scan medicine packaging/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /scanner/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /settings/i }).length).toBeGreaterThan(0);
    expect(screen.getByText(/does not diagnose, prescribe medication/i)).toBeInTheDocument();
  });
});
