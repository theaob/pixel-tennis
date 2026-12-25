import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cap = vi.hoisted(() => ({ native: false, speak: vi.fn(() => Promise.resolve()) }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => cap.native },
  registerPlugin: () => ({ speak: cap.speak }),
}));

import { speak } from '../src/core/audio.js';
import { S } from '../src/core/save.js';

describe('umpire voice', () => {
  const web = { cancel: vi.fn(), speak: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    S.sound = S.voice = true;
    cap.native = false;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('uses the phone in the Android app, where the WebView has no speechSynthesis', () => {
    cap.native = true;
    speak('OUT!');
    expect(cap.speak).toHaveBeenCalledWith({ text: 'OUT', rate: 1.05, pitch: 0.9 });
  });

  it('uses speechSynthesis in a browser', () => {
    vi.stubGlobal('speechSynthesis', web);
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        constructor(text) {
          this.text = text;
        }
      },
    );
    speak('Deuce. Deciding point');
    expect(web.speak.mock.calls[0][0].text).toBe('Deuce. Deciding point');
    expect(cap.speak).not.toHaveBeenCalled();
  });

  it('stays quiet when the voice or the sound is off', () => {
    cap.native = true;
    S.voice = false;
    speak('NET!');
    S.voice = true;
    S.sound = false;
    speak('NET!');
    expect(cap.speak).not.toHaveBeenCalled();
  });
});
