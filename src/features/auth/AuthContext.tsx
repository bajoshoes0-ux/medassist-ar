/* eslint-disable react-refresh/only-export-components -- context + hook module */
/**
 * Authentication state (PROMPT 12).
 *
 * Two modes, always labelled in the UI:
 * - `supabase`: real accounts via Supabase Auth (session persisted by
 *   supabase-js, `onAuthStateChange` keeps state in sync, including the
 *   email-confirmation / password-recovery redirect).
 * - `local`: Supabase env vars absent — no accounts, guest only, and
 *   personal features use localStorage. Auth actions reject with a
 *   clear message instead of pretending to work.
 *
 * The client is injectable for tests (mocked Supabase auth flows).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';

import { getSupabaseClient } from '../../lib/supabaseClient';
import { friendlyAuthError } from './authValidation';

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthContextValue {
  mode: 'supabase' | 'local';
  configured: boolean;
  user: AuthUser | null;
  loading: boolean;
  signIn(email: string, password: string): Promise<void>;
  signUp(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  client: SupabaseClient | null;
}

const LOCAL_MODE_ERROR =
  'Accounts are unavailable in local/demo mode. Configure Supabase first (see supabase/README.md).';

const defaultValue: AuthContextValue = {
  mode: 'local',
  configured: false,
  user: null,
  loading: false,
  signIn: async () => {
    throw new Error(LOCAL_MODE_ERROR);
  },
  signUp: async () => {
    throw new Error(LOCAL_MODE_ERROR);
  },
  signOut: async () => undefined,
  resetPassword: async () => {
    throw new Error(LOCAL_MODE_ERROR);
  },
  updatePassword: async () => {
    throw new Error(LOCAL_MODE_ERROR);
  },
  client: null,
};

const AuthContext = createContext<AuthContextValue>(defaultValue);

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? '' };
}

export interface AuthProviderProps {
  children: ReactNode;
  /** Injectable client for tests; `null` forces local/demo mode. */
  clientOverride?: SupabaseClient | null;
}

export function AuthProvider({ children, clientOverride }: AuthProviderProps) {
  const client = useMemo(
    () => (clientOverride !== undefined ? clientOverride : getSupabaseClient()),
    [clientOverride],
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(client !== null);

  useEffect(() => {
    if (!client) return;
    let active = true;
    client.auth
      .getSession()
      .then(({ data }: { data: { session: Session | null } }) => {
        if (!active) return;
        setUser(toAuthUser(data.session?.user));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    const { data: subscription } = client.auth.onAuthStateChange(
      (_event: string, session: Session | null) => {
        setUser(toAuthUser(session?.user));
        setLoading(false);
      },
    );
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [client]);

  const requireClient = useCallback((): SupabaseClient => {
    if (!client) throw new Error(LOCAL_MODE_ERROR);
    return client;
  }, [client]);

  const value = useMemo<AuthContextValue>(
    () => ({
      mode: client ? 'supabase' : 'local',
      configured: client !== null,
      user: client ? user : null,
      loading: client ? loading : false,
      client,
      signIn: async (email, password) => {
        const { error } = await requireClient().auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw new Error(friendlyAuthError(error));
      },
      signUp: async (email, password, displayName) => {
        const { data, error } = await requireClient().auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
            data: displayName?.trim() ? { display_name: displayName.trim() } : undefined,
          },
        });
        if (error) throw new Error(friendlyAuthError(error));
        // No session in the response means email confirmation is required.
        return { needsConfirmation: !data.session };
      },
      signOut: async () => {
        if (!client) return;
        const { error } = await client.auth.signOut();
        if (error) throw new Error(friendlyAuthError(error));
        setUser(null);
      },
      resetPassword: async (email) => {
        const { error } = await requireClient().auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(friendlyAuthError(error));
      },
      updatePassword: async (password) => {
        const { error } = await requireClient().auth.updateUser({ password });
        if (error) throw new Error(friendlyAuthError(error));
      },
    }),
    [client, user, loading, requireClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
