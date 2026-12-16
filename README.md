# Axie Origins (`vibescontinue`)

An offline-first tactical card-battler and Sanctuary Tamagotchi web/Android game built with TypeScript, PixiJS (`pixi.js` + `pixi-spine`), Vite, and Capacitor.

## Features

- **Tactical Card Combat:** Turn-based 3v3 battles with Energy Burst, card Keep/Exile mechanics, status effects, runes, charms, and targeting (`src/engine/`, `src/ui/BattleView.ts`).
- **PvE Adventure & Dark Flame Tower:** Multi-node PvE chapters, Chimera bosses, and Ranked Tower progression (`AdventureView`, `PveAdventureStore`, `RankedTowerStore`).
- **Sanctuary & Career Questlog:** Interactive PixiJS biomes with feeding, petting, napping, decorations, part evolution, minigames, and the **Career Goals** questlog modal (`SanctuaryView`, `CareerGoalsModal`, `CareerGoalsStore`).
- **Creature Lab, Teams, Gacha & Shop:** Customize Axie teams, pull/unlock parts, and manage progression (`LabView`, `TeamsView`, `GachaView`, `ShopView`).
- **LAN / WebRTC Multiplayer:** Local and peer-to-peer battle transport (`BroadcastLanTransport`, `WebRtcLanTransport`).
- **Offline Asset Pipeline & Android APK:** Preloads and caches 1,500+ bundled assets via IndexedDB and Service Worker (`src/loader/AssetLoader.ts`), packaged for Android with Capacitor.

## Development

```bash
# Install dependencies
npm install

# Run local dev server (port 5178)
npm run dev

# Audit all static asset URLs against public/asset-manifest.json
node scripts/audit-apk-assets.mjs

# Type-check and build production bundle into dist/
npm run build
```

## Android APK Build

1. Build the web bundle and copy `public/` assets into `dist/` (required because `vite.config.ts` sets `copyPublicDir: false`):
   ```bash
   npm run build
   cp -r public/assets/* dist/assets/
   cp public/asset-manifest.json public/manifest.webmanifest public/sw.js dist/
   ```
2. Sync Capacitor and assemble the release APK:
   ```bash
   npx cap sync android
   cd android && ./gradlew assembleRelease
   ```

The signed release APK is output to `android/app/build/outputs/apk/release/app-release.apk` (and published under **GitHub Releases**).
