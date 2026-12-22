/**
 * Auth pages (PROMPT 12): /login, /register, /forgot-password,
 * /reset-password. In local/demo mode (Supabase not configured) every
 * page shows the honest setup notice instead of a form that cannot
 * work; personal features keep working locally meanwhile.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { KeyRound, LogIn, Mail, UserPlus } from 'lucide-react';

import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from './AuthContext';
import { validateDisplayName, validateEmail, validatePassword } from './authValidation';

export function LocalModeNotice() {
  const { t } = useLanguage();
  return (
    <Alert variant="warning" title={t('auth.localModeTitle')}>
      <p>{t('auth.localModeBody')}</p>
      <p className="mt-2">
        <Link to="/reminders" className="font-semibold text-primary-dark underline">
          {t('nav.reminders')}
        </Link>
        {' · '}
        <Link to="/favorites" className="font-semibold text-primary-dark underline">
          {t('nav.favorites')}
        </Link>
        {' · '}
        <Link to="/history" className="font-semibold text-primary-dark underline">
          {t('nav.history')}
        </Link>
      </p>
    </Alert>
  );
}

function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const { configured } = useAuth();
  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <h1 className="type-h1">{title}</h1>
      {configured ? <Card padding="lg">{children}</Card> : <LocalModeNotice />}
    </div>
  );
}

const linkClass = 'font-semibold text-primary-dark underline';

export function LoginPage() {
  const { t } = useLanguage();
  const { signIn, user, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (configured && user) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const emailError = validateEmail(email);
    const passwordError = password ? null : 'Enter your password.';
    setErrors({ email: emailError ?? undefined, password: passwordError ?? undefined });
    if (emailError || passwordError) return;
    setBusy(true);
    setFormError(null);
    try {
      await signIn(email, password);
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(from, { replace: true });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.loginTitle')}>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        {formError ? (
          <Alert variant="error" title={t('auth.loginTitle')}>
            <p>{formError}</p>
          </Alert>
        ) : null}
        <Input
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          required
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          label={t('auth.password')}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button
          type="submit"
          fullWidth
          loading={busy}
          icon={<LogIn aria-hidden="true" className="h-4 w-4" />}
        >
          {t('auth.loginSubmit')}
        </Button>
        <p className="type-body-sm">
          <Link to="/forgot-password" className={linkClass}>
            {t('auth.forgotLink')}
          </Link>
        </p>
        <p className="type-body-sm">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className={linkClass}>
            {t('nav.createAccount')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { t } = useLanguage();
  const { signUp, user, configured } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (configured && user) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = {
      displayName: validateDisplayName(displayName) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setBusy(true);
    setFormError(null);
    try {
      const { needsConfirmation } = await signUp(email, password, displayName);
      if (needsConfirmation) {
        setNotice(t('auth.confirmEmail'));
      } else {
        navigate('/', { replace: true });
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.registerTitle')}>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        {formError ? (
          <Alert variant="error" title={t('auth.registerTitle')}>
            <p>{formError}</p>
          </Alert>
        ) : null}
        {notice ? (
          <Alert variant="success" title={t('auth.registerTitle')}>
            <p>{notice}</p>
          </Alert>
        ) : null}
        <Input
          label={t('auth.displayName')}
          autoComplete="name"
          maxLength={80}
          value={displayName}
          error={errors.displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <Input
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          required
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          label={t('auth.password')}
          type="password"
          autoComplete="new-password"
          required
          helperText={t('auth.passwordHint')}
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button
          type="submit"
          fullWidth
          loading={busy}
          icon={<UserPlus aria-hidden="true" className="h-4 w-4" />}
        >
          {t('auth.registerSubmit')}
        </Button>
        <p className="type-body-sm">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className={linkClass}>
            {t('nav.signIn')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { t } = useLanguage();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const error = validateEmail(email);
    setEmailError(error ?? undefined);
    if (error) return;
    setBusy(true);
    setFormError(null);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.forgotTitle')}>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        {formError ? (
          <Alert variant="error" title={t('auth.forgotTitle')}>
            <p>{formError}</p>
          </Alert>
        ) : null}
        {sent ? (
          <Alert variant="success" title={t('auth.forgotTitle')}>
            <p>{t('auth.resetSent')}</p>
          </Alert>
        ) : null}
        <Input
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          required
          value={email}
          error={emailError}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Button
          type="submit"
          fullWidth
          loading={busy}
          icon={<Mail aria-hidden="true" className="h-4 w-4" />}
        >
          {t('auth.forgotSubmit')}
        </Button>
        <p className="type-body-sm">
          <Link to="/login" className={linkClass}>
            {t('nav.signIn')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

/**
 * Landing page for the password-recovery email link. supabase-js
 * detects the recovery session in the URL (detectSessionInUrl) and
 * onAuthStateChange signs the user in; then updateUser sets the new
 * password.
 */
export function ResetPasswordPage() {
  const { t } = useLanguage();
  const { updatePassword, user, loading, configured } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const error = validatePassword(password);
    setPasswordError(error ?? undefined);
    if (error) return;
    setBusy(true);
    setFormError(null);
    try {
      await updatePassword(password);
      setDone(true);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.resetTitle')}>
      {done ? (
        <div className="space-y-4">
          <Alert variant="success" title={t('auth.resetTitle')}>
            <p>{t('auth.passwordUpdated')}</p>
          </Alert>
          <Button fullWidth onClick={() => navigate('/', { replace: true })}>
            {t('nav.dashboard')}
          </Button>
        </div>
      ) : configured && !loading && !user ? (
        <div className="space-y-4">
          <Alert variant="warning" title={t('auth.resetTitle')}>
            <p>
              This reset link is missing or has expired. Request a new one and open it from your
              email.
            </p>
          </Alert>
          <p className="type-body-sm">
            <Link to="/forgot-password" className={linkClass}>
              {t('auth.forgotLink')}
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
          {formError ? (
            <Alert variant="error" title={t('auth.resetTitle')}>
              <p>{formError}</p>
            </Alert>
          ) : null}
          <Input
            label={t('auth.newPassword')}
            type="password"
            autoComplete="new-password"
            required
            helperText={t('auth.passwordHint')}
            value={password}
            error={passwordError}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button
            type="submit"
            fullWidth
            loading={busy}
            icon={<KeyRound aria-hidden="true" className="h-4 w-4" />}
          >
            {t('auth.resetSubmit')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
