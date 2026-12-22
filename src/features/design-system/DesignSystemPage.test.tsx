import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DesignSystemPage } from './DesignSystemPage';

describe('DesignSystemPage showcase', () => {
  it('shows palette, typography and component sections with the disclaimer', () => {
    render(<DesignSystemPage />);
    expect(screen.getByRole('heading', { name: 'Design system' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Colour palette' })).toBeInTheDocument();
    expect(screen.getByText('#2A9D8F')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Typography' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Buttons' })).toBeInTheDocument();
    expect(screen.getByRole('tablist', { name: 'Example tabs' })).toBeInTheDocument();
    expect(screen.getByText(/does not diagnose, prescribe medication/i)).toBeInTheDocument();
  });
});
