# Minimal-Credit AGY CLI Drop-In Prompt — `vibescontinue` Final APK Polish

Copy-paste this exact prompt into AGY CLI inside your `vibescontinue` repo folder:

```text
Task: Apply the final APK asset fixes, Career Questlog module, and native Android polish from `vibes_upgrade_pack/` into this repo, verify zero broken APK assets, and build the Android APK. Do NOT rewrite combat, gacha, shop, or the 560 MB assets.

1. Copy drop-in files:
   - `vibes_upgrade_pack/careerGoals.ts` -> `src/meta/careerGoals.ts`
   - `vibes_upgrade_pack/CareerGoalsModal.ts` -> `src/ui/CareerGoalsModal.ts`
   - `vibes_upgrade_pack/audit-apk-assets.mjs` -> `scripts/audit-apk-assets.mjs`
   - Append `vibes_upgrade_pack/nativePolish.css` to the end of `src/style.css`.

2. Fix broken APK image paths (exact 3 files):
   - In `src/loader/AssetLoader.ts` inside `normalizeToAssetUrl(path)`:
     Add these 5 missing mappings BEFORE the `prefixes` loop:
       if (clean.startsWith('/pve-ui/')) return `/assets/pve/ui/${clean.slice('/pve-ui/'.length)}`
       if (clean.startsWith('/pve-cards/')) return `/assets/pve/cards/${clean.slice('/pve-cards/'.length)}`
       if (clean.startsWith('/pve-intents/')) return `/assets/pve/intents/${clean.slice('/pve-intents/'.length)}`
       if (clean.startsWith('/pve-portraits/')) return `/assets/pve/portraits/${clean.slice('/pve-portraits/'.length)}`
       if (clean.startsWith('/chimeras/')) return `/assets/pve/chimeras/${clean.slice('/chimeras/'.length)}`
   - In `src/style.css`: replace `/pve-ui/InBattle/energy_your.png` with `/assets/pve/ui/InBattle/energy_your.png`.
   - In `src/ui/BattleView.ts`:
     - Replace `/assets/status-icons/buff_cleanse.png` with `/assets/status-icons/buff_cleanser.png`.
     - Ensure `/pve-ui/InBattle/banish.png`, `card.png`, `discarded_card.png`, and any `/backgrounds/...` strings are wrapped in `assetUrl(...)` or use `/assets/pve/ui/InBattle/...`.
   - In `src/main.ts`: add a single capture-phase `window.addEventListener('error', (e) => { const t = e.target; if (t instanceof HTMLImageElement) t.classList.add('img-missing-fallback'); }, true)` so no raw broken-image icon ever renders on Android.

3. Wire Career Goals into `src/ui/SanctuaryView.ts` (minimal diff):
   - Import `CareerGoalsStore` from `../meta/careerGoals` and `CareerGoalsModal` from `./CareerGoalsModal`.
   - Add `<button type="button" id="sanc-goals-btn" class="wood-pill wood-pill-gold">🎯 Goals</button>` right next to `#sanc-missions-btn` in `.sanc-top-actions`.
   - Add `<div id="sanc-goals-modal" class="pile-modal hidden"></div>` right below `#sanc-missions-modal`.
   - Instantiate `CareerGoalsModal` bound to `#sanc-goals-modal` with `onRewardShards: (shards, label) => { this.gacha.addShards(shards); this.onBalanceChanged?.(); this.updateHud(); this.showToast(\`Goal Complete: \${label} (+\${shards} 🌙)!\`); }` and `onToast: (m) => this.showToast(m)`.
   - Wire `#sanc-goals-btn` click to `this.careerGoalsModal.open()`.

4. Verify & Build APK:
   - Run `node scripts/audit-apk-assets.mjs` and fix any remaining flagged path until it exits 0 `[PASS]`.
   - Run `npm run build` (must pass `tsc --noEmit` + Vite build cleanly).
   - Ensure `dist/` contains `assets/` and `asset-manifest.json` (copy from `public/` if `copyPublicDir: false` skipped them), then run `npx cap sync android` and `./gradlew assembleDebug` (or `assembleRelease`) inside `android/`.
   - Print the final APK path, size, and `audit-apk-assets.mjs` output.
```
