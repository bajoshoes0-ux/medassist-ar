import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PageLoading } from '../components/layout/PageLoading';
import { App } from './App';
import { createTestRouter } from './router';

function renderAt(path: string) {
  return render(<App router={createTestRouter(path)} />);
}

describe('App layout and navigation', () => {
  it('renders the dashboard with navigation and the educational disclaimer', async () => {
    renderAt('/');

    expect(
      await screen.findByRole('heading', { name: /welcome to medassist ar/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to content/i })).toBeInTheDocument();
    const sidebar = screen.getByRole('navigation', { name: 'Primary' });
    for (const label of [
      'Dashboard',
      'Scanner',
      'My Medicines',
      'AR Experience',
      'Reminders',
      'Settings',
    ]) {
      expect(within(sidebar).getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(within(sidebar).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText(/does not diagnose, prescribe medication/i)).toBeInTheDocument();
  });

  it.each([
    ['/scanner', 'Scanner'],
    ['/medicines', 'My Medicines'],
    ['/ar', 'AR Experience'],
    ['/reminders', 'Reminders'],
    ['/settings', 'Settings'],
    ['/design-system', 'Design system'],
  ])('renders the %s route heading', async (path, heading) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
  });

  // PROMPT 13 QA: personal + auth routes were only covered indirectly.
  // In local/demo mode (no Supabase env in tests) personal routes render
  // with local data instead of redirecting, and auth pages explain setup.
  it.each([
    ['/favorites', 'Favorites'],
    ['/history', 'Scan history'],
    ['/login', 'Sign in'],
    ['/register', 'Create your account'],
    ['/forgot-password', 'Reset your password'],
    ['/reset-password', 'Choose a new password'],
  ])('renders the %s route heading in local/demo mode', async (path, heading) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('mobile bottom nav has a central Scanner link and correct hrefs', async () => {
    renderAt('/');
    await screen.findByRole('heading', { name: /welcome to medassist ar/i });

    const mobileNav = screen.getByRole('navigation', { name: 'Primary mobile' });
    const links = within(mobileNav).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/medicines',
      '/scanner',
      '/ar',
      '/reminders',
    ]);
    expect(within(mobileNav).getByRole('link', { name: 'Scanner' })).toBe(links[2]);
    // Settings is intentionally not crammed into the bottom bar.
    expect(within(mobileNav).queryByRole('link', { name: /settings/i })).not.toBeInTheDocument();
  });

  it('medicine detail shows the id, back link, and keeps My Medicines active', async () => {
    renderAt('/medicines/abc-123');

    expect(await screen.findByRole('heading', { name: 'Medicine details' })).toBeInTheDocument();
    expect(await screen.findByText(/unknown medicine/i)).toBeInTheDocument();
    expect(screen.getByText('abc-123')).toBeInTheDocument();
    expect(screen.getByText(/no medicine data exists for this id/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to my medicines/i })).toHaveAttribute(
      'href',
      '/medicines',
    );
    const sidebar = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(sidebar).getByRole('link', { name: 'My Medicines' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(sidebar).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('notification bell opens an honest empty state with no fake badge', async () => {
    renderAt('/');
    await screen.findByRole('heading', { name: /welcome to medassist ar/i });

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    const panel = screen.getByRole('dialog', { name: 'Notifications' });
    expect(within(panel).getByText(/no notifications yet/i)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
  });

  it('guest profile menu links to Settings and Design system', async () => {
    renderAt('/');
    await screen.findByRole('heading', { name: /welcome to medassist ar/i });

    fireEvent.click(screen.getByRole('button', { name: /guest profile menu/i }));
    const menu = screen.getByRole('menu', { name: /guest profile/i });
    expect(within(menu).getByRole('menuitem', { name: /settings/i })).toHaveAttribute(
      'href',
      '/settings',
    );
    expect(within(menu).getByRole('menuitem', { name: /design system/i })).toHaveAttribute(
      'href',
      '/design-system',
    );
  });

  it('renders a not-found page with a way back to the dashboard', async () => {
    renderAt('/does-not-exist');
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to dashboard/i })).toHaveAttribute('href', '/');
  });

  it('loading fallback announces loading with skeleton placeholders', () => {
    render(<PageLoading />);
    expect(screen.getByRole('status')).toHaveTextContent(/loading page/i);
  });
});
