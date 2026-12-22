/**
 * Mock speechSynthesis for tests (PROMPT 11). Test-only helper: records
 * utterances so tests can drive onend/onerror deterministically.
 * Not imported by production code.
 */
import { vi } from 'vitest';

import type { SpeechSynthesisLike, SpeechUtteranceLike, SpeechVoiceLike } from './speech';

export const DEFAULT_MOCK_VOICES: SpeechVoiceLike[] = [
  { name: 'English Voice', lang: 'en-GB', voiceURI: 'en-voice' },
  { name: 'French Voice', lang: 'fr-FR', voiceURI: 'fr-voice' },
  { name: 'Arabic Voice', lang: 'ar-SA', voiceURI: 'ar-voice' },
];

export function createMockSynth(initialVoices: SpeechVoiceLike[] = DEFAULT_MOCK_VOICES) {
  let voices = initialVoices;
  const utterances: SpeechUtteranceLike[] = [];
  const listeners = new Set<() => void>();

  const synth: SpeechSynthesisLike = {
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(() => voices),
    addEventListener: vi.fn((_type: 'voiceschanged', listener: () => void) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: 'voiceschanged', listener: () => void) => {
      listeners.delete(listener);
    }),
  };

  const createUtterance = (text: string): SpeechUtteranceLike => {
    const utterance: SpeechUtteranceLike = {
      text,
      lang: '',
      voice: null,
      onend: null,
      onerror: null,
    };
    utterances.push(utterance);
    return utterance;
  };

  return {
    synth,
    utterances,
    createUtterance,
    setVoices(next: SpeechVoiceLike[]) {
      voices = next;
    },
    fireVoicesChanged() {
      listeners.forEach((listener) => listener());
    },
  };
}
