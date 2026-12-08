import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { GameSettings } from '../types/game';

/**
 * Preloaded, pooled SFX. Players are created once and rewound on play, so
 * there's no allocation or file I/O during gameplay.
 *
 * Music: add assets/audio/music/*.mp3 and a `playMusic()` alongside these
 * (one looping player, volume from settings.musicVolume).
 */
const SFX_SOURCES = {
  jump: require('../../assets/audio/sfx/jump.wav'),
  coin: require('../../assets/audio/sfx/coin.wav'),
  star: require('../../assets/audio/sfx/star.wav'),
  hurt: require('../../assets/audio/sfx/hurt.wav'),
  win: require('../../assets/audio/sfx/win.wav'),
} as const;

export type SfxName = keyof typeof SFX_SOURCES;

class AudioManagerImpl {
  private players = new Map<SfxName, AudioPlayer>();
  private settings: Pick<GameSettings, 'sfxEnabled' | 'sfxVolume'> = { sfxEnabled: true, sfxVolume: 0.8 };
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    try {
      // Game audio mixes with the user's music and respects the silent switch.
      await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
    } catch {
      // Not fatal (e.g. web without user gesture yet).
    }
    for (const name of Object.keys(SFX_SOURCES) as SfxName[]) {
      this.players.set(name, createAudioPlayer(SFX_SOURCES[name]));
    }
    this.applyVolume();
  }

  applySettings(settings: GameSettings): void {
    this.settings = settings;
    this.applyVolume();
  }

  play(name: SfxName): void {
    if (!this.settings.sfxEnabled) return;
    const p = this.players.get(name);
    if (!p) return;
    p.seekTo(0).catch(() => {});
    p.play();
  }

  private applyVolume(): void {
    for (const p of this.players.values()) p.volume = this.settings.sfxVolume;
  }
}

export const AudioManager = new AudioManagerImpl();
