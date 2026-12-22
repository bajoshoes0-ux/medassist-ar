import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Pause, Play, Square, Volume2 } from 'lucide-react';

import { useLanguage } from '../../i18n/LanguageContext';
import { LANGUAGES, isLanguage } from '../../i18n/translations';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { voicesForLanguage, type SpeechSynthesisLike, type UtteranceFactory } from './speech';
import { useSpeech } from './useSpeech';

export interface VoiceAction {
  id: string;
  /** Button label, e.g. "Read medicine information aloud". */
  label: string;
  /** Builds the exact text to read (displayed information only). */
  buildText: () => string;
}

export interface VoiceControlsProps {
  actions: VoiceAction[];
  /** Injectable synth/utterance factory (tests; no real audio). */
  synth?: SpeechSynthesisLike | null;
  createUtteranceFn?: UtteranceFactory;
}

const selectClass =
  'min-h-11 w-full rounded-md border border-border bg-surface px-3 text-body-sm text-text-primary shadow-card transition hover:border-accent focus:border-primary-dark focus:outline-none';

/**
 * Voice guidance controls (PROMPT 11): play actions, pause/resume, stop,
 * language selector (synced with the app language) and a voice selector
 * when the device offers several voices for that language.
 *
 * Honest states: unsupported browser → clear message, text stays readable;
 * no voice for the language → note + default voice with lang set.
 * Speech stops on route change and unmount (useSpeech).
 */
export function VoiceControls({ actions, synth, createUtteranceFn }: VoiceControlsProps) {
  const { language, setLanguage, speechLang, t } = useLanguage();
  const { state, supported, voices, speak, pause, resume, stop } = useSpeech({
    synth,
    createUtteranceFn,
  });
  const [voiceURI, setVoiceURI] = useState('');
  const languageSelectId = useId();
  const voiceSelectId = useId();
  const headingId = useId();
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  // Stop speaking when navigating away (route change), not on first render.
  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    stop();
  }, [pathname, stop]);

  // A chosen voice only applies while it matches the current language.
  const matchingVoices = voicesForLanguage(voices, speechLang);
  const selectedVoiceURI = matchingVoices.some((voice) => voice.voiceURI === voiceURI)
    ? voiceURI
    : '';

  const isSpeaking = state === 'speaking';
  const isPaused = state === 'paused';
  const statusText =
    state === 'speaking'
      ? t('voice.speaking')
      : state === 'paused'
        ? t('voice.paused')
        : state === 'error'
          ? t('voice.error')
          : t('voice.ready');

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h2 id={headingId} className="type-h2 flex items-center gap-2">
        <Volume2 aria-hidden="true" className="h-6 w-6 shrink-0 text-primary-dark" />
        {t('voice.heading')}
      </h2>
      <Card className="space-y-4">
        <p className="type-body-sm text-text-secondary-strong">{t('voice.description')}</p>

        {!supported ? (
          <Alert variant="warning" title={t('voice.heading')}>
            <p>{t('voice.unavailable')}</p>
          </Alert>
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              {actions.map((action) => (
                <Button
                  key={action.id}
                  onClick={() =>
                    speak(action.buildText(), {
                      lang: speechLang,
                      voiceURI: selectedVoiceURI || undefined,
                    })
                  }
                  icon={<Play aria-hidden="true" className="h-4 w-4" />}
                  className="min-h-11"
                >
                  {action.label}
                </Button>
              ))}
              {isPaused ? (
                <Button
                  variant="secondary"
                  onClick={resume}
                  icon={<Play aria-hidden="true" className="h-4 w-4" />}
                  className="min-h-11"
                >
                  {t('voice.resume')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={pause}
                  disabled={!isSpeaking}
                  icon={<Pause aria-hidden="true" className="h-4 w-4" />}
                  className="min-h-11"
                >
                  {t('voice.pause')}
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={stop}
                disabled={!isSpeaking && !isPaused}
                icon={<Square aria-hidden="true" className="h-4 w-4" />}
                className="min-h-11"
              >
                {t('voice.stop')}
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor={languageSelectId} className="type-label block">
                  {t('voice.language')}
                </label>
                <select
                  id={languageSelectId}
                  value={language}
                  onChange={(event) => {
                    if (isLanguage(event.target.value)) setLanguage(event.target.value);
                  }}
                  className={selectClass}
                >
                  {LANGUAGES.map((entry) => (
                    <option key={entry.code} value={entry.code}>
                      {entry.label}
                    </option>
                  ))}
                </select>
              </div>

              {matchingVoices.length > 1 ? (
                <div className="space-y-1.5">
                  <label htmlFor={voiceSelectId} className="type-label block">
                    {t('voice.voice')}
                  </label>
                  <select
                    id={voiceSelectId}
                    value={selectedVoiceURI}
                    onChange={(event) => setVoiceURI(event.target.value)}
                    className={selectClass}
                  >
                    <option value="">{t('voice.defaultVoice')}</option>
                    {matchingVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            {matchingVoices.length === 0 ? (
              <p className="type-body-sm text-warning-strong">{t('voice.noVoiceForLanguage')}</p>
            ) : null}
          </>
        )}

        <p aria-live="polite" role="status" className="type-body-sm text-text-secondary-strong">
          {supported ? statusText : t('voice.unavailable')}
        </p>
      </Card>
    </section>
  );
}
