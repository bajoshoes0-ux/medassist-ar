import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '../../i18n/LanguageContext';
import { RemindersPage } from '../reminders/RemindersPage';
import { UserDataProvider } from '../user/UserDataContext';
import { AuthProvider } from './AuthContext';
import { LoginPage, RegisterPage } from './AuthPages';
import { ProtectedRoute } from './ProtectedRoute';

interface MockAuthOptions {
  user?: { id: string; email: string } | null;
  signInError?: { message: string } | null;
  signUpSession?: boolean;
}

function mockClient(options: MockAuthOptions = {}) {
  const session = options.user ? { user: options.user } : null;
  const auth = {
    getSession: vi.fn(async () => ({ data: { session } })),
    onAuthStateChange: vi.fn(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
    signInWithPassword: vi.fn(async () => ({
      data: { session, user: options.user ?? null },
      error: options.signInError ?? null,
    })),
    signUp: vi.fn(async () => ({
      data: { session: options.signUpSession ? session : null, user: options.user ?? null },
      error: null,
    })),
    signOut: vi.fn(async () => ({ error: null })),
    resetPasswordForEmail: vi.fn(async () => ({ data: {}, error: null })),
    updateUser: vi.fn(async () => ({ data: { user: options.user ?? null }, error: null })),
  };
  // UserDataProvider lists favorites on mount.
  const query: Record<string, unknown> = {};
  for (const method of ['select', 'eq', 'order']) {
    query[method] = () => query;
  }
  query.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve({ data: [], error: null }).then(resolve);
  const client = { auth, from: () => query } as unknown as SupabaseClient;
  return { client, auth };
}

function renderWithAuth(
  element: React.ReactNode,
  client: SupabaseClient | null,
  initialEntry = '/',
) {
  return render(
    <LanguageProvider>
      <AuthProvider clientOverride={client}>
        <UserDataProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route path="/" element={<p>Dashboard stub</p>} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/reminders"
                element={
                  <ProtectedRoute>
                    <RemindersPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={element} />
            </Routes>
          </MemoryRouter>
        </UserDataProvider>
      </AuthProvider>
    </LanguageProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('auth in local/demo mode (env absent)', () => {
  it('login page shows honest local-mode setup notice, no fake form', async () => {
    renderWithAuth(null, null, '/login');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/local \/ demonstration mode/i)).toBeInTheDocument();
    expect(screen.getByText(/VITE_SUPABASE_URL/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('personal routes render without redirect in local mode', async () => {
    renderWithAuth(null, null, '/reminders');
    expect(await screen.findByRole('heading', { name: /reminders/i })).toBeInTheDocument();
    expect(screen.getByText(/local data — this device only/i)).toBeInTheDocument();
    expect(screen.getByText(/never calculates or recommends a dosage/i)).toBeInTheDocument();
  });
});

describe('auth with mocked Supabase', () => {
  it('protected route redirects to login when configured and signed out', async () => {
    const { client } = mockClient({ user: null });
    renderWithAuth(null, client, '/reminders');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  });

  it('sign-in calls signInWithPassword and navigates on success', async () => {
    const { client, auth } = mockClient({
      user: null,
    });
    renderWithAuth(null, client, '/login');
    fireEvent.change(await screen.findByLabelText(/email/i), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    await waitFor(() =>
      expect(auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'password1',
      }),
    );
    expect(await screen.findByText('Dashboard stub')).toBeInTheDocument();
  });

  it('invalid credentials show a friendly error', async () => {
    const { client } = mockClient({
      user: null,
      signInError: { message: 'Invalid login credentials' },
    });
    renderWithAuth(null, client, '/login');
    fireEvent.change(await screen.findByLabelText(/email/i), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrong-pass1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByText(/email or password is incorrect/i)).toBeInTheDocument();
  });

  it('registration validates password rules and notes email confirmation', async () => {
    const { client, auth } = mockClient({ user: null, signUpSession: false });
    renderWithAuth(null, client, '/register');
    fireEvent.change(await screen.findByLabelText(/email/i), {
      target: { value: 'new@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/use at least 8 characters/i)).toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: 'password1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/check your email to confirm/i)).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'new@example.com', password: 'password1' }),
    );
  });

  it('signed-in user reaches reminders with private-data label', async () => {
    const { client } = mockClient({
      user: { id: '11111111-1111-1111-1111-111111111111', email: 'user@example.com' },
    });
    // Reminders list query also goes through the mocked client.
    renderWithAuth(null, client, '/reminders');
    expect(await screen.findByRole('heading', { name: /reminders/i })).toBeInTheDocument();
    expect(screen.getByText(/private — your account only/i)).toBeInTheDocument();
  });
});

describe('reminders page in local mode', () => {
  it('creates a reminder with user-entered time and lists it', async () => {
    renderWithAuth(null, null, '/reminders');
    fireEvent.click(await screen.findByRole('button', { name: /new reminder/i }));
    fireEvent.change(screen.getByLabelText(/medicine name/i), {
      target: { value: 'ParaNova' },
    });
    fireEvent.change(screen.getByLabelText(/reminder title/i), {
      target: { value: 'Evening reminder' },
    });
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const pad = (value: number) => String(value).padStart(2, '0');
    const localValue = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T09:00`;
    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: localValue },
    });
    fireEvent.click(screen.getByRole('button', { name: /save reminder/i }));
    expect(await screen.findByRole('heading', { name: /evening reminder/i })).toBeInTheDocument();
    expect(screen.getByText(/ParaNova/)).toBeInTheDocument();
    // No dosage input exists anywhere in the form.
    expect(screen.queryByLabelText(/dosage|dose/i)).not.toBeInTheDocument();
  });

  it('rejects a past reminder time with a clear message', async () => {
    renderWithAuth(null, null, '/reminders');
    fireEvent.click(await screen.findByRole('button', { name: /new reminder/i }));
    fireEvent.change(screen.getByLabelText(/medicine name/i), {
      target: { value: 'ParaNova' },
    });
    fireEvent.change(screen.getByLabelText(/reminder title/i), {
      target: { value: 'Past reminder' },
    });
    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: '2020-01-01T09:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save reminder/i }));
    expect(await screen.findByText(/reminder time in the future/i)).toBeInTheDocument();
  });
});
