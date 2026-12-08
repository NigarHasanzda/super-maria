# Super Maria

A 2D pixel-art forest platformer for iOS and Android, built with Expo (SDK 58), React Native and TypeScript. It runs landscape-only and full-screen, and saves everything locally. There is no login.

## Run

```bash
npm install
npx expo start            # press i / a / w; or scan the QR with Expo Go
npx expo start --web      # browser: arrow keys / WASD + Space
```

The app uses native modules (Skia, Reanimated, Gesture Handler). If the Expo Go build on your device doesn't match SDK 58, make a dev build with `npx expo run:ios` / `npx expo run:android`, or `eas build --profile development`.

Checks: `npm run typecheck` · `npx expo-doctor`

## Packages

```bash
npx expo install expo-router expo-linking expo-constants react-native-safe-area-context react-native-screens \
  @shopify/react-native-skia react-native-reanimated react-native-worklets react-native-gesture-handler \
  @react-native-async-storage/async-storage expo-screen-orientation expo-navigation-bar expo-system-ui \
  expo-audio expo-haptics expo-font expo-asset @expo/vector-icons react-dom react-native-web
npm install zustand
npx setup-skia-web public   # copies canvaskit.wasm for the web build
```

| Concern | Choice | Why |
|---|---|---|
| Rendering | `@shopify/react-native-skia` | One GPU canvas for the whole world. Props take Reanimated shared values directly, so nothing re-renders per frame. |
| Per-frame values | `react-native-reanimated` | Shared values bridge the engine to Skia, and `useFrameCallback` drives the menu animation. |
| Multi-touch controls | `react-native-gesture-handler` | RN's `Pressable` allows only one active responder, so holding Right while tapping Jump would fail. |
| State and saves | `zustand` + `persist` + AsyncStorage | Tiny, no providers, selector-based re-renders. |
| Navigation | `expo-router` | Project convention. Files in `src/app` only re-export screens. |

## Structure

```
src/
  app/                  Expo Router routes (thin wrappers) + _layout (orientation, fullscreen, hydration)
  screens/              MainMenu, LevelSelect, Game, Settings, HighScores
  components/
    ui/                 GlassButton, GlassIconButton, ScreenShell
    hud/                GameHUD, ControlButton (multi-touch hold)
    modals/             Pause / LevelComplete / GameOver
    scenery/            GameCanvas, LevelRenderer, ForestBackdrop (parallax)
    sprite/             SpriteAnimator, MenuHero
  game/
    engine/             GameLoop (fixed step), World (physics + rules), collision (AABB + grid), levelLoader
    input/              mutable InputState + keyboard (web)
    hooks/              useGameEngine (engine ⇄ React/Skia bridge)
    sprites/            sprite sheet definitions
  levels/               levelN.json + registry
  store/                useGameStore (persisted)
  audio/                AudioManager (pooled SFX)
  config/               physics + scoring constants
  theme/                colors + UI tokens
  types/                core interfaces
assets/
  sprites/ backgrounds/ audio/{sfx,music}/ fonts/
scripts/
  generate-placeholder-art.mjs
```

## How a frame works

```
Touch / keys ─▶ InputState (mutable, no React)
                     │
GameLoop (rAF) ─▶ World.step(1/60) × N   ← fixed timestep, clamped
                     │  events: coin, star, hurt, win, lose
                     ├─▶ HUD setState (only on events)
                     └─▶ render(alpha): interpolate → SharedValues ─▶ Skia (UI thread)
```

- **No React work per frame.** The player position, camera, animation frame and blink effect are all shared values. React re-renders only when a HUD number changes.
- **Deterministic physics at 60 Hz** on 60, 90 or 120 Hz screens, with interpolation so motion stays smooth.
- **Zero allocations in `World.step`.** A spatial grid keeps collision cost flat as levels grow.
- **Game feel:** coyote time, jump buffering, variable jump height, one-way platforms (press Down to drop through) and i-frames after a hit.

## Outfits

The catalog lives in `src/game/outfits.ts` (id, name, price). An outfit without its own art falls back to Maria's default sheet and shows **SOON**. To add art for an outfit:

```bash
python3 scripts/import-sprite-sheet.py assets/sprites/outfits/<id>-source.png --name <id>
```

Then set that outfit's `sheet:` line in `outfits.ts` (the comment there shows the exact line).

## Settings, rewards and credits

- **Settings** is a modal, opened from the title screen and from the pause menu. It covers music, SFX, vibration, button size and opacity, left-handed controls, reset progress and credits.
- **Daily reward:** the chest on the title screen gives +25 coins once per local calendar day.
- **Credits:** edit `src/config/credits.ts`.

## Adding a level

1. Copy `src/levels/level1.json` to `levelN.json`. Coordinates are in **tiles** (32 px). Use `oneWay: true` for platforms you can jump through.
2. Register it in `src/levels/index.ts`.

In development, `validateLevel()` throws on duplicate ids, missing sizes or an out-of-bounds spawn or goal.

## Art

- **Menu background:** `assets/backgrounds/new-bg.jpg`, a 1920×1080 JPEG (~325 KB) made from the full-size original in `assets/source/`. Keep it small: it's preloaded behind the splash screen, and a big file delays startup.
- **Hero (Maria):** `assets/sprites/maria.png` is the source sheet (rows: idle 4, run 6, jump/fall 4). `python3 scripts/import-sprite-sheet.py` turns it into `hero.png` + `hero.meta.json`.
- **SFX placeholders:** `npm run gen:art` regenerates the placeholder sound effects (and the old placeholder hero, so re-run the importer after it).
