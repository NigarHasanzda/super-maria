import { useEffect } from 'react';
import { Platform } from 'react-native';
import type { InputState } from '../../types/game';

export type InputKey = keyof InputState;

/**
 * A single mutable input object shared by touch controls, keyboard and the
 * engine. Writing to it never triggers React renders; the engine samples it
 * on every fixed step.
 */
export function createInputState(): InputState {
  return { left: false, right: false, jump: false, down: false };
}

export function resetInput(input: InputState): void {
  input.left = input.right = input.jump = input.down = false;
}

const KEY_MAP: Record<string, InputKey> = {
  ArrowLeft: 'left',
  a: 'left',
  ArrowRight: 'right',
  d: 'right',
  ArrowUp: 'jump',
  w: 'jump',
  ' ': 'jump',
  ArrowDown: 'down',
  s: 'down',
};

/** Keyboard support for web/dev testing. No-op on native. */
export function useKeyboardInput(input: InputState, enabled: boolean): void {
  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled) return;
    const set = (value: boolean) => (e: KeyboardEvent) => {
      const key = KEY_MAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!key) return;
      e.preventDefault();
      input[key] = value;
    };
    const down = set(true);
    const up = set(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      resetInput(input);
    };
  }, [input, enabled]);
}
