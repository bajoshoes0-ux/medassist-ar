import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { chunkText, pickVoice, voicesForLanguage, type SpeechUtteranceLike } from './speech';
import { useSpeech } from './useSpeech';
import { createMockSynth } from './mockSpeech';

describe('chunkText', () => {
  it('keeps short text as one chunk and preserves words when splitting', () => {
    expect(chunkText('Hello world.')).toEqual(['Hello world.']);
    const long = Array.from({ length: 30 }, (_, i) => `Sentence number ${i} is here.`).join(' ');
    const chunks = chunkText(long, 80);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join(' ')).toBe(long);
    expect(chunks.every((chunk) => chunk.length <= 80)).toBe(true);
  });

  it('returns no chunks for empty text', () => {
    expect(chunkText('   ')).toEqual([]);
  });
});

describe('voice selection', () => {
  const voices = [
    { name: 'English UK', lang: 'en-GB', voiceURI: 'en-gb' },
    { name: 'French', lang: 'fr-FR', voiceURI: 'fr' },
    { name: 'Arabic', lang: 'ar-SA', voiceURI: 'ar' },
  ];

  it('matches voices by language, exact region first', () => {
    expect(voicesForLanguage(voices, 'fr-FR').map((v) => v.voiceURI)).toEqual(['fr']);
    expect(pickVoice(voices, 'ar-SA')?.voiceURI).toBe('ar');
    expect(pickVoice(voices, 'de-DE')).toBeNull();
  });

  it('honours an explicitly preferred matching voice', () => {
    const two = [...voices, { name: 'French 2', lang: 'fr-CA', voiceURI: 'fr2' }];
    expect(pickVoice(two, 'fr-FR', 'fr2')?.voiceURI).toBe('fr2');
    expect(pickVoice(two, 'fr-FR', 'en-gb')?.voiceURI).toBe('fr');
  });
});

describe('useSpeech', () => {
  it('is unavailable without speechSynthesis', () => {
    const { result } = renderHook(() => useSpeech({ synth: null }));
    expect(result.current.state).toBe('unavailable');
    expect(result.current.supported).toBe(false);
    act(() => result.current.speak('Hello', { lang: 'en-GB' }));
    expect(result.current.state).toBe('unavailable');
  });

  it('speaks with lang + matching voice, then returns to idle on end', () => {
    const mock = createMockSynth();
    const { result } = renderHook(() =>
      useSpeech({ synth: mock.synth, createUtteranceFn: mock.createUtterance }),
    );
    act(() => result.current.speak('Bonjour le monde.', { lang: 'fr-FR' }));
    expect(result.current.state).toBe('speaking');
    expect(mock.utterances).toHaveLength(1);
    expect(mock.utterances[0].lang).toBe('fr-FR');
    expect(mock.utterances[0].voice?.voiceURI).toBe('fr-voice');
    act(() => mock.utterances[0].onend?.());
    expect(result.current.state).toBe('idle');
  });

  it('falls back to default voice (null) with lang set when no voice matches', () => {
    const mock = createMockSynth([]);
    const { result } = renderHook(() =>
      useSpeech({ synth: mock.synth, createUtteranceFn: mock.createUtterance }),
    );
    act(() => result.current.speak('مرحبا.', { lang: 'ar-SA' }));
    expect(mock.utterances[0].voice).toBeNull();
    expect(mock.utterances[0].lang).toBe('ar-SA');
  });

  it('pause/resume/stop drive the synth and state', () => {
    const mock = createMockSynth();
    const { result } = renderHook(() =>
      useSpeech({ synth: mock.synth, createUtteranceFn: mock.createUtterance }),
    );
    act(() => result.current.pause()); // no-op while idle
    expect(mock.synth.pause).not.toHaveBeenCalled();
    act(() => result.current.speak('Hello.', { lang: 'en-GB' }));
    act(() => result.current.pause());
    expect(result.current.state).toBe('paused');
    expect(mock.synth.pause).toHaveBeenCalledOnce();
    act(() => result.current.resume());
    expect(result.current.state).toBe('speaking');
    expect(mock.synth.resume).toHaveBeenCalledOnce();
    act(() => result.current.stop());
    expect(result.current.state).toBe('idle');
    expect(mock.synth.cancel).toHaveBeenCalled();
  });

  it('new speak cancels previous speech; canceled errors are not failures', () => {
    const mock = createMockSynth();
    const { result } = renderHook(() =>
      useSpeech({ synth: mock.synth, createUtteranceFn: mock.createUtterance }),
    );
    act(() => result.current.speak('First.', { lang: 'en-GB' }));
    const first = mock.utterances[0];
    act(() => result.current.speak('Second.', { lang: 'en-GB' }));
    expect(mock.synth.cancel).toHaveBeenCalled();
    expect(result.current.state).toBe('speaking');
    act(() => first.onerror?.({ error: 'canceled' }));
    expect(result.current.state).toBe('speaking');
    act(() => mock.utterances[1].onend?.());
    expect(result.current.state).toBe('idle');
  });

  it('surfaces real speech errors', () => {
    const mock = createMockSynth();
    const { result } = renderHook(() =>
      useSpeech({ synth: mock.synth, createUtteranceFn: mock.createUtterance }),
    );
    act(() => result.current.speak('Hello.', { lang: 'en-GB' }));
    act(() => mock.utterances[0].onerror?.({ error: 'synthesis-failed' }));
    expect(result.current.state).toBe('error');
  });

  it('queues long text in chunks', () => {
    const mock = createMockSynth();
    const { result } = renderHook(() =>
      useSpeech({ synth: mock.synth, createUtteranceFn: mock.createUtterance }),
    );
    const long = Array.from({ length: 20 }, (_, i) => `Sentence ${i} with some words here.`).join(
      ' ',
    );
    act(() => result.current.speak(long, { lang: 'en-GB' }));
    expect(mock.utterances.length).toBe(1);
    act(() => mock.utterances[0].onend?.());
    expect(mock.utterances.length).toBe(2);
    expect(result.current.state).toBe('speaking');
  });

  it('refreshes voices on voiceschanged and cancels on unmount', () => {
    const mock = createMockSynth([]);
    const { result, unmount } = renderHook(() =>
      useSpeech({ synth: mock.synth, createUtteranceFn: mock.createUtterance }),
    );
    expect(result.current.voices).toEqual([]);
    mock.setVoices([{ name: 'Arabic', lang: 'ar-SA', voiceURI: 'ar' }]);
    act(() => mock.fireVoicesChanged());
    expect(result.current.voices).toHaveLength(1);
    act(() => result.current.speak('Hello.', { lang: 'en-GB' }));
    const cancel = vi.mocked(mock.synth.cancel);
    cancel.mockClear();
    unmount();
    expect(cancel).toHaveBeenCalled();
  });

  it('utterance factory type sanity', () => {
    const mock = createMockSynth();
    const utterance: SpeechUtteranceLike = mock.createUtterance('x');
    expect(utterance.text).toBe('x');
  });
});
