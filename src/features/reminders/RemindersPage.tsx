/**
 * Reminders (PROMPT 12) — replaces the placeholder.
 * Entered by the user from their own prescription or leaflet: medicine
 * label (typed or picked from the catalog), title, date/time, repeat
 * rule, optional notes. No dosage field; the app never calculates or
 * recommends one. In-app list only — no browser notifications are
 * scheduled by this prototype, and the page says so.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { BellRing, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';

import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Skeleton';
import { useLanguage } from '../../i18n/LanguageContext';
import { medicineService } from '../../services/medicineService';
import type { Reminder, ReminderInput, RepeatRule } from '../../services/userData/types';
import { UserDataValidationError } from '../../services/userData/validation';
import type { Medicine } from '../../types/medicine';
import { DataModeBadge, DataModeNotice } from '../user/DataModeNotice';
import { useUserData } from '../user/UserDataContext';

interface FormState {
  medicineKey: string;
  medicineLabel: string;
  title: string;
  notes: string;
  remindAtLocal: string;
  repeatRule: RepeatRule;
  enabled: boolean;
}

const emptyForm: FormState = {
  medicineKey: '',
  medicineLabel: '',
  title: '',
  notes: '',
  remindAtLocal: '',
  repeatRule: 'none',
  enabled: true,
};

function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const selectClass =
  'min-h-12 w-full rounded-md border border-border bg-surface px-4 text-body text-text-primary shadow-card transition hover:border-accent focus:border-primary-dark focus:outline-none focus-visible:outline-3 focus-visible:outline-primary-dark';

export function RemindersPage() {
  const { t, language } = useLanguage();
  const { service, mode } = useUserData();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [catalog, setCatalog] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Reminder | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, medicines] = await Promise.all([
        service.listReminders(),
        medicineService.listMedicines(),
      ]);
      setReminders(list);
      setCatalog(medicines);
    } catch {
      setError('Could not load your reminders. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([service.listReminders(), medicineService.listMedicines()])
      .then(([list, medicines]) => {
        if (cancelled) return;
        setReminders(list);
        setCatalog(medicines);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your reminders. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [service]);

  function openCreate() {
    setForm(emptyForm);
    setEditingId(null);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(reminder: Reminder) {
    setForm({
      medicineKey: reminder.medicineKey ?? '',
      medicineLabel: reminder.medicineLabel,
      title: reminder.title,
      notes: reminder.notes,
      remindAtLocal: toLocalInputValue(reminder.remindAt),
      repeatRule: reminder.repeatRule,
      enabled: reminder.enabled,
    });
    setEditingId(reminder.id);
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input: ReminderInput = {
      medicineKey: form.medicineKey || null,
      medicineLabel: form.medicineLabel,
      title: form.title,
      notes: form.notes,
      remindAt: form.remindAtLocal ? new Date(form.remindAtLocal).toISOString() : '',
      repeatRule: form.repeatRule,
      enabled: form.enabled,
    };
    setBusy(true);
    setFormError(null);
    try {
      if (editingId) await service.updateReminder(editingId, input);
      else await service.createReminder(input);
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      await load();
    } catch (caught) {
      setFormError(
        caught instanceof UserDataValidationError
          ? caught.message
          : 'Could not save the reminder. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleEnabled(reminder: Reminder) {
    const updated = await service.setReminderEnabled(reminder.id, !reminder.enabled);
    setReminders((current) =>
      current.map((candidate) => (candidate.id === updated.id ? updated : candidate)),
    );
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await service.deleteReminder(deleteTarget.id);
    setReminders((current) => current.filter((reminder) => reminder.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  const dateFormat = new Intl.DateTimeFormat(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const repeatLabel: Record<RepeatRule, string> = {
    none: t('reminders.repeatNone'),
    daily: t('reminders.repeatDaily'),
    weekly: t('reminders.repeatWeekly'),
  };

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="type-h1">{t('reminders.title')}</h1>
          <DataModeBadge mode={mode} />
        </div>
        <p className="type-body text-text-secondary-strong">{t('reminders.intro')}</p>
        <DataModeNotice mode={mode} />
      </header>

      <Card className="border-accent bg-info-soft">
        <div className="flex gap-3">
          <ShieldCheck aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-primary-dark" />
          <div className="space-y-1">
            <p className="type-body-sm">{t('reminders.safety')}</p>
            <p className="type-body-sm">{t('reminders.notificationsNote')}</p>
          </div>
        </div>
      </Card>

      {!formOpen ? (
        <Button icon={<Plus aria-hidden="true" className="h-4 w-4" />} onClick={openCreate}>
          {t('reminders.new')}
        </Button>
      ) : (
        <Card padding="lg">
          <h2 className="type-h2 mb-4">{editingId ? t('reminders.edit') : t('reminders.new')}</h2>
          <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
            {formError ? (
              <Alert variant="error" title={editingId ? t('reminders.edit') : t('reminders.new')}>
                <p>{formError}</p>
              </Alert>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="reminder-catalog" className="type-label block">
                {t('reminders.fromCatalog')}
              </label>
              <select
                id="reminder-catalog"
                className={selectClass}
                value={form.medicineKey}
                onChange={(event) => {
                  const key = event.target.value;
                  const medicine = catalog.find((candidate) => candidate.id === key);
                  setForm((current) => ({
                    ...current,
                    medicineKey: key,
                    medicineLabel: medicine ? medicine.brandName : current.medicineLabel,
                  }));
                }}
              >
                <option value="">{t('reminders.none')}</option>
                {catalog.map((medicine) => (
                  <option key={medicine.id} value={medicine.id}>
                    {medicine.brandName}
                    {medicine.verificationStatus === 'demo'
                      ? ` (${t('detail.demonstrationData')})`
                      : ''}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label={t('reminders.medicine')}
              required
              maxLength={200}
              value={form.medicineLabel}
              onChange={(event) =>
                setForm((current) => ({ ...current, medicineLabel: event.target.value }))
              }
            />
            <Input
              label={t('reminders.reminderTitle')}
              required
              maxLength={120}
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
            />
            <Input
              label={t('reminders.dateTime')}
              type="datetime-local"
              required
              value={form.remindAtLocal}
              onChange={(event) =>
                setForm((current) => ({ ...current, remindAtLocal: event.target.value }))
              }
            />
            <div className="space-y-1.5">
              <label htmlFor="reminder-repeat" className="type-label block">
                {t('reminders.repeat')}
              </label>
              <select
                id="reminder-repeat"
                className={selectClass}
                value={form.repeatRule}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    repeatRule: event.target.value as RepeatRule,
                  }))
                }
              >
                <option value="none">{t('reminders.repeatNone')}</option>
                <option value="daily">{t('reminders.repeatDaily')}</option>
                <option value="weekly">{t('reminders.repeatWeekly')}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reminder-notes" className="type-label block">
                {t('reminders.notes')}
              </label>
              <textarea
                id="reminder-notes"
                rows={3}
                maxLength={500}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                className="w-full rounded-md border border-border bg-surface px-4 py-3 text-body text-text-primary shadow-card transition hover:border-accent focus:border-primary-dark focus:outline-none focus-visible:outline-3 focus-visible:outline-primary-dark"
              />
              <p className="type-caption">{t('reminders.notesHint')}</p>
            </div>
            <label className="flex min-h-11 items-center gap-3 text-body-sm font-medium">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(event) =>
                  setForm((current) => ({ ...current, enabled: event.target.checked }))
                }
                className="h-5 w-5 accent-primary-dark"
              />
              {t('reminders.enabled')}
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={busy}>
                {t('reminders.save')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                }}
              >
                {t('reminders.cancel')}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {error ? (
        <Alert variant="error" title={t('reminders.title')}>
          <p>{error}</p>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => {
              setLoading(true);
              setError(null);
              void load();
            }}
          >
            {t('common.retry')}
          </Button>
        </Alert>
      ) : loading ? (
        <Skeleton className="h-24 w-full" />
      ) : reminders.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title={t('reminders.empty')}
          description={t('reminders.emptyBody')}
        />
      ) : (
        <ul className="space-y-3">
          {reminders.map((reminder) => (
            <li key={reminder.id}>
              <Card padding="sm" className="sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                    <BellRing aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1 basis-48">
                    <h2 className="type-h3 break-words">{reminder.title}</h2>
                    <p className="type-body-sm text-text-secondary-strong">
                      {reminder.medicineLabel} ·{' '}
                      <time dateTime={reminder.remindAt}>
                        {dateFormat.format(new Date(reminder.remindAt))}
                      </time>{' '}
                      · {repeatLabel[reminder.repeatRule]}
                    </p>
                    {reminder.notes ? (
                      <p className="type-body-sm mt-1 break-words whitespace-pre-wrap">
                        {reminder.notes}
                      </p>
                    ) : null}
                  </div>
                  <Badge variant={reminder.enabled ? 'success' : 'neutral'}>
                    {reminder.enabled ? t('reminders.enabled') : t('reminders.disabled')}
                  </Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    aria-pressed={reminder.enabled}
                    onClick={() => void handleToggleEnabled(reminder)}
                  >
                    {reminder.enabled ? t('reminders.disabled') : t('reminders.enabled')}
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Pencil aria-hidden="true" className="h-4 w-4" />}
                    onClick={() => openEdit(reminder)}
                  >
                    {t('common.edit')}
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
                    aria-label={`${t('reminders.delete')}: ${reminder.title}`}
                    onClick={() => setDeleteTarget(reminder)}
                  >
                    {t('reminders.delete')}
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title={t('reminders.delete')}
        description={t('reminders.deleteConfirm')}
        confirmLabel={t('reminders.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
