# Vibes.Continue — v2.0.0 Final Release Notes

Final capstone release combining the offline-first Axie Origins/Classic 3v3 arena, Tamagotchi Sanctuary, and personal Career Goals tracker in a native Android APK.

## Bug Fixes & Official Origins Mechanics
- **Sanctuary Main Axie Picker Fixed:** Eliminated the 1-second UI blinking bug in `#sanc-main-select` (`SanctuaryView.ts`) by guarding DOM option rebuilds with an ownership/bond signature and active-focus check, allowing smooth scrolling and selection on Android.
- **Official Origins Bleed Mechanic Fixed:** Corrected Bleed (`originsArchetypes.ts`, `statuses.ts`, `combat.ts`) so playing a card deals **12 pure HP loss** without prematurely removing Bleed stacks. Bleed now decrements by `-1` at the end of turn **only** if the Axie did not lose HP from Bleed that turn.
- **Additional Official Origins Status Fixes:**
  - **Vulnerable:** Persists across all hits/attacks during the turn and decays `-1` at turn end.
  - **Hex:** Shuffles 1 `Confused` into Draw Pile whenever a non-Attack card is played.
  - **Fear:** Caps at 6 stacks; triggers on any card play to shuffle 1 `Confused` into Draw Pile and decrement `-1` Fear.
  - **Weak:** Applies `-20%` Shield granted in addition to `-20%` Attack DMG.
  - **Bubble Bomb & Orange Feather:** Marked undispellable (`Orange Feather` still resets when Base `Feather` reaches 0).
  - **Spike:** Triggers on Pure HP loss sources (Bleed, Reverse Heal, Turn-Start Poison).
- **Starter Axies Dedicated Card Kits Restored:** Wired `starterAxieId` into team deck generation and card inspection (`rosterStore.ts`, `starterCards.ts`) so all 19 Starter Axies (Buba, Olek, Puffy, Tripp, Venoki, Momo, Ena, Pomodoro, Noir, etc.) use their signature Starter cards instead of random normal Axie part cards.
- **APK Missing Asset & Path Audit:** Fixed broken `/pve-ui/`, `/pve-cards/`, `/pve-intents/`, `/chimeras/`, and `buff_cleanser.png` references so all icons, cards, and backgrounds load 100% offline in Capacitor Android builds.

## Visual & Polish Upgrades
- **Grounded Axie Positioning & 10 Animated Stage Backdrops:** Lowered portrait and landscape Axie formation slots (`arenaStage.ts`) onto a solid ground plane with depth-sorted shadows, paired with **10 stage-themed animated backgrounds** (`animatedStageBg.ts`: swaying edge foliage/structures, falling petals/leaves, drifting embers, water bubbles, snowfall, and boss sigils) mapped automatically to Tower floors & Adventure stages.
- **Custom Native Android APK Icon:** Added a bespoke ornate Lunacia Moonshard crest icon across all Android `mipmap-*` adaptive densities and PWA manifest icons.
- **Tactile RPG UI & Bundled Offline Game Font:** Replaced system fonts and plain HTML buttons with locally bundled offline `Fredoka` / `Nunito` `.woff2` fonts and bevelled dark-wood & burnished-gold RPG buttons.
- **Career Goals Tracker Integration:** Integrated the offline Career Goals & Job-Hunt milestone tracker directly into the Sanctuary/Lobby experience.
