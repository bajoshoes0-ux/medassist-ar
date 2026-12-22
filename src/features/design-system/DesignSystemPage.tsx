import { useState } from 'react';
import { Bell, HeartPulse, Inbox, Plus, ScanLine, Search, Settings, Trash2 } from 'lucide-react';

import { Disclaimer } from '../../components/shared/Disclaimer';
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  Dropdown,
  EmptyState,
  IconButton,
  Input,
  LoadingSpinner,
  Modal,
  SearchInput,
  Skeleton,
  Tabs,
  Tooltip,
} from '../../components/ui';
import { colorTokens } from '../../styles/tokens';

const swatches: Array<{ name: string; value: string; note: string }> = [
  { name: 'Primary', value: colorTokens.primary, note: 'Large surfaces, icons, accents' },
  {
    name: 'Primary dark',
    value: colorTokens.primaryDark,
    note: 'Buttons + links — white text 5.01:1',
  },
  { name: 'Background', value: colorTokens.background, note: 'App background' },
  { name: 'Surface', value: colorTokens.surface, note: 'Cards and panels' },
  { name: 'Secondary background', value: colorTokens.surfaceSecondary, note: 'Quiet fills' },
  {
    name: 'Text primary',
    value: colorTokens.textPrimary,
    note: 'Body text — 11.35:1 on background',
  },
  {
    name: 'Text secondary',
    value: colorTokens.textSecondary,
    note: 'Large/decorative only — 3.70:1',
  },
  {
    name: 'Text secondary strong',
    value: colorTokens.textSecondaryStrong,
    note: 'Derived — small secondary text 5.46:1',
  },
  { name: 'Border', value: colorTokens.border, note: 'Hairlines and dividers' },
  { name: 'Success', value: colorTokens.success, note: 'Icons/fills; text uses success-strong' },
  { name: 'Warning', value: colorTokens.warning, note: 'Icons/fills; text uses warning-strong' },
  { name: 'Error', value: colorTokens.error, note: 'Icons/fills; text uses error-strong' },
  { name: 'Accent', value: colorTokens.accent, note: 'Soft highlights with dark text — 7.84:1' },
];

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div>
        <h2 id={id} className="type-h2">
          {title}
        </h2>
        <p className="type-body-sm mt-1 text-text-secondary-strong">{description}</p>
      </div>
      {children}
    </section>
  );
}

export function DesignSystemPage() {
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [language, setLanguage] = useState<string | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [alertVisible, setAlertVisible] = useState(true);

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <Badge>Internal showcase</Badge>
        <h1 className="type-h1 sm:text-display">Design system</h1>
        <p className="type-body max-w-2xl text-text-secondary-strong">
          The visual foundation of MedAssist AR: a light, calm, trustworthy healthcare interface.
          Every component below is reusable, keyboard accessible and built only from design tokens.
        </p>
      </header>

      <Section
        id="palette"
        title="Colour palette"
        description="Exact brief colours as tokens, with derived accessible variants where a colour cannot carry small text."
      >
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {swatches.map((swatch) => (
            <li key={swatch.name}>
              <Card padding="sm" className="h-full">
                <span
                  aria-hidden="true"
                  className="block h-14 rounded-md border border-border"
                  style={{ backgroundColor: swatch.value }}
                />
                <p className="type-label mt-3">{swatch.name}</p>
                <p className="type-caption font-mono">{swatch.value}</p>
                <p className="type-caption mt-1">{swatch.note}</p>
              </Card>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="typography"
        title="Typography"
        description="Inter, bundled with the app. One clear hierarchy, comfortable line heights."
      >
        <Card className="space-y-3">
          <p className="type-display">Display — Understand clearly</p>
          <p className="type-h1">Heading 1 — Scan packaging</p>
          <p className="type-h2">Heading 2 — Medication information</p>
          <p className="type-h3">Heading 3 — How recognition works</p>
          <p className="type-body">
            Body — MedAssist AR helps you read medicine packaging with barcode scanning and OCR,
            then presents the information in a structured, accessible way.
          </p>
          <p className="type-body-sm text-text-secondary-strong">
            Small body — Secondary explanations and supporting details stay readable at this size.
          </p>
          <p className="type-label">Form label</p>
          <p className="type-caption">Caption — timestamps, hints and footnotes.</p>
          <p className="type-overline">Overline label</p>
        </Card>
      </Section>

      <Section
        id="buttons"
        title="Buttons"
        description="Primary, secondary, ghost and danger, with loading, disabled and icon states."
      >
        <Card className="flex flex-wrap items-center gap-3">
          <Button icon={<ScanLine aria-hidden="true" className="h-5 w-5" />}>Scan packaging</Button>
          <Button variant="secondary">Learn more</Button>
          <Button variant="ghost">Skip for now</Button>
          <Button variant="danger" icon={<Trash2 aria-hidden="true" className="h-5 w-5" />}>
            Delete
          </Button>
          <Button loading>Saving</Button>
          <Button disabled>Unavailable</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Tooltip content="Notifications">
            <IconButton aria-label="Notifications" variant="secondary">
              <Bell aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          </Tooltip>
          <Tooltip content="Add a reminder">
            <IconButton aria-label="Add a reminder" variant="primary">
              <Plus aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          </Tooltip>
        </Card>
      </Section>

      <Section
        id="forms"
        title="Forms"
        description="Labels, helper text and errors are programmatically associated with their fields."
      >
        <Card className="grid gap-5 sm:grid-cols-2">
          <SearchInput
            label="Search medicines"
            value={search}
            onValueChange={setSearch}
            placeholder="Type a product name…"
          />
          <Input
            label="Display name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            helperText="Shown in your personal reminders."
            placeholder="Your name"
            icon={<HeartPulse aria-hidden="true" className="h-5 w-5" />}
          />
          <Input
            label="Email"
            type="email"
            defaultValue="not-an-email"
            error="Enter a valid email address."
            required
          />
          <Dropdown
            label="Interface language"
            value={language}
            onValueChange={setLanguage}
            placeholder="Choose a language"
            options={[
              { value: 'en', label: 'English' },
              { value: 'fr', label: 'Français' },
              { value: 'ar', label: 'العربية' },
              { value: 'es', label: 'Español (soon)', disabled: true },
            ]}
          />
        </Card>
      </Section>

      <Section
        id="feedback"
        title="Badges, alerts and loading"
        description="Status is never carried by colour alone — icons and text always accompany it."
      >
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center gap-2">
            <Badge>Primary</Badge>
            <Badge variant="neutral">Neutral</Badge>
            <Badge variant="success">Recognised</Badge>
            <Badge variant="warning">Check packaging</Badge>
            <Badge variant="error">Not recognised</Badge>
            <Badge variant="info">Educational</Badge>
            <LoadingSpinner label="Loading example" />
          </Card>
          <Alert variant="info" title="Tip">
            Hold the packaging steady and keep the barcode inside the frame.
          </Alert>
          <Alert variant="success" title="Packaging recognised">
            The product information is ready to review.
          </Alert>
          {alertVisible ? (
            <Alert variant="warning" title="Low light" onDismiss={() => setAlertVisible(false)}>
              Recognition works better in brighter light.
            </Alert>
          ) : null}
          <Alert variant="error" title="Camera unavailable">
            Check the camera permission in your browser settings, then try again.
          </Alert>
          <Card aria-label="Loading skeleton example" className="space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton variant="circle" className="h-12 w-12" />
              <div className="flex-1 space-y-2">
                <Skeleton variant="text" className="w-1/2" />
                <Skeleton variant="text" className="w-3/4" />
              </div>
            </div>
            <Skeleton className="h-24" />
          </Card>
        </div>
      </Section>

      <Section
        id="navigation"
        title="Tabs and empty states"
        description="Tabs support arrow-key navigation; empty states explain the next step."
      >
        <Card>
          <Tabs
            ariaLabel="Example tabs"
            items={[
              {
                id: 'overview',
                label: 'Overview',
                content: (
                  <p className="type-body-sm text-text-secondary-strong">
                    A calm summary of what was recognised on the packaging.
                  </p>
                ),
              },
              {
                id: 'details',
                label: 'Details',
                content: (
                  <p className="type-body-sm text-text-secondary-strong">
                    Structured fields extracted from the packaging, shown for review.
                  </p>
                ),
              },
              {
                id: 'guidance',
                label: 'Guidance',
                content: (
                  <p className="type-body-sm text-text-secondary-strong">
                    Visual guidance in the augmented view, always with the educational disclaimer.
                  </p>
                ),
              },
            ]}
          />
        </Card>
        <EmptyState
          icon={Inbox}
          title="No scans yet"
          description="When you scan medicine packaging, recognised products will appear here."
          action={
            <Button icon={<Search aria-hidden="true" className="h-5 w-5" />}>Scan packaging</Button>
          }
        />
      </Section>

      <Section
        id="overlays"
        title="Modal and dialog"
        description="Escape closes, focus is trapped inside and returned to the button that opened it."
      >
        <Card className="flex flex-wrap gap-3">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open confirm dialog
          </Button>
          <Tooltip content="Settings are a placeholder for now">
            <IconButton aria-label="Settings example" variant="ghost">
              <Settings aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          </Tooltip>
        </Card>
      </Section>

      <Disclaimer />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="About this prototype"
        description="MedAssist AR is an educational prototype for medicine packaging recognition."
        footer={<Button onClick={() => setModalOpen(false)}>Understood</Button>}
      >
        <p className="type-body-sm text-text-secondary-strong">
          It displays structured information from packaging. It never diagnoses, prescribes
          medication, or recommends dosage.
        </p>
      </Modal>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Clear scan history?"
        description="This removes the example history from this device. This action cannot be undone."
        confirmLabel="Clear history"
        destructive
        onConfirm={() => undefined}
      />
    </div>
  );
}
