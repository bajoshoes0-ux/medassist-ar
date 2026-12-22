import { useCallback, useEffect, useRef, useState } from 'react';

import {
  chunkText,
  createUtterance,
  getSpeechSynthesis,
  pickVoice,
  type SpeechState,
  type SpeechSynthesisLike,
  type SpeechUtteranceLike,
  type SpeechVoiceLike,
  type UtteranceFactory,
} from './speech';

export interface SpeakOptions {
  /** BCP-47 language for the utterance, e.g. "fr-FR". */
  lang: string;
  /** Explicit voice chosen by the user, when it matches the language. */
  voiceURI?: string;
}

export interface UseSpeechOptions {
  /** Injectable synth (tests mock speechSynthesis; no real audio). */
  synth?: SpeechSynthesisLike | null;
  /** Injectable utterance factory (tests). */
  createUtteranceFn?: UtteranceFactory;
}

export interface UseSpeechResult {
  state: SpeechState;
  supported: boolean;
  voices: SpeechVoiceLike[];
  speak: (text: string, options: SpeakOptions) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

/**
 * Speech state machine over speechSynthesis (PROMPT 11):
 * idle → speaking ⇄ paused → idle, plus unavailable / error.
 *
 * - Long text is queued as sentence chunks (see chunkText).
 * - Starting a new speak cancels the previous one.
 * - Unmount cancels speech, so leaving the page never leaves audio
 *   running; VoiceControls additionally stops on route change.
 * - Intentional stops swallow the resulting canceled/interrupted error
 *   events instead of surfacing them as failures.
 */
export function useSpeech(options: UseSpeechOptions = {}): UseSpeechResult {
  const [synth] = useState<SpeechSynthesisLike | null>(() =>
    options.synth !== undefined ? options.synth : getSpeechSynthesis(),
  );
  const [factory] = useState<UtteranceFactory>(() => options.createUtteranceFn ?? createUtterance);

  const [state, setState] = useState<SpeechState>(synth ? 'idle' : 'unavailable');
  const [voices, setVoices] = useState<SpeechVoiceLike[]>(() =>
    synth ? safeGetVoices(synth) : [],
  );

  const queueRef = useRef<string[]>([]);
  const speakOptionsRef = useRef<SpeakOptions>({ lang: 'en-GB' });
  const generationRef = useRef(0);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Voice list often loads asynchronously; refresh on voiceschanged.
  useEffect(() => {
    if (!synth) return;
    const refresh = () => setVoices(safeGetVoices(synth));
    refresh();
    synth.addEventListener?.('voiceschanged', refresh);
    return () => synth.removeEventListener?.('voiceschanged', refresh);
  }, [synth]);

  const speakNextRef = useRef<(generation: number) => void>(() => undefined);
  const speakNext = useCallback(
    (generation: number) => {
      if (!synth || generation !== generationRef.current) return;
      const chunk = queueRef.current.shift();
      if (chunk === undefined) {
        setState('idle');
        return;
      }
      const { lang, voiceURI } = speakOptionsRef.current;
      let utterance: SpeechUtteranceLike;
      try {
        utterance = factory(chunk);
      } catch {
        setState('error');
        return;
      }
      utterance.lang = lang;
      utterance.voice = pickVoice(safeGetVoices(synth), lang, voiceURI);
      utterance.onend = () => {
        if (generation === generationRef.current) speakNextRef.current(generation);
      };
      utterance.onerror = (event) => {
        if (generation !== generationRef.current) return;
        // Cancel/interrupt errors from our own stop()/new speak() are not
        // failures; anything else is surfaced honestly.
        if (event.error === 'canceled' || event.error === 'interrupted') return;
        queueRef.current = [];
        setState('error');
      };
      try {
        synth.speak(utterance);
      } catch {
        queueRef.current = [];
        setState('error');
      }
    },
    [synth, factory],
  );
  useEffect(() => {
    speakNextRef.current = speakNext;
  }, [speakNext]);

  const stop = useCallback(() => {
    generationRef.current += 1;
    queueRef.current = [];
    if (!synth) return;
    try {
      synth.cancel();
    } catch {
      // Nothing to cancel; state below still settles.
    }
    setState((previous) => (previous === 'unavailable' ? previous : 'idle'));
  }, [synth]);

  const speak = useCallback(
    (text: string, speakOptions: SpeakOptions) => {
      if (!synth) {
        setState('unavailable');
        return;
      }
      const chunks = chunkText(text);
      if (chunks.length === 0) return;
      // New speak supersedes any current speech.
      generationRef.current += 1;
      const generation = generationRef.current;
      try {
        synth.cancel();
      } catch {
        // Continue: speak() below will surface a real failure as error.
      }
      queueRef.current = chunks;
      speakOptionsRef.current = speakOptions;
      setState('speaking');
      speakNext(generation);
    },
    [synth, speakNext],
  );

  const pause = useCallback(() => {
    if (!synth || stateRef.current !== 'speaking') return;
    try {
      synth.pause();
      setState('paused');
    } catch {
      setState('error');
    }
  }, [synth]);

  const resume = useCallback(() => {
    if (!synth || stateRef.current !== 'paused') return;
    try {
      synth.resume();
      setState('speaking');
    } catch {
      setState('error');
    }
  }, [synth]);

  // Cancel on unmount: no orphaned audio after leaving the page.
  useEffect(() => {
    return () => {
      generationRef.current += 1;
      queueRef.current = [];
      try {
        synth?.cancel();
      } catch {
        // Unmount cleanup must never throw.
      }
    };
  }, [synth]);

  return { state, supported: Boolean(synth), voices, speak, pause, resume, stop };
}

function safeGetVoices(synth: SpeechSynthesisLike): SpeechVoiceLike[] {
  try {
    return synth.getVoices() ?? [];
  } catch {
    return [];
  }
}
