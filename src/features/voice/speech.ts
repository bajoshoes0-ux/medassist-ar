/**
 * Web Speech API (speechSynthesis) primitives — PROMPT 11.
 *
 * Voice guidance only ever reads text that is already displayed; this
 * module knows nothing about medicines and adds no content of its own.
 * Availability varies by browser/device: callers must handle the
 * `unavailable` state and keep the text readable on screen.
 */

export type SpeechState = 'idle' | 'speaking' | 'paused' | 'unavailable' | 'error';

export interface SpeechVoiceLike {
  name: string;
  lang: string;
  voiceURI: string;
  default?: boolean;
}

export interface SpeechUtteranceLike {
  text: string;
  lang: string;
  voice: SpeechVoiceLike | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
}

export interface SpeechSynthesisLike {
  speak: (utterance: SpeechUtteranceLike) => void;
  cancel: () => void;
  pause: () => void;
  resume: () => void;
  getVoices: () => SpeechVoiceLike[];
  addEventListener?: (type: 'voiceschanged', listener: () => void) => void;
  removeEventListener?: (type: 'voiceschanged', listener: () => void) => void;
  onvoiceschanged?: (() => void) | null;
}

export type UtteranceFactory = (text: string) => SpeechUtteranceLike;

/** The real browser synth, or null when speechSynthesis is unavailable. */
export function getSpeechSynthesis(): SpeechSynthesisLike | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const synth = window.speechSynthesis;
  if (!synth || typeof synth.speak !== 'function') return null;
  return synth as unknown as SpeechSynthesisLike;
}

export function createUtterance(text: string): SpeechUtteranceLike {
  return new window.SpeechSynthesisUtterance(text) as unknown as SpeechUtteranceLike;
}

/** Primary language subtag, e.g. "fr" from "fr-FR" / "fr_FR". */
export function primarySubtag(lang: string): string {
  return lang.toLowerCase().replace('_', '-').split('-')[0] ?? '';
}

/** Voices whose language matches `lang` (exact region first, then primary). */
export function voicesForLanguage(voices: SpeechVoiceLike[], lang: string): SpeechVoiceLike[] {
  const wanted = lang.toLowerCase().replace('_', '-');
  const primary = primarySubtag(lang);
  const exact = voices.filter((voice) => voice.lang.toLowerCase().replace('_', '-') === wanted);
  const sameLanguage = voices.filter(
    (voice) => primarySubtag(voice.lang) === primary && !exact.includes(voice),
  );
  return [...exact, ...sameLanguage];
}

/**
 * Preferred voice for a language: the explicitly chosen voice when it
 * matches, else the first matching voice, else null (caller falls back
 * to the device default voice with `lang` still set on the utterance).
 */
export function pickVoice(
  voices: SpeechVoiceLike[],
  lang: string,
  preferredVoiceURI?: string,
): SpeechVoiceLike | null {
  const matching = voicesForLanguage(voices, lang);
  if (preferredVoiceURI) {
    const preferred = matching.find((voice) => voice.voiceURI === preferredVoiceURI);
    if (preferred) return preferred;
  }
  return matching[0] ?? null;
}

const MAX_CHUNK_LENGTH = 220;

/**
 * Split long text into sentence-sized chunks. Some browsers (notably
 * Chrome with remote voices) silently stop very long utterances; queueing
 * short chunks avoids that. Splitting never changes the words — chunks
 * joined with a space reproduce the input (whitespace normalised).
 */
export function chunkText(text: string, maxLength = MAX_CHUNK_LENGTH): string[] {
  const normalised = text.replace(/\s+/g, ' ').trim();
  if (!normalised) return [];
  const sentences = normalised.match(/[^.!?؟…]+[.!?؟…]+["'»)]?\s*|[^.!?؟…]+$/g) ?? [normalised];
  const chunks: string[] = [];
  let current = '';
  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = '';
  };
  for (const sentence of sentences) {
    const piece = sentence.trim();
    if (!piece) continue;
    if (piece.length > maxLength) {
      flush();
      // Hard-split an over-long sentence on word boundaries.
      let rest = piece;
      while (rest.length > maxLength) {
        const cut = rest.lastIndexOf(' ', maxLength);
        const index = cut > 0 ? cut : maxLength;
        chunks.push(rest.slice(0, index).trim());
        rest = rest.slice(index).trim();
      }
      if (rest) current = rest;
      continue;
    }
    if (current && current.length + 1 + piece.length > maxLength) flush();
    current = current ? `${current} ${piece}` : piece;
  }
  flush();
  return chunks;
}
