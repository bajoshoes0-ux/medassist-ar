/**
 * Auth form validation + friendly error mapping (PROMPT 12).
 * Client validation is UX only — Supabase Auth enforces the real rules
 * server-side. Error messages never reveal whether an account exists
 * for password-reset, and never echo credentials back.
 */

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return 'Enter your email address.';
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Enter a valid email address.';
  }
  return null;
}

/** Password rule: at least 8 characters with a letter and a number. */
export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 128) return 'Use 128 characters or fewer.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Include at least one letter and one number.';
  }
  return null;
}

export function validateDisplayName(name: string): string | null {
  if (name.trim().length > 80) return 'Use 80 characters or fewer.';
  return null;
}

/** Map a Supabase Auth error to a friendly, non-leaking message. */
export function friendlyAuthError(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : error && typeof error === 'object' && 'message' in error
          ? String((error as { message: unknown }).message)
          : '';
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email or password is incorrect. Check both and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your email is not confirmed yet. Open the confirmation link we sent, then sign in.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email may already exist. Try signing in instead.';
  }
  if (lower.includes('password') && (lower.includes('weak') || lower.includes('short'))) {
    return 'That password is too weak. Use at least 8 characters with a letter and a number.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many attempts. Wait a moment and try again.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Could not reach the sign-in service. Check your connection and try again.';
  }
  return 'Something went wrong. Please try again.';
}
