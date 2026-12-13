# Islam01 — Complete Technology Stack, Architecture & Assets Inventory

Is document mein **Islam01** app ko banane mein istemal hone wali har technology, library, font, external API, database schema, security mechanism, aur component architecture ki mukammal tafseel darj hai.

---

## 1. Core Frontend & Build Tooling

| Category | Technology / Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Library** | `react` & `react-dom` | `19.0.1` | Component-based UI architecture, React Hooks, `StrictMode` |
| **Language** | `typescript` | `7.0.2` | Strict static typing (`tsc --noEmit` lint checks) |
| **Bundler / Dev Server** | `vite` & `@vitejs/plugin-react` | `8.3.0` / `6.1.1` | Fast builds, ES modules, plugin orchestration |
| **Styling Engine** | `tailwindcss` + `@tailwindcss/vite` + `autoprefixer` | `4.3.3` / `10.4.21` | Tailwind CSS v4 utility classes + CSS custom properties (`var(--pri)`, `var(--bg)`, etc.) |
| **JS / TS Tooling** | `esbuild` & `tsx` | `0.25.0` / `4.21.0` | Fast minification & TypeScript script execution |
| **Standalone HTML Builder** | `scripts/build-standalone-html.mjs` (`npm run build:html`) | Custom Node Script | Produces single self-contained `islam01.html` (IIFE JS + inlined CSS + base64 fonts & icons) |

---

## 2. UI Design System, Animations, Icons & Charts

- **Spatial iOS Design System (`src/index.css`)**:
  - Glassmorphism surfaces (`backdrop-filter`), adaptive dark/light themes, aur 4 customizable color skins (`Emerald`, `Sapphire`, `Midnight`, `Amethyst`).
  - Bilingual layout support: **Urdu (RTL)** aur **English (LTR)** seamless switching.
- **Animations (`motion` `12.23.24`)**:
  - `motion/react` smooth transitions, segmented control indicators, bottom drawer springs, aur accessibility-aware `useReducedMotion()`.
- **Vector Icons (`lucide-react` `0.546.0` + Custom SVGs)**:
  - UI icons via `lucide-react` + custom SVG `MasjidGlyph` & Islam01 brand logo (`src/components/IconGlyph.tsx`).
- **Charts & Visual Progress (`recharts` `3.10.1`)**:
  - Quran reading progress aur usage visualizations.
- **Navigation Components**:
  - `IosDockNav.tsx`: iOS-inspired floating glass dock navigation bar.
  - `GlassySidebarV5.tsx`: Modern glassy sidebar navigation drawer.

---

## 3. Typography & Offline Fonts

App **100% offline Urdu aur Arabic fonts** bundle karti hai taake bina internet ke bhi Nastaliq aur Quran script crisp nazar aaye:

### Bundled Offline Fonts (Always Available Offline)
- **`@fontsource/noto-nastaliq-urdu` (`5.3.0`)**: Weights `400` & `700` (`.woff2`) — Urdu interface aur translations ke liye.
- **`@fontsource/noto-naskh-arabic` (`5.3.0`)**: Arabic & Latin weights `400` & `700` (`.woff2`) — Arabic text aur clean UI fallback ke liye.

### Optional Online / Additional Quran Fonts (`index.html` + `QuranSection`)
- `Scheherazade New`
- `Amiri` & `Amiri Quran`
- `Gulzar`
- `Plus Jakarta Sans`
- `IndoPak` script font mapping (via Quran.com v4 API)

---

## 4. Backend, Authentication & Cloud Database (Firebase)

- **SDK**: `firebase` `13.3.0` (`firebase/app`, `firebase/auth`, `firebase/firestore`)
- **Authentication (`src/components/AuthScreen.tsx`, `src/hooks/useAuthProfile.ts`)**:
  - **Google Sign-In** (`GoogleAuthProvider` with `prompt: 'select_account'`)
  - **Guest Mode** (local offline-only usage bina login ke)
- **Cloud Firestore (`src/firebase.ts`, `firebase-blueprint.json`)**:
  - `initializeFirestore` with `experimentalForceLongPolling: true` for reliable preview/webview connectivity.
  - **Collections**:
    1. `/users/{userId}` (`UserProfile`): Saves `displayName`, `preferredLang` (`ur` | `en`), `appMode` (`standard` | `kids`), `favourites` (Surah indices `0–113`), `favoriteDuaIds`, `learnedDuaIds`, `qaidaCompletedLessons`, `createdAt`, `updatedAt`.
    2. `/users/{userId}/bookmarks/{bookmarkId}` (`Bookmark`): Syncs Quran verses aur Hadith bookmarks cross-device (`type`, `title`, `arabic`, `translation`, `reference`, `surahNumber`, `ayahNumber`, `bookId`, `hadithNumber`).
- **Offline Sync Queue (`src/utils/bookmarkQueue.ts`)**:
  - Network na hone par bookmarks local queue mein save ho kar online hone par Firestore mein sync hote hain.
- **Security Rules (`firestore.rules`)**:
  - Owner-isolated read/write rules validated with `@firebase/eslint-plugin-security-rules` (`0.0.2`) & schema validation (`firestore.rules.test.ts`).

---

## 5. Maps, Qibla Compass & Location Services

- **Google Maps (`@vis.gl/react-google-maps` `1.10.2` + `@types/google.maps` `3.66.10`)**:
  - `QiblaMapView.tsx`: Interactive Google Map showing user's location se Khana Kaaba (Makkah) tak direct Qibla line, plus API quota-exceeded graceful fallback UI (`gm_authFailure`).
- **Browser Hardware & Web APIs**:
  - **Geolocation API** (`navigator.geolocation`): Exact latitude/longitude for prayer times & Qibla calculation.
  - **DeviceOrientation API** (`DeviceOrientationEvent`): Live Qibla compass needle rotation.
- **Reverse Geocoding API**:
  - `https://api.bigdatacloud.net/data/reverse-geocode-client` — coordinates ko city/locality name (Urdu/English) mein convert karne ke liye.

---

## 6. External Islamic Data APIs & Audio CDNs

| Feature | API / CDN Source | Usage |
| :--- | :--- | :--- |
| **Quran Text, Translations & Search** | `https://api.alquran.cloud/v1/` | Surah metadata, Uthmani Arabic, Urdu (Jalandhry) & other translations, keyword search |
| **IndoPak Quran Script** | `https://api.quran.com/api/v4/quran/verses/indopak` | Authentic Indo-Pak Nastaliq Quranic script |
| **Quran Audio Recitation** | `https://cdn.islamic.network/quran/audio/128/ar.alafasy/` & `https://everyayah.com/data/` | Multiple Qaris (Alafasy, etc.) + Daily Dua Quranic audio playback |
| **Quran Audio Translations** | `https://everyayah.com/data/translations/` | Urdu (Shamshad Ali Khan), Persian (Fooladvand), English (Ibrahim Walk via AlQuran Cloud) |
| **Hadith Collections (Primary)** | `https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/` | Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, Ibn Majah (Arabic + Urdu + English) |
| **Hadith Collections (Secondary)** | `https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@v1.2.0/db/by_book/` | Additional authentic Hadith books & cross-references |
| **Hadith External Reference** | `https://sunnah.com/` | Direct reference URLs for Hadith numbers |
| **Prayer Times** | `https://api.aladhan.com/v1/` | Accurate daily & monthly Salah timings (Hanafi/Shafi, custom calculation methods) |
| **Live Remote Config (Admin)** | `https://api.github.com/repos/{owner}/{repo}/contents/content.json` | Optional announcement banners, prayer offsets & custom data publishing |

---

## 7. PWA, Offline Caching & Browser Capabilities

- **Progressive Web App (`vite-plugin-pwa` `2.0.0` + `src/sw.ts`)**:
  - `injectManifest` strategy powering offline asset precaching, runtime font/API caching, install prompts (`usePWAInstall.ts`, `PWAInstallBanner.tsx`), aur auto-updates (`virtual:pwa-register`).
- **Multi-Layer Local Storage (`src/utils/storage.ts`, `src/utils/offlineContent.ts`)**:
  - `localStorage` + **IndexedDB (`IDB`)** + **Browser Cache API** (`QURAN_API_CACHE`, `HADITH_API_CACHE`) for 1-click offline download of full Quran, 2 months of Prayer times, and complete Hadith books.
- **Hadith Share Card Engine (`src/utils/hadithShareCard.ts`, `src/components/HadithShareCardModal.tsx`)**:
  - Pure **HTML5 Canvas 2D API** high-DPI image generator creating ready-to-share PNG cards (Arabic + Urdu Nastaliq + book reference + Islam01 logo) across 4 themes (`Emerald`, `Parchment`, `Midnight Gold`, `Sapphire`) and 2 aspect ratios (`4:5` Post & `1:1` Square).
- **Fuzzy Hadith Search (`src/utils/fuzzyHadithSearch.ts`)**:
  - Client-side Urdu/Arabic/English normalization & theme pill filtering (`All`, `Faith`, `Character`, `Family`, `Worship`, `Wisdom`).
- **Prayer Alarm & Notifications (`src/utils/prayerAlarm.ts`, `src/hooks/usePrayerTimes.ts`)**:
  - Web Audio API synthesized alerts/adhan reminders + Browser Notification API.
- **Hijri Calendar & Tasbeeh (`src/utils/hijri.ts`, `src/utils/tasbeehHistory.ts`)**:
  - Umm al-Qura Hijri conversion, +/- day adjustments, Ramadan countdown, aur persistent Tasbeeh counter history.
- **Haptics & Sharing (`src/utils/haptics.ts`, `src/utils/share.ts`)**:
  - `navigator.vibrate()` subtle tactile presets (`tap`, `toggle`, `count`, `milestone`, `reset`) & Web Share API (`navigator.share` + Clipboard fallback).

---

## 8. Security & Input Validation Layer (`src/utils/security.ts`)

- **URL Scheme Sanitization (`sanitizeHttpUrl`)**: Blocks `javascript:`, `data:`, `vbscript:`, `file:`, and control characters; permits only safe `http:` / `https:` links.
- **Trusted Host Allowlist (`isTrustedOfflineUrl`)**: Restricts offline SW caching strictly to verified Islamic API & CDN domains (`api.alquran.cloud`, `api.quran.com`, `raw.githubusercontent.com`, `cdn.jsdelivr.net`, `cdn.islamic.network`, `everyayah.com`).
- **Prototype Pollution Protection (`safeJsonParse`)**: Strips `__proto__`, `constructor`, and `prototype` keys from JSON payloads.
- **Strict Input Clamping**: Sanitizes Arabic font allowlists, theme skins, Surah IDs (`0–113`), Hijri day offsets (`-3` to `+3`), font sizes (`18–48px`), GitHub repo slugs, and `content.json` config objects (`sanitizeLiveConfig`).

---

## 9. Project File Architecture

```text
├── index.html                        # HTML entry, meta tags, & optional Google Fonts
├── metadata.json                     # App metadata & geolocation permission
├── package.json                      # Dependencies & npm scripts (dev, build, build:html, lint)
├── vite.config.ts                    # Vite, React, Tailwind v4, & VitePWA config
├── firebase-blueprint.json           # Firestore entities & schema specification
├── firestore.rules                   # Owner-isolated Firestore security rules
├── scripts/
│   └── build-standalone-html.mjs     # Single-file HTML bundler (creates public/islam01.html)
├── public/
│   ├── islam01.html                  # Standalone portable single-file HTML build of Islam01
│   ├── content.json                  # Default live announcement & offset config
│   ├── pwa-192x192.png / 512x512.png # App icons & Apple touch icon
│   └── assets/aistudio/              # Brand logo & visual assets
└── src/
    ├── main.tsx                      # App bootstrap, offline fonts import, & SW registration guard
    ├── App.tsx                       # Root state, navigation, theme/skin engine, & modals
    ├── index.css                     # Tailwind v4 setup, Spatial iOS tokens, & skin variables
    ├── firebase.ts                   # Firebase app, Auth, & Firestore initialization
    ├── sw.ts                         # Custom Workbox Service Worker
    ├── types/islam01.ts              # Shared TypeScript interfaces & types
    ├── data/
    │   ├── i18n.ts                   # Bilingual Urdu / English UI dictionary
    │   ├── islamicData.ts            # Surahs metadata, Duas, 6 Kalimas, Qaris, Hadith books
    │   ├── forMensData.ts            # Men's Islamic rulings & guidance data
    │   ├── forWomansData.ts          # Women's Islamic rulings & guidance data
    │   └── kidsData.ts               # Kids Mode Noorani Qaida lessons, Duas, & short Surahs
    ├── hooks/
    │   ├── useAuthProfile.ts         # Google Auth + Firestore profile sync
    │   ├── useBookmarks.ts           # Real-time Firestore + offline bookmarks hook
    │   ├── usePrayerTimes.ts         # AlAdhan timings, countdown, Qibla & alerts
    │   └── usePWAInstall.ts          # Native install prompt handler
    ├── components/
    │   ├── HomeSection.tsx           # Home dashboard (Hijri card, Next Prayer, quick grid)
    │   ├── QuranSection.tsx          # Full Quran reader, audio player, search, translations
    │   ├── HadithSection.tsx         # Hadith browser, theme pills, fuzzy search, share trigger
    │   ├── HadithShareCardModal.tsx  # Social Share Card customizer & PNG exporter
    │   ├── HadithActionSheet.tsx     # Hadith copy, bookmark, & share actions
    │   ├── PrayerSection.tsx         # Daily prayer schedule & Qibla compass
    │   ├── QiblaMapView.tsx          # Google Maps Qibla directional map
    │   ├── IbadaatSection.tsx        # Prayer, Wudu, Janaza, 6 Kalimas, Men's & Women's tabs
    │   ├── ForMensSection.tsx        # For Men's Islamic guide
    │   ├── ForWomansSection.tsx      # For Women's Islamic guide
    │   ├── ToolsSection.tsx          # Tasbeeh counter, Hijri converter, Qibla, Zakat/tools
    │   ├── HijriConverter.tsx        # Gregorian <-> Hijri converter widget
    │   ├── DailyDuaWidget.tsx        # Daily Dua card with audio & learned tracking
    │   ├── KidsModeSection.tsx       # Interactive Noorani Qaida & Kids learning hub
    │   ├── RamadanCountdownCard.tsx  # Ramadan Suhoor/Iftar & days countdown
    │   ├── QuranProgressModal.tsx    # Reading khatam progress tracker
    │   ├── ProfileSection.tsx        # User profile, saved bookmarks & stats
    │   ├── SettingsDrawer.tsx        # Settings accordion + offline downloads + HTML export
    │   ├── AdminSection.tsx          # Optional live config & GitHub publish panel
    │   ├── IosDockNav.tsx            # iOS-style floating bottom dock
    │   ├── GlassySidebarV5.tsx       # Glassmorphic slide-out sidebar
    │   ├── AuthScreen.tsx            # Sign-in / Guest welcome screen
    │   ├── PWAInstallBanner.tsx      # App install prompt banner/button
    │   ├── SkinPreviewCard.tsx       # Theme skin live preview card
    │   ├── IconGlyph.tsx             # Unified icon & Islam01 logo wrapper
    │   └── ErrorBoundary.tsx         # React runtime error safety boundary
    └── utils/
        ├── hadithShareCard.ts        # HTML5 Canvas PNG Share Card generator
        ├── fuzzyHadithSearch.ts      # Multi-script Hadith search engine
        ├── offlineContent.ts         # Offline Quran/Hadith/Prayer Cache API manager
        ├── bookmarkQueue.ts          # Offline-first Firestore bookmark sync queue
        ├── prayerAlarm.ts            # Web Audio Adhan & reminder sound engine
        ├── hijri.ts                  # Hijri calendar date math
        ├── tasbeehHistory.ts         # Tasbeeh counter history helpers
        ├── localize.ts               # Bilingual formatting utilities
        ├── security.ts               # URL, JSON, & config sanitization
        ├── storage.ts                # localStorage & IndexedDB persistence wrappers
        ├── haptics.ts                # Mobile vibration haptic feedback
        └── share.ts                  # Web Share API & clipboard utilities
```
