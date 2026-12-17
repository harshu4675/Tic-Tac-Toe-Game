# ScrollBlock AI — Cross-Platform Digital Focus & Anti-Scrolling App

ScrollBlock AI is a free-forever, cross-platform digital focus and anti-doomscrolling application designed to interrupt addictive short-form scrolling (Instagram Reels, YouTube Shorts, TikTok, Facebook Reels, and custom feeds) using customizable visual interruptions, focus challenges, and a privacy-first AI focus assistant.

> Existing repository files (`index.html`, `Script.js`, `style.css` for the original Tic-Tac-Toe Game) remain untouched and functional.

## Monorepo Architecture

```
apps/
  backend/                # Node.js, Express, Mongoose (9 normalized models), JWT rotation, Socket.IO, AI abstraction
  web/                    # React, Vite, Tailwind CSS, React Router, TanStack Query, Zustand
  mobile/                 # React Native, Expo, NativeWind, 5-tab navigation, SecureStore, local-first storage
    native/
      android/            # Kotlin UsageStatsManager, Foreground Service, WorkManager, Overlay Shield, opt-in Accessibility
      ios/                # Swift FamilyControls, DeviceActivityMonitor, ManagedSettings, ShieldConfiguration, ShieldAction, WidgetKit
packages/
  shared/                 # Zod schemas, target/score/streak math, modular interruption engine, 5 focus challenges, local AI fallback
  ui/                     # Monochrome Linear/Notion-inspired design tokens, Male Cat expressions, Object Registry vector specs
  config/                 # Tailwind preset, distracting app catalog, free-forever policy, platform permission disclosures
```

## Core Capabilities

- **Target-Based App Blocking**: Custom daily and weekly limits, total daily entertainment allowance, active focus schedules, warning thresholds, Strict Mode, Break Mode, emergency overrides with enforced cooldowns, and daily reset.
- **Modular Interruption Engine**:
  - **Male Cat Mode**: Monochrome staring and pacing anti-scroll inspector (Milo) with configurable English/Hinglish/Mixed copy.
  - **Random Object Mode**: Reusable blocker object registry with anti-repeat memory requiring deliberate dismissal clicks.
  - **Fullscreen Shield Mode**: High-contrast distraction lockout showing elapsed time and daily budget.
  - **AI Roast Mode**: Context-aware reality checks via configured AI provider or zero-cost local fallback templates.
  - **Focus Challenge Mode**: Server-verified interactive micro-tasks (`typing_pledge`, `math_sprint`, `breathing_hold`, `goal_reflection`, `tap_sequence`).
  - **Random Interruption Mode**: Rotates across modes dynamically with anti-repeat selection.
- **AI Focus Assistant**: Floating web dashboard widget, dedicated AI coaching workspace, mobile assistant screen, and iOS WidgetKit compact widget. Supports OpenAI, Anthropic, self-hosted Ollama, and a built-in local fallback engine. Usage statistics are shared only with explicit user opt-in.
- **Free Forever & Privacy-First**: Zero paywalls, zero subscriptions, zero screen recording or video inspection, full JSON data export, history clearing, and permanent account deletion.

## Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Backend API (`http://0.0.0.0:4000`)
```bash
npm run dev:backend
```
By default (when `MONGODB_URI` is unset), the backend runs with a persistent local WAL-mode SQLite store validated against all 9 Mongoose schemas. Set `MONGODB_URI` in `apps/backend/.env` to connect directly to MongoDB.

### 3. Run Web Dashboard (`http://0.0.0.0:5173`)
```bash
npm run dev:web
```

### 4. Run Tests & Zero-Emoji Check
```bash
npm test
npm run lint:emoji
```

### 5. Mobile Development Build (Android / iOS)
```bash
cd apps/mobile
npm install
npx expo prebuild
npx expo run:android   # or: npx expo run:ios
```
See `apps/mobile/native/ios/IOS_SCREEN_TIME_SETUP.md` for Apple `com.apple.developer.family-controls` entitlement and Xcode extension setup details.
