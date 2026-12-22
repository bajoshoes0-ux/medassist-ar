import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';

import { LanguageProvider } from '../../i18n/LanguageContext';
import { VoiceControls } from './VoiceControls';
import { createMockSynth } from './mockSpeech';
import type { SpeechVoiceLike } from './speech';

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
});

function renderControls(voices?: SpeechVoiceLike[]) {
  const mock = createMockSynth(voices);
  render(
    <MemoryRouter>
      <LanguageProvider>
        <VoiceControls
          synth={mock.synth}
          createUtteranceFn={mock.createUtterance}
          actions={[
            { id: 'info', label: 'Read medicine information aloud', buildText: () => 'Info text.' },
            { id: 'warnings', label: 'Read warnings aloud', buildText: () => 'Warnings text.' },
          ]}
        />
      </LanguageProvider>
    </MemoryRouter>,
  );
  return mock;
}

describe('VoiceControls', () => {
  it('play/pause/resume/stop with correct disabled states and live status', () => {
    const mock = renderControls();

    const pause = screen.getByRole('button', { name: 'Pause' });
    const stop = screen.getByRole('button', { name: 'Stop' });
    expect(pause).toBeDisabled();
    expect(stop).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Ready to read aloud.');

    fireEvent.click(screen.getByRole('button', { name: 'Read warnings aloud' }));
    expect(mock.utterances[0].text).toBe('Warnings text.');
    expect(screen.getByRole('status')).toHaveTextContent('Speaking…');
    expect(pause).toBeEnabled();
    expect(stop).toBeEnabled();

    fireEvent.click(pause);
    expect(screen.getByRole('status')).toHaveTextContent('Paused.');
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.getByRole('status')).toHaveTextContent('Speaking…');

    fireEvent.click(stop);
    expect(screen.getByRole('status')).toHaveTextContent('Ready to read aloud.');
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
  });

  it('language selector offers Français/العربية/English and syncs UI + dir', () => {
    renderControls();
    const select = screen.getByLabelText('Voice language');
    expect(screen.getByRole('option', { name: 'Français' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'العربية' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'English' })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'ar' } });
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByRole('heading', { name: /الإرشاد الصوتي/ })).toBeInTheDocument();
  });

  it('shows a voice selector only when multiple voices match the language', () => {
    renderControls([
      { name: 'English A', lang: 'en-GB', voiceURI: 'a' },
      { name: 'English B', lang: 'en-US', voiceURI: 'b' },
    ]);
    expect(screen.getByLabelText('Voice')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /English B/ })).toBeInTheDocument();
  });

  it('honest note when no voice exists for the language', () => {
    renderControls([{ name: 'French only', lang: 'fr-FR', voiceURI: 'fr' }]);
    expect(screen.getByText(/No voice for the selected language/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Voice')).not.toBeInTheDocument();
  });

  it('unavailable speechSynthesis shows a clear message, no play buttons', () => {
    render(
      <MemoryRouter>
        <LanguageProvider>
          <VoiceControls
            synth={null}
            actions={[{ id: 'info', label: 'Read aloud', buildText: () => 'Text.' }]}
          />
        </LanguageProvider>
      </MemoryRouter>,
    );
    expect(screen.getAllByText(/Voice guidance is not available in this browser/)).not.toHaveLength(
      0,
    );
    expect(screen.queryByRole('button', { name: 'Read aloud' })).not.toBeInTheDocument();
  });
});
